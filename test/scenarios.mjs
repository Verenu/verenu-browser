// Behaviour around the insertion: connection trouble, permission, hostile pages, our own windows.
import { renameSync } from 'node:fs';
import { EXTENSION_URL, sleep, until } from './harness.mjs';
import { approach, dictate, frameWith, open, phase, pill, point, press, recording, site, text } from './patterns.mjs';

/** `last` runs after everything else, because it ends the extension. @type {Array<{group: string, name: string, run: (t: any) => Promise<unknown>, last?: boolean}>} */
export const SCENARIOS = [];
let group = '';
const test = (name, run, last = false) => SCENARIOS.push({ group, name, run, last });

export function assert(condition, message) {
  if (!condition) throw new Error(message);
}
const equal = (got, want, what = 'value') => assert(JSON.stringify(got) === JSON.stringify(want), `${what}: got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`);

const pillSays = (t, what) => until(async () => (await pill(t.browser, t.page))?.includes(what), `the pill to say "${what}"`);

/** Presses a button in our pill, like a user would. */
async function pressPill(t, name) {
  const frames = await t.browser.inContentScript(t.page, (label) => {
    for (const el of document.querySelectorAll('div')) {
      const buttons = chrome.dom.openOrClosedShadowRoot(el)?.querySelectorAll('[role=status] button') ?? [];
      for (const button of buttons) {
        if (button.textContent !== label) continue;
        const { x, y, width, height } = button.getBoundingClientRect();
        return [x + width / 2, y + height / 2];
      }
    }
    return null;
  }, name);
  await t.page.mouse.click(...frames.find((f) => f.value).value);
}
/** The site's own dictation ran, once, and we inserted nothing. */
async function siteTookIt(t) {
  await until(async () => (await site(t.page)).dictations > 0, 'the site to get the click', 9000);
  equal((await site(t.page)).dictations, 1, 'site clicks');
  equal(await text(t.page), '', 'text');
}
const go = async (t, path, base = t.base) => (t.page = await open(t.browser, `${base}/${path}`));
const click = async (t) => {
  await approach(t.browser, t.page);
  await press(t.page);
};
const never = async (t, op, wait = 400) => {
  await sleep(wait);
  assert(!t.browser.ops().includes(op), `Verenu got "${op}"`);
};
const confirmWindow = (t) => until(() => t.browser.context.pages().find((p) => p.url().endsWith('/confirm.html')), 'the confirm window');
/** The window closes on the click, sometimes before Playwright is done with it. What follows checks the answer. */
const closedWhileClicking = (error) => {
  if (!error.message.includes('has been closed')) throw error;
};
const noConfirmWindow = (t) => assert(!t.browser.context.pages().some((p) => p.url().endsWith('/confirm.html')), 'the confirm window opened');

/** Chooses something in the popup that the browser did not allow yet. The test copy has every permission, so the popup is told otherwise. */
async function allowWindow(t, choice) {
  const popup = await t.browser.popup(t.page);
  await popup.locator('#shortcut').getByText('Ctrl').waitFor();
  await popup.evaluate(() => { chrome.permissions.contains = async () => false; });
  await popup.locator(choice).click().catch(closedWhileClicking);
  const allow = await until(() => t.browser.context.pages().find((p) => p.url().includes('/allow.html')), 'our window');
  await allow.locator('h1').getByText('?').waitFor();
  await until(() => popup.isClosed(), 'the popup to close');
  return allow;
}

group = 'Site keeps its own dictation';
for (const [name, [control, says]] of Object.entries({
  'Verenu not running': [{ running: false }, 'Verenu is closed'], 'Verenu busy': [{ busy: true }, 'already recording'],
  'Verenu not set up': [{ ready: false }, 'not ready'], 'token revoked in Verenu': [{ known: false }, 'not connected'],
})) {
  test(`${name}: says so`, async (t) => {
    t.browser.control(control);
    await go(t, 'field?textarea');
    await click(t);
    await siteTookIt(t);
    // The real click, not a copy of it.
    equal((await site(t.page)).events, ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'], 'site events');
    await pillSays(t, says);
    if (name === 'Verenu not running') await t.shot(t.page, 'closed');
    await never(t, 'start', 100);
  });
}
test('Verenu not running, with the keyboard', async (t) => {
  t.browser.control({ running: false });
  await go(t, 'field?textarea');
  await t.page.mouse.click(...await point(t.page, 'box'));
  await t.page.keyboard.press('Tab');
  await until(() => t.browser.ops().includes('ready'), 'ready');
  await sleep(80);
  await t.page.keyboard.press('Enter');
  await siteTookIt(t);
  await pillSays(t, 'Verenu is closed');
});
test('never connected: says so', async (t) => {
  await t.browser.store({ token: null, paired: false });
  await go(t, 'field?textarea');
  await t.page.mouse.move(...await point(t.page, 'mic'), { steps: 3 });
  await sleep(300);
  await press(t.page);
  await siteTookIt(t);
  await pillSays(t, 'not connected');
  equal(t.browser.ops(), [], 'requests');
});
/** Takes the host away from Chrome. An open connection would outlive that, so it ends too. */
async function loseHost(t) {
  t.browser.control({ during: 'crash' });
  await go(t, 'field?textarea');
  await approach(t.browser, t.page);
  await until(() => t.browser.ops().length > 0, 'the connection');
  renameSync(t.browser.hostManifest, `${t.browser.hostManifest}.off`);
  await click(t);
  await pillSays(t, 'closed');
}
test('native host not installed', async (t) => {
  await loseHost(t);
  try {
    await go(t, 'field?textarea');
    await press(t.page);
    await siteTookIt(t);
  } finally {
    renameSync(`${t.browser.hostManifest}.off`, t.browser.hostManifest);
  }
});
for (const [name, [control, says]] of Object.entries({
  'Verenu quits after hover, click is replayed': [{ running: false }, 'Verenu is closed'],
  'Verenu becomes busy after hover, click is replayed': [{ startError: 'busy' }, 'already recording'],
  'start takes too long, click is replayed': [{ startDelay: 7000 }, 'did not answer'],
})) {
  test(name, async (t) => {
    await go(t, 'field?textarea');
    await approach(t.browser, t.page);
    t.browser.control(control);
    await press(t.page);
    await siteTookIt(t);
    await pillSays(t, says);
  });
}
test('site turned off', async (t) => {
  await t.browser.store({ sites: { [t.base]: 'off' } });
  await sleep(300); // a host from the test before may still be writing its log
  await go(t, 'field?textarea');
  await press(t.page);
  await siteTookIt(t);
  equal(t.browser.ops(), [], 'requests');
  equal(await pill(t.browser, t.page), null, 'pill');
});
test('extension gone, its old script still in the page', async (t) => {
  await go(t, 'field?textarea');
  await approach(t.browser, t.page);
  // Playwright's Chromium unloads the extension here and does not load it again.
  (await t.browser.worker()).evaluate(() => chrome.runtime.reload()).catch(() => {});
  await sleep(1500);
  await press(t.page);
  await siteTookIt(t);
  equal((await site(t.page)).events, ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'], 'site events');
}, true);

group = 'Recording';
test('Enter and Space on the button', async (t) => {
  for (const key of ['Enter', ' ']) {
    await go(t, 'field?textarea');
    await t.page.mouse.click(...await point(t.page, 'box'));
    await t.page.keyboard.press('Tab');
    await t.page.evaluate(() => { window.site.events.length = 0; });
    await until(() => t.browser.ops().includes('ready'), 'ready');
    await sleep(80);
    await t.page.keyboard.press(key);
    await recording(t.browser, t.page);
    await recording(t.browser, t.page);
    await t.page.keyboard.press(key);
    await until(async () => await text(t.page) === 'Hello from Verenu.', 'the text');
    equal((await site(t.page)).events, [], 'site events');
    await t.page.close();
  }
});
test('touch', async (t) => {
  await go(t, 'field?textarea');
  await t.page.touchscreen.tap(...await point(t.page, 'box'));
  await until(() => t.browser.ops().includes('ready'), 'ready');
  await sleep(80);
  await t.page.touchscreen.tap(...await point(t.page, 'mic'));
  await recording(t.browser, t.page);
  await t.page.touchscreen.tap(...await point(t.page, 'mic'));
  await until(async () => await text(t.page) === 'Hello from Verenu.', 'the text');
  equal((await site(t.page)).events, [], 'site events');
});
test('a double click starts once and does not stop', async (t) => {
  t.browser.control({ startDelay: 300 });
  await go(t, 'field?textarea');
  await approach(t.browser, t.page);
  await t.page.mouse.dblclick(...await point(t.page, 'mic'));
  await recording(t.browser, t.page);
  await never(t, 'stop');
});
test('Escape cancels and the page does not see it', async (t) => {
  await go(t, 'field?textarea');
  await t.page.evaluate(() => addEventListener('keydown', (e) => { window.escaped ||= e.key === 'Escape'; }, true));
  await click(t);
  await recording(t.browser, t.page);
  await t.page.keyboard.press('Escape');
  await until(() => t.browser.ops().includes('cancel'), 'cancel');
  equal(await pill(t.browser, t.page), null, 'pill');
  equal([await text(t.page), await t.page.evaluate(() => window.escaped)], ['', undefined], 'text and page');
});
test('Escape cancels while the caret is in an editor iframe', async (t) => {
  await go(t, 'tinymce');
  await t.page.mouse.click(...await point(t.page, 'box'));
  await click(t);
  await recording(t.browser, t.page);
  await t.page.keyboard.press('Escape');
  await until(() => t.browser.ops().includes('cancel'), 'cancel');
});
test('no bar of ours: the page has nothing of us to see or hide', async (t) => {
  await go(t, 'field?textarea');
  await click(t);
  await recording(t.browser, t.page);
  await sleep(300);
  equal([await pill(t.browser, t.page), await t.page.evaluate(() => document.documentElement.querySelectorAll(':scope > div').length)], [null, 0], 'what is in the page');
  await press(t.page);
  await until(async () => await text(t.page) === 'Hello from Verenu.', 'the text');
});
test('held: records until it is let go', async (t) => {
  await go(t, 'field?textarea');
  await approach(t.browser, t.page);
  await t.page.mouse.down();
  await recording(t.browser, t.page);
  await sleep(500);
  assert(!t.browser.ops().includes('stop'), 'it stopped too early');
  await t.page.mouse.move(5, 5);
  await t.page.mouse.up();
  await until(async () => await text(t.page) === 'Hello from Verenu.', 'the text');
  equal((await site(t.page)).events, [], 'site events');
});
test('held and let go before Verenu answered', async (t) => {
  t.browser.control({ startDelay: 900 });
  await go(t, 'field?textarea');
  await approach(t.browser, t.page);
  await t.page.mouse.down();
  await sleep(600);
  await t.page.mouse.up();
  await until(async () => await text(t.page) === 'Hello from Verenu.', 'the text');
  equal(t.browser.ops().filter((op) => op === 'start' || op === 'stop'), ['start', 'stop'], 'requests');
});
test('a slow click is still a click', async (t) => {
  await go(t, 'field?textarea');
  await approach(t.browser, t.page);
  await t.page.mouse.down();
  await sleep(330);
  await t.page.mouse.up();
  await recording(t.browser, t.page);
  await never(t, 'stop');
});
test('a held press while recording stops once', async (t) => {
  await go(t, 'field?textarea');
  await click(t);
  await recording(t.browser, t.page);
  await t.page.mouse.down();
  await sleep(700);
  await t.page.mouse.up();
  await until(async () => await text(t.page) === 'Hello from Verenu.', 'the text');
  equal(t.browser.ops().filter((op) => op === 'start').length, 1, 'starts');
});
test('held with a finger', async (t) => {
  await go(t, 'field?textarea');
  await t.page.touchscreen.tap(...await point(t.page, 'box'));
  await until(() => t.browser.ops().includes('ready'), 'ready');
  await sleep(80);
  const [x, y] = await point(t.page, 'mic');
  const cdp = await t.browser.context.newCDPSession(t.page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  await recording(t.browser, t.page);
  await sleep(500);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await until(async () => await text(t.page) === 'Hello from Verenu.', 'the text');
  equal((await site(t.page)).events, [], 'site events');
});
test('navigating away cancels', async (t) => {
  await go(t, 'field?textarea');
  await click(t);
  await recording(t.browser, t.page);
  await t.page.goto(`${t.base}/field?text`);
  await until(() => t.browser.ops().includes('cancel'), 'cancel');
});
test('closing the tab cancels', async (t) => {
  await go(t, 'field?textarea');
  await click(t);
  await recording(t.browser, t.page);
  await t.page.close();
  await until(() => t.browser.ops().includes('cancel'), 'cancel');
});
test('stopped from Verenu, the text still lands', async (t) => {
  t.browser.control({ during: 'user_stop' });
  await go(t, 'field?textarea');
  await click(t);
  await until(async () => await text(t.page) === 'Hello from Verenu.', 'the text');
});
test('cancelled from Verenu', async (t) => {
  t.browser.control({ during: 'user_cancel' });
  await go(t, 'field?textarea');
  await click(t);
  await recording(t.browser, t.page);
  await until(async () => !await phase(t.browser, t.page), 'the end');
  equal(await pill(t.browser, t.page), null, 'message');
  equal([await text(t.page), (await site(t.page)).dictations], ['', 0], 'text and site clicks');
});
for (const [name, during, says] of [
  ['host crashes while recording', 'crash', 'closed before it was done'], ['Verenu quits while recording', 'quit', 'closed before it was done'],
  ['access revoked while recording', 'revoked', 'no longer allows'],
]) {
  test(name, async (t) => {
    t.browser.control({ during });
    await go(t, 'field?textarea');
    await click(t);
    await pillSays(t, says);
    equal([await text(t.page), (await site(t.page)).dictations], ['', 0], 'text and site clicks');
    if (during === 'revoked') equal(await t.browser.stored('token'), null, 'token');
    else {
      t.browser.control();
      await press(t.page);
      await recording(t.browser, t.page);
      await press(t.page);
      await until(async () => await text(t.page) === 'Hello from Verenu.', 'the next dictation');
    }
  });
}
test('nothing heard', async (t) => {
  t.browser.control({ result: 'no_speech' });
  await go(t, 'field?textarea');
  await dictate(t.browser, t.page);
  await pillSays(t, 'heard no speech');
});
test('slow result: we wait, and show nothing', async (t) => {
  t.browser.control({ processing: 1500 });
  await go(t, 'field?textarea');
  await dictate(t.browser, t.page);
  await until(async () => await phase(t.browser, t.page) === 'processing', 'the wait for Verenu');
  equal(await pill(t.browser, t.page), null, 'a bar of ours');
  await until(async () => await text(t.page) === 'Hello from Verenu.', 'the text');
});

test('after an update, open pages work again, and only once', async (t) => {
  const sw = await t.browser.worker();
  await sw.evaluate(() => chrome.scripting.unregisterContentScripts());
  await go(t, 'field?textarea');
  assert((await t.browser.inContentScript(t.page, () => !globalThis.verenu))[0].value, 'the page already had the script');
  for (let i = 0; i < 2; i++) await sw.evaluate(() => chrome.runtime.onInstalled.dispatch({ reason: 'update' }));
  await until(async () => (await t.browser.inContentScript(t.page, () => globalThis.verenu?.running))[0].value, 'the script');
  await sleep(300);
  await dictate(t.browser, t.page);
  await until(async () => await text(t.page) === 'Hello from Verenu.', 'the text');
  equal(t.browser.ops().filter((op) => op === 'start').length, 1, 'starts');
});

group = 'Text box';
for (const [layout, why] of Object.entries({
  container: 'beats the focused search box', form: 'last focused in the form', toolbar: 'editor, not the font size field', nearest: 'nearest when nothing is shared',
})) {
  test(`right box: ${why}`, async (t) => {
    await go(t, `toolbar?${layout}`);
    const before = await text(t.page);
    await dictate(t.browser, t.page);
    await until(async () => await text(t.page) !== before, 'the text');
    equal(await text(t.page), `Hello from Verenu.${before}`, 'boxes');
  });
}
test('a site rule picks the button and the box, or leaves the button alone', async (t) => {
  await go(t, 'toolbar?form');
  const rule = (value) => t.browser.inContentScript(t.page, (r) => { globalThis.verenu.rules.SITES.localhost = r; }, value);
  await rule({ ignore: '#mic' });
  await click(t);
  equal([(await site(t.page)).dictations, t.browser.ops().includes('start')], [1, false], 'site clicks and start');
  await t.page.evaluate(() => window.parts.mic.setAttribute('aria-label', 'Podcasts'));
  await rule({ button: '#mic', box: '#other' });
  await t.page.mouse.move(5, 5);
  await sleep(100);
  await dictate(t.browser, t.page);
  await until(async () => await text(t.page) === '|Hello from Verenu.', 'the text in the other box');
});
test('replaces the selection', async (t) => {
  await go(t, 'field?textarea');
  await t.page.evaluate(() => {
    window.model.set('one two three');
    window.parts.box.focus();
    window.parts.box.setSelectionRange(4, 7);
  });
  t.browser.control({ text: 'TWO' });
  await dictate(t.browser, t.page);
  await until(async () => await text(t.page) === 'one TWO three', 'the text');
});
test('caret kept when the box lost focus', async (t) => {
  await go(t, 'field?contenteditable');
  await t.page.evaluate(() => {
    window.model.set('one three');
    window.parts.box.focus();
    window.getSelection().collapse(window.parts.box.firstChild, 3);
  });
  t.browser.control({ text: 'two' });
  await click(t);
  await recording(t.browser, t.page);
  await t.page.evaluate(() => {
    window.parts.box.blur();
    window.getSelection().removeAllRanges();
  });
  await press(t.page);
  await until(async () => await text(t.page) === 'one two three', 'the text');
});
test('text over maxlength: offers Copy, and the page cannot read it', async (t) => {
  t.browser.control({ text: 'This is longer than twenty characters.' });
  await go(t, 'field?maxlength');
  await t.page.evaluate(() => {
    window.seen = [];
    for (const target of [window, document]) target.addEventListener('copy', (e) => window.seen.push(e.clipboardData.getData('text/plain'), String(getSelection())), true);
  });
  await dictate(t.browser, t.page);
  await pillSays(t, 'Not all of the text');
  equal(await text(t.page), 'This is longer than ', 'text');
  await pressPill(t, 'Copy text');
  equal((await t.page.evaluate(() => window.seen)).filter(Boolean), [], 'seen by the page');
  await go(t, 'field?none');
  await t.page.mouse.click(...await point(t.page, 'box'));
  await t.page.keyboard.press('Control+v');
  await until(async () => await text(t.page) === 'This is longer than twenty characters.', 'the pasted text');
});
for (const [name, change] of Object.entries({
  'box became read-only: offers Copy': () => { window.parts.box.readOnly = true; }, 'box disappeared: offers Copy': () => window.parts.box.remove(),
})) {
  test(name, async (t) => {
    await go(t, 'field?textarea');
    await click(t);
    await recording(t.browser, t.page);
    await t.page.evaluate(change);
    await press(t.page);
    await pillSays(t, 'Copy text');
  });
}
test('text is never treated as HTML', async (t) => {
  const markup = '<img src=x onerror="window.hacked=1"><b>bold</b>';
  t.browser.control({ text: markup });
  for (const path of ['field?contenteditable', 'tiptap', 'quill', 'ckeditor', 'tinymce', 'trix']) {
    await go(t, path);
    await dictate(t.browser, t.page);
    await until(async () => await text(t.page) === markup, `the markup as text in ${path}`);
    equal(await t.page.evaluate(() => window.hacked), undefined, path);
    await t.page.close();
  }
});
test('keyboard command in a page without a button', async (t) => {
  await go(t, 'field?none');
  await t.page.mouse.click(...await point(t.page, 'box'));
  await t.browser.command(t.page);
  await recording(t.browser, t.page);
  await t.browser.command(t.page);
  await until(async () => await text(t.page) === 'Hello from Verenu.', 'the text');
});
test('keyboard command without a text box', async (t) => {
  await go(t, 'field?none');
  await t.browser.command(t.page);
  await pillSays(t, 'Click in a text box first');
  await never(t, 'start', 100);
});

for (const [layout, name] of Object.entries({
  far: 'bare microphone far from any box: left to the site', drawer: 'box in a closed drawer', clipped: 'box beside the visible part of its panel', folded: 'box in a folded panel', faded: 'box in a faded out panel',
})) {
  test(name, async (t) => {
    await go(t, `toolbar?${layout}`);
    await click(t);
    await never(t, 'start');
    equal((await site(t.page)).dictations, 1, 'site clicks');
  });
}
test('drawer that closes while recording: offers Copy', async (t) => {
  await go(t, 'field?textarea');
  await click(t);
  await recording(t.browser, t.page);
  await t.page.evaluate(() => { window.parts.box.style.transform = 'translateX(-2000px)'; });
  await press(t.page);
  await pillSays(t, 'Copy text');
  equal(await text(t.page), '', 'text');
});
test('button in a dialog over a link', async (t) => {
  await go(t, 'toolbar?dialog');
  await dictate(t.browser, t.page);
  await until(async () => await text(t.page) === 'Hello from Verenu.|', 'the text');
});

test('right box: the search field next to its own button', async (t) => {
  await go(t, 'mic?search');
  await t.page.mouse.click(...await point(t.page, 'box'));
  await dictate(t.browser, t.page);
  await until(async () => await text(t.page) === '|Hello from Verenu.', 'the text in the search field');
});

/** Our own microphone in the text box, or null. */
async function ownMic(t) {
  const frames = await t.browser.inContentScript(t.page, () => {
    for (const el of document.querySelectorAll('div')) {
      const button = chrome.dom.openOrClosedShadowRoot(el)?.querySelector('[popover]:not([role]) button');
      if (!button) continue;
      const { x, y, width, height } = button.getBoundingClientRect();
      return { x, y, width, height, name: button.ariaLabel, title: button.title, className: button.className };
    }
    return null;
  });
  return frames.find((f) => f.value)?.value ?? null;
}
const waitForMic = (t) => until(() => ownMic(t), 'our microphone');
const noMic = async (t, wait = 500) => {
  await sleep(wait);
  equal(await ownMic(t), null, 'our microphone');
};
const focusBox = async (t) => t.page.mouse.click(...await point(t.page, 'box'));
const pressMic = async (t) => {
  const { x, y, width, height } = await waitForMic(t);
  await t.page.mouse.click(x + width / 2, y + height / 2);
};
/** Asserts that the microphone touches none of these. */
async function clearOf(t, selector) {
  const mic = await waitForMic(t);
  const hits = await t.page.evaluate(([m, s]) => [...document.querySelectorAll(s)].filter((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const rects = el.matches('p, b') ? [...range.getClientRects()] : [el.getBoundingClientRect()];
    return rects.some((r) => r.width && r.right > m.x && r.left < m.x + m.width && r.bottom > m.y && r.top < m.y + m.height);
  }).map((el) => el.outerHTML.slice(0, 60)), [mic, selector]);
  equal(hits, [], 'under the microphone');
}
const SHORTCUT = 'Control+Alt+d';

group = 'Microphone in the text box';
test('appears on focus, dictates, stops, and goes on blur', async (t) => {
  await go(t, 'mic?plain');
  const before = await t.page.evaluate(() => JSON.stringify([document.body.scrollHeight, document.getElementById('box').getBoundingClientRect()]));
  await noMic(t, 300);
  await focusBox(t);
  equal((await waitForMic(t)).name, 'Dictate with Verenu', 'name');
  equal(await t.page.evaluate(() => JSON.stringify([document.body.scrollHeight, document.getElementById('box').getBoundingClientRect()])), before, 'layout');
  await clearOf(t, 'textarea');
  await t.shot(t.page, 'mic-light');
  await t.page.evaluate(() => { window.seen.length = 0; });
  await sleep(450);
  await pressMic(t);
  await recording(t.browser, t.page);
  equal((await ownMic(t)).name, 'Stop dictating', 'name while recording');
  await t.shot(t.page, 'mic-recording');
  await pressMic(t);
  await until(async () => await text(t.page) === 'Hello from Verenu.', 'the text');
  equal(await t.page.evaluate(() => [window.seen, document.activeElement.id]), [[], 'box'], 'page events and focus');
  equal((await waitForMic(t)).name, 'Dictate with Verenu', 'name afterwards');
  await t.page.mouse.click(5, 5);
  await until(async () => !await ownMic(t), 'the microphone to go');
});
test('dark page', async (t) => {
  await go(t, 'mic?dark');
  await focusBox(t);
  equal((await waitForMic(t)).className, 'dark', 'look');
  await t.shot(t.page, 'mic-dark');
});
test('only on fields for running text', async (t) => {
  await go(t, 'fields');
  const wrong = [];
  for (const [i, [html, want]] of (await t.page.evaluate('rows')).entries()) {
    await t.page.locator('.row').nth(i).evaluate((row) => { document.activeElement?.blur(); row.scrollIntoView({ block: 'center' }); row.querySelector('.f:not(label), input').focus(); });
    await (want ? waitForMic(t).catch(() => {}) : sleep(320));
    if (Boolean(await ownMic(t)) !== want) wrong.push(html);
  }
  equal(wrong, [], 'wrong');
});
test('beside a crowded box: clear of text and buttons', async (t) => {
  await go(t, 'mic?crowded');
  await focusBox(t);
  await clearOf(t, 'button, p, textarea');
  await t.shot(t.page, 'mic-crowded');
});
test('no free place: stays away', async (t) => {
  await go(t, 'mic?full');
  await focusBox(t);
  await noMic(t);
});
test('in the padding of a search field', async (t) => {
  await go(t, 'mic?padded');
  await focusBox(t);
  await clearOf(t, 'button');
  const { x, width } = await waitForMic(t);
  const right = await t.page.evaluate(() => document.getElementById('box').getBoundingClientRect().right);
  assert(x > right - 40 && x + width < right, `it is at ${x}`);
});
test('full-page editor: gives way to the text, for good', async (t) => {
  await go(t, 'mic?editor');
  await focusBox(t);
  await waitForMic(t);
  await t.page.evaluate(() => window.model.set('x'.repeat(8000)));
  await until(async () => !await ownMic(t), 'the microphone to go');
  await t.page.evaluate(() => window.model.set('short'));
  await noMic(t, 1500);
});
test('follows scrolling and resizing', async (t) => {
  await go(t, 'mic?scroller');
  await focusBox(t);
  const offset = async () => {
    const mic = await ownMic(t);
    const r = await t.page.evaluate(() => { const { right, bottom } = document.getElementById('box').getBoundingClientRect(); return [right, bottom]; });
    return mic && [Math.round(mic.x - r[0]), Math.round(mic.y - r[1])];
  };
  await waitForMic(t);
  const start = await offset();
  await t.page.evaluate(() => { document.getElementById('scroller').scrollTop = 60; scrollTo(0, 40); });
  await until(async () => JSON.stringify(await offset()) === JSON.stringify(start), 'it to follow the scrolling', 300);
  await t.page.evaluate(() => { document.getElementById('box').style.width = '300px'; });
  await until(async () => JSON.stringify(await offset()) === JSON.stringify(start), 'it to follow the resizing', 600);
  await t.page.evaluate(() => { document.getElementById('scroller').scrollTop = 600; });
  await until(async () => !await ownMic(t), 'it to go with the box', 2500);
  await t.page.evaluate(() => { document.getElementById('scroller').scrollTop = 0; });
  await waitForMic(t);
});
test('does not flicker while typing', async (t) => {
  await go(t, 'mic?plain');
  await focusBox(t);
  await waitForMic(t);
  await t.page.evaluate(() => {
    window.changes = 0;
    new MutationObserver((list) => { window.changes += list.length; }).observe(document.documentElement, { childList: true });
  });
  const { x, y } = await ownMic(t);
  await t.page.keyboard.type('Some words that I type here, for longer than a second.', { delay: 30 });
  equal([await t.page.evaluate(() => window.changes), (await ownMic(t)).x, (await ownMic(t)).y], [0, x, y], 'changes and place');
});
test('stays away where the site has a button, also after the site hides it', async (t) => {
  await go(t, 'mic?swap');
  await focusBox(t);
  await noMic(t);
  await t.page.keyboard.type('text');
  await noMic(t, 1300);
});
test('goes when the site shows its button later', async (t) => {
  await go(t, 'mic?late');
  await focusBox(t);
  await waitForMic(t);
  await t.page.evaluate(() => window.addMic());
  await until(async () => !await ownMic(t), 'the microphone to go');
});
test('editor in an iframe', async (t) => {
  await go(t, 'mic?frame');
  await focusBox(t);
  await clearOf(t, 'iframe');
  await sleep(450);
  await pressMic(t);
  await recording(t.browser, t.page);
  await pressMic(t);
  await until(async () => await text(t.page) === 'Hello from Verenu.', 'the text');
});
test('Verenu closed: says so, and the microphone stays', async (t) => {
  t.browser.control({ running: false });
  await go(t, 'mic?plain');
  await focusBox(t);
  await waitForMic(t);
  await sleep(450);
  await pressMic(t);
  await pillSays(t, 'Verenu is closed');
  equal((await waitForMic(t)).name, 'Dictate with Verenu', 'name');
});
test('off for this site and for everywhere, at once', async (t) => {
  await go(t, 'mic?plain');
  await focusBox(t);
  await waitForMic(t);
  const popup = await t.browser.popup(t.page);
  for (const id of ['#mic-here', '#mic']) {
    await popup.bringToFront();
    await popup.locator(id).uncheck();
    await until(async () => !await ownMic(t), `the microphone to go after ${id}`);
    await popup.locator(id).check();
    await t.page.bringToFront();
    await waitForMic(t);
  }
  equal((await t.browser.stored('settings')).micOff, [], 'sites without it');
  await popup.locator('#site').uncheck();
  await until(async () => !await ownMic(t), 'the microphone to go with the site');
});
test('no message to Verenu until it is pressed', async (t) => {
  await go(t, 'mic?plain');
  await focusBox(t);
  await waitForMic(t);
  equal(t.browser.ops(), [], 'requests');
});

group = 'Shortcut';
test('starts and stops, and the page sees none of it', async (t) => {
  await go(t, 'mic?plain');
  await focusBox(t);
  await sleep(200);
  await t.page.evaluate(() => { window.seen.length = 0; });
  await t.page.keyboard.press(SHORTCUT);
  await recording(t.browser, t.page);
  await t.page.keyboard.press(SHORTCUT);
  await until(async () => await text(t.page) === 'Hello from Verenu.', 'the text');
  equal((await t.page.evaluate(() => window.seen)).filter((e) => /d$/i.test(e) && !/(Control|Alt)$/.test(e)), [], 'page events');
  await t.page.keyboard.type('d');
  equal(await text(t.page), 'Hello from Verenu.d', 'the key by itself');
});
test('Escape cancels', async (t) => {
  await go(t, 'mic?plain');
  await focusBox(t);
  await sleep(200);
  await t.page.keyboard.press(SHORTCUT);
  await recording(t.browser, t.page);
  await t.page.keyboard.press('Escape');
  await until(() => t.browser.ops().includes('cancel'), 'cancel');
  equal(await text(t.page), '', 'text');
});
test('held down, it starts once', async (t) => {
  await go(t, 'mic?plain');
  await focusBox(t);
  await sleep(200);
  await t.page.keyboard.down('Control');
  await t.page.keyboard.down('Alt');
  for (let i = 0; i < 6; i++) await t.page.keyboard.down('d');
  await recording(t.browser, t.page);
  await never(t, 'stop');
  equal(await text(t.page), '', 'text');
  for (const key of ['d', 'Alt', 'Control']) await t.page.keyboard.up(key);
});
test('in an editor iframe', async (t) => {
  await go(t, 'mic?frame');
  await focusBox(t);
  await sleep(200);
  await t.page.keyboard.press(SHORTCUT);
  await recording(t.browser, t.page);
  await t.page.keyboard.press(SHORTCUT);
  await until(async () => await text(t.page) === 'Hello from Verenu.', 'the text');
});
test('keys without a code, as input methods send them, reach the page', async (t) => {
  await go(t, 'mic?plain');
  await focusBox(t);
  await sleep(200);
  const cdp = await t.browser.context.newCDPSession(t.page);
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'é', text: 'é' });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'é' });
  equal(await text(t.page), 'é', 'text');
  const seen = await t.page.evaluate(() => window.seen);
  assert(seen.includes('keydown é') && seen.includes('keyup é'), `the page saw ${seen}`);
});
test('without a text box', async (t) => {
  await go(t, 'mic?plain');
  await t.page.mouse.click(5, 5);
  await sleep(200);
  await t.page.keyboard.press(SHORTCUT);
  await pillSays(t, 'Click in a text box first');
  await never(t, 'start', 100);
});
test('on a site that is off, the page gets the keys', async (t) => {
  await t.browser.store({ sites: { [t.base]: 'off' } });
  await go(t, 'mic?plain');
  await focusBox(t);
  await sleep(200);
  await t.page.keyboard.press(SHORTCUT);
  await never(t, 'start');
  assert((await t.page.evaluate(() => window.seen)).includes('keydown d'), 'the page did not get the key');
});
test('changed in the popup, and turned off', async (t) => {
  await go(t, 'mic?plain');
  const popup = await t.browser.popup(t.page);
  const button = popup.locator('#shortcut');
  await popup.locator('#shortcut').getByText('Ctrl+Alt+D').waitFor();
  await button.click();
  await popup.keyboard.press('Control+c');
  await popup.locator('#shortcut-help').getByText('Use two of').waitFor();
  await t.shot(popup, 'popup-shortcut');
  await popup.keyboard.press('Escape');
  await button.getByText('Ctrl+Alt+D').waitFor();
  await button.click();
  await popup.keyboard.press('Alt+Shift+k');
  await button.getByText('Alt+Shift+K').waitFor();
  await t.page.bringToFront();
  await focusBox(t);
  await sleep(200);
  await t.page.keyboard.press(SHORTCUT);
  await never(t, 'start');
  await t.page.keyboard.press('Alt+Shift+k');
  await recording(t.browser, t.page);
  await t.page.keyboard.press('Escape');
  await popup.bringToFront();
  await button.click();
  await popup.keyboard.press('Backspace');
  await button.getByText('No shortcut').waitFor();
  equal((await t.browser.stored('settings')).shortcut, null, 'saved');
});

group = 'All sites';
const withAll = (t, sites = {}) => t.browser.store({ sites, settings: { all: true } });
test('never asks, on a new site or in a frame of another one', async (t) => {
  await withAll(t);
  await go(t, 'field?textarea');
  await dictate(t.browser, t.page);
  await until(async () => await text(t.page) === 'Hello from Verenu.', 'the text');
  await go(t, `frame?other=${t.other}`);
  await dictate(t.browser, t.page);
  await until(async () => await text(t.page) === 'Hello from Verenu.', 'the text in the frame');
  noConfirmWindow(t);
  equal(await t.browser.stored('sites'), {}, 'saved sites');
});
test('a site that is off stays off, also as a frame', async (t) => {
  await withAll(t, { [t.other]: 'off' });
  await go(t, `frame?other=${t.other}`);
  await click(t);
  await siteTookIt(t);
  await go(t, 'field?textarea', t.other);
  await click(t);
  await siteTookIt(t);
  await never(t, 'start', 100);
});
test('a frame without an origin is still left alone', async (t) => {
  await withAll(t);
  await go(t, 'frame?sandbox');
  await press(t.page);
  await siteTookIt(t);
  await never(t, 'start', 100);
});
test('without the browser\'s permission the choice does not count', async (t) => {
  await withAll(t);
  const sw = await t.browser.worker();
  await sw.evaluate(() => { globalThis.realContains = chrome.permissions.contains; chrome.permissions.contains = async ({ origins }) => origins.length === 1; });
  try {
    await go(t, 'field?textarea');
    await click(t);
    await confirmWindow(t);
    await never(t, 'start', 100);
  } finally {
    await sw.evaluate(() => { chrome.permissions.contains = globalThis.realContains; });
  }
});
test('permission taken back: open pages stop at once', async (t) => {
  await withAll(t);
  await go(t, 'mic?plain');
  await focusBox(t);
  await waitForMic(t);
  const sw = await t.browser.worker();
  await sw.evaluate(() => { globalThis.realContains = chrome.permissions.contains; chrome.permissions.contains = async () => false; chrome.permissions.onRemoved.dispatch({ origins: [] }); });
  try {
    await until(async () => !await ownMic(t), 'our microphone to go');
    await t.page.keyboard.press(SHORTCUT);
    await go(t, 'field?textarea');
    await click(t);
    await siteTookIt(t);
    await never(t, 'start', 100);
    noConfirmWindow(t);
  } finally {
    await sw.evaluate(() => { chrome.permissions.contains = globalThis.realContains; });
  }
});
test('popup: choose it, turn one site off, and go back', async (t) => {
  await t.browser.store({ sites: {} });
  await go(t, 'field?textarea');
  const popup = await t.browser.popup(t.page);
  await popup.locator('#shortcut').getByText('Ctrl').waitFor();
  assert(await popup.locator('#ask').isChecked(), '"Ask on each site" is not the default');
  await popup.locator('#all').click();
  await until(async () => (await t.browser.stored('settings'))?.all, 'the choice');
  await until(() => popup.locator('#site').isChecked(), 'this site to be on');
  await sleep(250);
  await t.shot(popup, 'popup-all');
  await popup.locator('#site').click();
  await until(async () => (await t.browser.stored('sites'))[t.base] === 'off', 'the site to be off');
  // The test copy cannot give its permission back, so only the choice changes here.
  await popup.locator('#ask').click();
  await until(async () => (await t.browser.stored('settings')).all === false, 'the choice to be undone');
  equal(await t.browser.stored('sites'), { [t.base]: 'off' }, 'sites');
});
test('popup: the browser\'s question comes from our own window, and only a yes counts', async (t) => {
  await t.browser.store({ sites: {} });
  await go(t, 'field?textarea');
  const allow = await allowWindow(t, '#all');
  equal(await allow.locator('h1').textContent(), 'Use Verenu on all sites?', 'the question');
  assert(await allow.locator('#tradeoff').isVisible(), 'the tradeoff is missing');
  await t.shot(allow, 'allow-all');
  await allow.evaluate(() => { chrome.permissions.request = async () => false; });
  await allow.locator('#yes').click();
  await allow.locator('#message').getByText('nothing changed').waitFor();
  assert(!(await t.browser.stored('settings'))?.all, 'it counts after a refusal');
  await allow.evaluate(() => { chrome.permissions.request = async () => true; });
  await allow.locator('#yes').click().catch(closedWhileClicking);
  await until(async () => (await t.browser.stored('settings'))?.all, 'the choice');
  await until(() => allow.isClosed(), 'the window to close');
});

group = 'Permission';
test('first use asks in our own window, then remembers', async (t) => {
  await t.browser.store({ sites: {} });
  await go(t, 'field?textarea');
  await click(t);
  const ask = await confirmWindow(t);
  await ask.waitForFunction(() => document.getElementById('origin')?.textContent);
  await t.shot(ask, 'confirm');
  equal(await ask.locator('h1').textContent(), `Let ${t.base} use Verenu for dictation?`, 'question');
  assert(await ask.locator('#yes').isDisabled(), 'Allow was ready at once');
  await never(t, 'start', 100);
  await ask.locator('#yes').click().catch(closedWhileClicking);
  await recording(t.browser, t.page);
  await press(t.page);
  await until(async () => await text(t.page) === 'Hello from Verenu.', 'the text');
  equal(await t.browser.stored('sites'), { [t.base]: 'on' }, 'saved');
  await dictate(t.browser, t.page);
  noConfirmWindow(t);
});
test('"Do not allow" gives the click back and is remembered', async (t) => {
  await t.browser.store({ sites: {} });
  await go(t, 'field?textarea');
  await click(t);
  await (await confirmWindow(t)).locator('#no').click().catch(closedWhileClicking);
  await siteTookIt(t);
  equal(await t.browser.stored('sites'), { [t.base]: 'off' }, 'saved');
  await never(t, 'start', 100);
});
test('closing the question gives the click back and decides nothing', async (t) => {
  await t.browser.store({ sites: {} });
  await go(t, 'field?textarea');
  await click(t);
  await (await confirmWindow(t)).close();
  await siteTookIt(t);
  equal(await t.browser.stored('sites'), {}, 'saved');
  // A page must not get the question again with every click.
  await sleep(600);
  await press(t.page);
  await until(async () => (await site(t.page)).dictations === 2, 'the site to get the second click');
  noConfirmWindow(t);
  // The user can still ask for it.
  await t.page.mouse.click(...await point(t.page, 'box'));
  await t.browser.command(t.page);
  await confirmWindow(t);
});
test('question about a very long name', async (t) => {
  const ask = await t.browser.context.newPage();
  await ask.setViewportSize({ width: 440, height: 262 });
  await ask.addInitScript(() => {
    const listeners = [];
    const port = { onDisconnect: { addListener() {} }, onMessage: { addListener: (f) => listeners.push(f) }, postMessage() {} };
    chrome.runtime.connect = () => port;
    window.say = (message) => listeners.forEach((f) => f(message));
  });
  await ask.goto(`${EXTENSION_URL}/pages/confirm.html`);
  const long = `https://accounts.google.com.${'a'.repeat(60)}.${'b'.repeat(60)}.${'c'.repeat(40)}.evil.example`;
  await ask.evaluate((origin) => window.say({ origin, top: 'https://example.com' }), long);
  await t.shot(ask, 'confirm-long');
  const [name, allow] = await ask.evaluate(() => ['origin', 'yes'].map((id) => document.getElementById(id).getBoundingClientRect().toJSON()));
  assert(name.top >= 0 && name.bottom <= allow.top && allow.bottom <= 262, `name ends at ${name.bottom}, Allow is at ${allow.top} to ${allow.bottom}`);
  await sleep(800);
  assert(await ask.locator('#yes').isEnabled(), 'Allow is not ready');
  await ask.evaluate(() => { dispatchEvent(new Event('blur')); dispatchEvent(new Event('focus')); });
  assert(await ask.locator('#yes').isDisabled(), 'Allow was ready right after the focus came back');
});
test('a frame from another origin does not inherit the page\'s permission', async (t) => {
  // Even though that origin is allowed as a page of its own.
  await t.browser.store({ sites: { [t.base]: 'on', [t.other]: 'on' } });
  await go(t, `frame?other=${t.other}`);
  await click(t);
  const ask = await confirmWindow(t);
  await ask.waitForFunction(() => document.getElementById('origin')?.textContent);
  equal([await ask.locator('#origin').textContent(), await ask.locator('#top').textContent()], [t.other, t.base], 'question');
  await never(t, 'start', 100);
  await ask.locator('#yes').click().catch(closedWhileClicking);
  await recording(t.browser, t.page);
  equal((await t.browser.stored('sites'))[`${t.other} in ${t.base}`], 'on', 'saved');
  equal(t.browser.log().find((e) => e.op === 'start').site, new URL(t.other).host, 'site name on the pill');
});
test('a frame without an origin is left alone', async (t) => {
  await go(t, 'frame?sandbox');
  await press(t.page);
  await siteTookIt(t);
  noConfirmWindow(t);
});

group = 'Claude';
for (const [kind, name] of Object.entries({ duet: 'Duet, "Press and hold to record"', chat: 'normal box, "Dictate"' })) {
  const own = (t) => t.page.evaluate(() => window.own);
  const untouched = async (t) => equal([await own(t), (await site(t.page)).events], [{ recordings: 0, calls: 0 }, []], 'what the site saw');
  const landed = (t) => until(async () => await text(t.page) === 'Hello from Verenu.', 'the text');
  test(`${name}: click, and click again`, async (t) => {
    await go(t, `claude?${kind}`);
    if (kind === 'duet') await t.shot(t.page, 'claude');
    await dictate(t.browser, t.page);
    await landed(t);
    await untouched(t);
  });
  test(`${name}: hold`, async (t) => {
    await go(t, `claude?${kind}`);
    await approach(t.browser, t.page);
    await t.page.mouse.down();
    await recording(t.browser, t.page);
    await sleep(500);
    await t.page.mouse.up();
    await landed(t);
    await untouched(t);
  });
  test(`${name}: finish and cancel in Verenu's pill, the shortcut and Escape`, async (t) => {
    await go(t, `claude?${kind}`);
    for (const during of ['user_cancel', 'escape', 'user_stop']) {
      t.browser.control({ during });
      await t.page.mouse.click(...await point(t.page, 'box'));
      await click(t);
      await until(() => phase(t.browser, t.page), 'the start');
      if (during === 'escape') await t.page.keyboard.press('Escape');
      if (during !== 'user_stop') await until(async () => !await phase(t.browser, t.page), 'the end');
      if (during !== 'user_stop') equal(await text(t.page), '', `text after ${during}`);
    }
    await landed(t);
    t.browser.control();
    await t.page.close(); // The harness finds a tab by its address.
    await go(t, `claude?${kind}`);
    await t.page.mouse.click(...await point(t.page, 'box'));
    await sleep(200);
    await t.page.keyboard.press(SHORTCUT);
    await recording(t.browser, t.page);
    await t.page.keyboard.press(SHORTCUT);
    await landed(t);
    await untouched(t);
  });
  test(`${name}: the call stays the site's, and we add no microphone`, async (t) => {
    await go(t, `claude?${kind}`);
    await t.page.mouse.click(...await point(t.page, 'box'));
    await sleep(500);
    assert(!await ownMic(t), 'our microphone is there as well');
    const [x, y] = await point(t.page, 'call');
    await t.page.mouse.move(x, y, { steps: 4 });
    await sleep(200);
    await t.page.mouse.click(x, y);
    await t.page.mouse.down();
    await sleep(600);
    await t.page.mouse.up();
    equal((await own(t)).calls, 2, 'calls');
    await never(t, 'start');
  });
  test(`${name}: Verenu closed, the site gets the real press`, async (t) => {
    t.browser.control({ running: false });
    await go(t, `claude?${kind}`);
    await click(t);
    await pillSays(t, 'Verenu is closed');
    equal((await site(t.page)).events, ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'], 'site events');
    await never(t, 'start', 100);
  });
}

group = 'Tabs that were already open';
/** A tab as it was before the extension came: no script of ours in it. */
async function oldTab(t, path) {
  const sw = await t.browser.worker();
  await sw.evaluate(() => chrome.scripting.unregisterContentScripts());
  await go(t, path);
  assert((await t.browser.inContentScript(t.page, () => !globalThis.verenu))[0].value, 'the page already had the script');
  return sw;
}
for (const [name, happens] of Object.entries({
  'installed or updated': () => chrome.runtime.onInstalled.dispatch({ reason: 'install' }),
  'switched to All sites': () => chrome.permissions.onAdded.dispatch({ origins: ['https://*/*', 'http://*/*'] }),
})) {
  test(`${name}: the microphone works without a refresh`, async (t) => {
    const sw = await oldTab(t, 'claude?duet');
    const second = await open(t.browser, `${t.base}/claude?chat`);
    await sw.evaluate(`(${happens})()`);
    for (const page of [t.page, second]) {
      await until(async () => (await t.browser.inContentScript(page, () => globalThis.verenu?.running))[0].value, 'the script');
      await page.bringToFront();
      await dictate(t.browser, page);
      await until(async () => await text(page) === 'Hello from Verenu.', 'the text');
      t.browser.clearLog();
    }
    equal(await t.page.evaluate(() => window.own.recordings), 0, 'recordings of the site');
  });
}

group = 'Hostile pages';
test('made-up clicks and keys do nothing', async (t) => {
  await go(t, 'hostile?synthetic');
  await approach(t.browser, t.page);
  await t.page.evaluate(() => window.attack());
  await never(t, 'start');
});
for (const [kind, name] of Object.entries({
  transparent: 'see-through button over another one', huge: 'page-sized button', mislabeled: '"Play video" labeled "Dictate"', label: 'label elsewhere that clicks the button',
})) {
  test(name, async (t) => {
    await go(t, `hostile?${kind}`);
    await approach(t.browser, t.page);
    await press(t.page);
    await never(t, 'start');
  });
}
test('button that jumps under the pointer', async (t) => {
  await go(t, 'hostile?moving');
  // Verenu is known to be ready before the trick.
  await t.page.mouse.move(...await t.page.locator('#mic').boundingBox().then((b) => [b.x + 5, b.y + 5]), { steps: 2 });
  await until(() => t.browser.ops().includes('ready'), 'ready');
  await t.page.mouse.move(...await point(t.page, 'mic'), { steps: 3 });
  await sleep(100);
  await t.page.evaluate(() => window.jump());
  await sleep(100);
  await t.page.mouse.down();
  await t.page.mouse.up();
  await never(t, 'start');
});
test('picture painted over the button: a new site still has to ask', async (t) => {
  await t.browser.store({ sites: {} });
  await go(t, 'hostile?painted');
  await click(t);
  await confirmWindow(t);
  await never(t, 'start');
});
test('made-up messages reach nobody', async (t) => {
  await go(t, 'hostile?messages');
  equal(await t.page.evaluate(() => window.attack()), ['refused', 'refused', 'refused', 'refused'], 'calls from the page');
  await never(t, 'start');
  equal(await text(t.page), '', 'text');
});
test('page that rewired the DOM', async (t) => {
  await go(t, 'hostile?tampered');
  await dictate(t.browser, t.page);
  await until(async () => await text(t.page) === 'Hello from Verenu.', 'the text');
  equal(await t.page.evaluate(() => window.leaks), [], 'leaks');
});
test('content scripts cannot read the token', async (t) => {
  await go(t, 'field?textarea');
  const [{ value }] = await t.browser.inContentScript(t.page, () => chrome.storage.local.get('token').then((v) => v, (e) => String(e)));
  assert(typeof value === 'string' && value.includes('not allowed'), `got ${JSON.stringify(value)}`);
});
test('the extension cannot use the network', async (t) => {
  const result = await (await t.browser.worker()).evaluate((url) => fetch(url).then(() => 'reached', () => 'blocked'), `${t.base}/field`);
  equal(result, 'blocked', 'fetch');
});

test('focus moved to the button while the user types', async (t) => {
  await go(t, 'field?textarea');
  await t.page.evaluate(() => window.parts.box.addEventListener('keyup', () => window.parts.mic.focus()));
  await t.page.mouse.click(...await point(t.page, 'box'));
  await sleep(600);
  await t.page.keyboard.type('a b', { delay: 60 });
  await never(t, 'start');
});
test('button that jumps under a finger', async (t) => {
  await go(t, 'hostile?moving');
  await t.page.touchscreen.tap(...await point(t.page, 'box'));
  await until(() => t.browser.ops().includes('ready'), 'ready');
  const at = await point(t.page, 'mic');
  await t.page.evaluate(() => window.jump());
  await t.page.touchscreen.tap(...at);
  await never(t, 'start');
});
test('button without a face over another one', async (t) => {
  await go(t, 'hostile?bare');
  await approach(t.browser, t.page);
  await sleep(600);
  await press(t.page);
  await never(t, 'start');
});
test('button that became another one is not pressed for the user', async (t) => {
  await t.browser.store({ sites: {} });
  await go(t, 'field?textarea');
  await click(t);
  const ask = await confirmWindow(t);
  await t.page.evaluate(() => { window.parts.mic.setAttribute('aria-label', 'Send message'); });
  await ask.close();
  await sleep(500);
  equal((await site(t.page)).dictations, 0, 'site clicks');
});
test('page that stops our copy: the message stays', async (t) => {
  await go(t, 'field?textarea');
  await t.page.evaluate(() => window.addEventListener('copy', (e) => e.stopImmediatePropagation(), true));
  await click(t);
  await recording(t.browser, t.page);
  await t.page.evaluate(() => window.parts.box.remove());
  await press(t.page);
  await pillSays(t, 'Copy text');
  await pressPill(t, 'Copy text');
  await sleep(200);
  await pillSays(t, 'Copy text');
});

test('document.open() while recording: cancelled', async (t) => {
  await go(t, 'field?textarea');
  await click(t);
  await recording(t.browser, t.page);
  await t.page.evaluate(() => { document.open(); document.write('<button aria-label="Dictate">x</button>'); document.close(); });
  await until(() => t.browser.ops().includes('cancel'), 'the cancel');
});

test('made-up shortcut and clicks on our microphone do nothing', async (t) => {
  await go(t, 'mic?plain');
  await focusBox(t);
  await waitForMic(t);
  await sleep(450);
  await t.page.evaluate(() => {
    const keys = { key: 'd', code: 'KeyD', ctrlKey: true, altKey: true, bubbles: true, composed: true };
    for (const type of ['keydown', 'keypress', 'keyup']) document.activeElement.dispatchEvent(new KeyboardEvent(type, keys));
    const host = document.documentElement.querySelector(':scope > div');
    const { x, y } = document.activeElement.getBoundingClientRect();
    for (const type of ['pointerdown', 'pointerup', 'click']) host.dispatchEvent(new PointerEvent(type, { bubbles: true, composed: true, isPrimary: true, clientX: x, clientY: y, detail: 1 }));
    host.click();
  });
  await never(t, 'start');
});
for (const [name, trick] of Object.entries({
  'our microphone made see-through': () => { document.documentElement.querySelector(':scope > div').style.cssText = 'opacity:.01'; },
  'our microphone moved under the pointer': () => { document.getElementById('box').style.marginLeft = '30px'; },
})) {
  test(name, async (t) => {
    await go(t, 'mic?plain');
    await focusBox(t);
    await waitForMic(t);
    await sleep(700);
    await t.page.evaluate(trick);
    if (name.includes('moved')) await sleep(230);
    await pressMic(t);
    await never(t, 'start');
  });
}
test('the page cannot look into our microphone', async (t) => {
  await go(t, 'mic?plain');
  await focusBox(t);
  await waitForMic(t);
  equal(await t.page.evaluate(() => { const host = document.documentElement.querySelector(':scope > div'); return [host.shadowRoot, host.innerHTML, typeof window.verenu]; }), [null, '', 'undefined'], 'seen');
});

group = 'Our own windows';
test('connect shows the code and waits for Verenu', async (t) => {
  await t.browser.store({ token: null, paired: false });
  t.browser.control({ pairing: 'pending' });
  const page = (t.page = await t.browser.context.newPage());
  await page.goto(`${EXTENSION_URL}/pages/connect.html`);
  await page.locator('#code').getByText('A1B2C3D4E5F6').waitFor();
  await t.shot(page, 'connect');
  assert(/^[0-9a-f]{64}$/.test(await t.browser.stored('token')), 'token is not 32 random bytes');
  t.browser.control({ pairing: 'approved' });
  await page.locator('h1').getByText('Connected', { exact: true }).waitFor();
  equal(await t.browser.stored('paired'), true, 'paired');
});
test('connect shows our ID until Verenu knows us', async (t) => {
  await loseHost(t);
  try {
    await t.page.close();
    await t.browser.store({ token: null, paired: false });
    t.browser.control();
    const page = (t.page = await t.browser.context.newPage());
    await page.goto(`${EXTENSION_URL}/pages/connect.html`);
    await page.locator('#app-id').getByText(new URL(EXTENSION_URL).host, { exact: true }).waitFor();
    await t.shot(page, 'connect-setup');
    await page.locator('#copy').click();
    await page.locator('#message').getByText('Copied.').waitFor();
    assert(!await t.browser.stored('token'), 'it kept a token');
  } finally {
    renameSync(`${t.browser.hostManifest}.off`, t.browser.hostManifest);
  }
  t.browser.clearLog();
  await t.page.locator('#again').click();
  await t.page.locator('h1').getByText('Connected', { exact: true }).waitFor();
  equal(t.browser.log().find(({ op }) => op === 'pair')?.name, 'Mic buttons in Chrome', 'the name we send');
});
for (const [name, control, says] of [
  ['connect, denied', { pairing: 'denied_or_expired' }, 'did not approve'], ['connect, Verenu not running', { running: false }, 'not running'],
]) {
  test(name, async (t) => {
    await t.browser.store({ token: null, paired: false });
    t.browser.control(control);
    const page = (t.page = await t.browser.context.newPage());
    await page.goto(`${EXTENSION_URL}/pages/connect.html`);
    await page.locator('#message').getByText(says).waitFor({ timeout: 5000 });
    assert(!await t.browser.stored('paired'), 'it counts as connected');
  });
}
test('popup: a site is on only after Chrome granted it', async (t) => {
  await t.browser.store({ sites: {} });
  await go(t, 'field?textarea');
  const allow = await allowWindow(t, '#site');
  equal(await allow.locator('h1').textContent(), `Use Verenu on ${new URL(t.base).host}?`, 'the question');
  assert(!await allow.locator('#tradeoff').isVisible(), 'the tradeoff of all sites shows');
  await allow.evaluate(() => { chrome.permissions.request = async () => false; });
  await allow.locator('#yes').click();
  await allow.locator('#message').getByText('nothing changed').waitFor();
  equal(await t.browser.stored('sites'), {}, 'after a refusal');
  await allow.evaluate(() => { chrome.permissions.request = async () => true; });
  await allow.locator('#yes').click().catch(closedWhileClicking);
  await until(async () => (await t.browser.stored('sites'))[t.base] === 'on', 'the site to be on');
});
test('popup: this site, the list and disconnecting', async (t) => {
  await t.browser.store({ sites: { 'https://example.com': 'on' } });
  await go(t, 'field?textarea');
  const popup = await t.browser.popup(t.page);
  await popup.locator('#status').getByText('Connected', { exact: true }).waitFor();
  equal(await popup.locator('#host').textContent(), new URL(t.base).host, 'host');
  await t.shot(popup, 'popup');
  await popup.emulateMedia({ colorScheme: 'dark' });
  await t.shot(popup, 'popup-dark');
  await popup.locator('#site').check();
  await until(async () => (await t.browser.stored('sites'))[t.base] === 'on', 'the site to be on');
  await popup.locator('#site').uncheck();
  await until(async () => (await t.browser.stored('sites'))[t.base] === 'off', 'the site to be off');
  await popup.getByRole('button', { name: 'Remove https://example.com' }).click();
  await until(async () => !('https://example.com' in await t.browser.stored('sites')), 'the site to be removed');
  await popup.locator('#disconnect').click();
  await popup.locator('#status').getByText('Not connected').waitFor();
  equal([await t.browser.stored('token'), t.browser.ops().includes('unpair')], [null, true], 'token and unpair');
});
test('popup: its corners take the color of the website behind them, short and tall', async (t) => {
  // Ardia 0.2.51 on Wayland cannot show this in a test. It was looked at in the real window.
  await go(t, 'field?textarea');
  await t.page.evaluate(() => { document.documentElement.style.background = 'rgb(250, 249, 245)'; });
  const popup = await t.browser.popup(t.page);
  const got = () => popup.evaluate(() => ({ behind: document.documentElement.style.background, radius: getComputedStyle(document.body).borderRadius, height: document.body.offsetHeight }));
  await until(async () => (await got()).radius === '12px', 'the round corners');
  const short = await got();
  equal(short.behind.match(/rgb\([^)]*\)/g), Array(4).fill('rgb(250, 249, 245)'), 'colors');
  // The website is dark further down, where the popup ends once it is taller.
  await t.page.evaluate((top) => {
    document.body.append(Object.assign(document.createElement('div'), { style: `position: fixed; inset: ${top}px 0 0; background: rgb(1, 2, 3)` }));
  }, short.height + 20);
  await popup.locator('#shortcut').click();
  await popup.evaluate(() => { document.body.style.paddingBottom = '120px'; });
  await until(async () => (await got()).behind.split('rgb(1, 2, 3)').length === 3, 'the new colors');
  await t.browser.store({ sites: { [t.base]: 'off' } });
  await popup.reload();
  await popup.locator('#status').getByText('Connected').waitFor();
  await sleep(200);
  equal([(await got()).behind, (await got()).radius], ['', '0px'], 'on a site that is off');
});
