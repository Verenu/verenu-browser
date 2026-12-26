// Behaviour around the insertion: connection trouble, permission, hostile pages, our own windows.
import { renameSync } from 'node:fs';
import { EXTENSION_URL, sleep, until } from './harness.mjs';
import { approach, dictate, frameWith, open, pill, point, press, recording, site, text } from './patterns.mjs';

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

group = 'Site keeps its own dictation';
for (const [name, control] of Object.entries({
  'Verenu not running': { running: false }, 'Verenu busy': { busy: true }, 'Verenu not set up': { ready: false }, 'token revoked in Verenu': { known: false },
})) {
  test(name, async (t) => {
    t.browser.control(control);
    await go(t, 'field?textarea');
    await click(t);
    await siteTookIt(t);
    await never(t, 'start', 100);
  });
}
test('never connected', async (t) => {
  await t.browser.store({ token: null, paired: false });
  await go(t, 'field?textarea');
  await press(t.page);
  await siteTookIt(t);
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
for (const [name, control] of Object.entries({
  'Verenu quits after hover, click is replayed': { running: false }, 'Verenu becomes busy after hover, click is replayed': { startError: 'busy' },
  'start takes too long, click is replayed': { startDelay: 7000 },
})) {
  test(name, async (t) => {
    await go(t, 'field?textarea');
    await approach(t.browser, t.page);
    t.browser.control(control);
    await press(t.page);
    await siteTookIt(t);
    equal(await pill(t.browser, t.page), null, 'pill');
  });
}
test('site turned off', async (t) => {
  await t.browser.store({ sites: { [t.base]: 'off' } });
  await sleep(300); // a host from the test before may still be writing its log
  await go(t, 'field?textarea');
  await press(t.page);
  await siteTookIt(t);
  equal(t.browser.ops(), [], 'requests');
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
    await pillSays(t, 'recording');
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
  await pillSays(t, 'recording');
  await t.page.touchscreen.tap(...await point(t.page, 'mic'));
  await until(async () => await text(t.page) === 'Hello from Verenu.', 'the text');
  equal((await site(t.page)).events, [], 'site events');
});
test('a double click starts once and does not stop', async (t) => {
  t.browser.control({ startDelay: 300 });
  await go(t, 'field?textarea');
  await approach(t.browser, t.page);
  await t.page.mouse.dblclick(...await point(t.page, 'mic'));
  await pillSays(t, 'recording');
  await never(t, 'stop');
});
test('Escape cancels and the page does not see it', async (t) => {
  await go(t, 'field?textarea');
  await t.page.evaluate(() => addEventListener('keydown', (e) => { window.escaped ||= e.key === 'Escape'; }, true));
  await click(t);
  await pillSays(t, 'recording');
  await t.page.keyboard.press('Escape');
  await until(() => t.browser.ops().includes('cancel'), 'cancel');
  equal(await pill(t.browser, t.page), null, 'pill');
  equal([await text(t.page), await t.page.evaluate(() => window.escaped)], ['', undefined], 'text and page');
});
test('Escape cancels while the caret is in an editor iframe', async (t) => {
  await go(t, 'tinymce');
  await t.page.mouse.click(...await point(t.page, 'box'));
  await click(t);
  await pillSays(t, 'recording');
  await t.page.keyboard.press('Escape');
  await until(() => t.browser.ops().includes('cancel'), 'cancel');
});
test('Stop and Cancel in the pill', async (t) => {
  await go(t, 'field?textarea');
  await click(t);
  await pillSays(t, 'recording');
  await pressPill(t, 'Cancel');
  await until(() => t.browser.ops().includes('cancel'), 'cancel');
  await sleep(200);
  await press(t.page);
  await pillSays(t, 'recording');
  await pressPill(t, 'Stop');
  await until(async () => await text(t.page) === 'Hello from Verenu.', 'the text');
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
  await pillSays(t, 'recording');
  await until(async () => await pill(t.browser, t.page) === null, 'the pill to go');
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
      await pillSays(t, 'recording');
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
test('slow result shows that Verenu is writing', async (t) => {
  t.browser.control({ processing: 1500 });
  await go(t, 'field?textarea');
  await dictate(t.browser, t.page);
  await pillSays(t, 'writing');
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
  await pillSays(t, 'recording');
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
  await pillSays(t, 'recording');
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
  await pillSays(t, 'recording');
  equal((await t.browser.stored('sites'))[`${t.other} in ${t.base}`], 'on', 'saved');
  equal(t.browser.log().find((e) => e.op === 'start').site, new URL(t.other).host, 'site name on the pill');
});
test('a frame without an origin is left alone', async (t) => {
  await go(t, 'frame?sandbox');
  await press(t.page);
  await siteTookIt(t);
  noConfirmWindow(t);
});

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
test('page removes the pill: the recording is cancelled', async (t) => {
  await go(t, 'field?textarea');
  await click(t);
  await recording(t.browser, t.page);
  await t.page.evaluate(() => document.documentElement.querySelector(':scope > div').remove());
  await until(() => t.browser.ops().includes('cancel'), 'the cancel');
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
test('page that stops our copy: the pill stays', async (t) => {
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
  const { hostname, protocol } = new URL(t.base);
  const popup = await t.browser.popup(t.page);
  await popup.locator('#status').getByText('Connected', { exact: true }).waitFor();
  await popup.evaluate(() => { chrome.permissions.request = async () => false; });
  await popup.locator('#site').click();
  await sleep(300);
  equal(await t.browser.stored('sites'), {}, 'after a refusal');
  // Chrome's question closes the popup, and the answer comes later.
  await popup.evaluate(() => { chrome.permissions.request = () => new Promise(() => {}); });
  await popup.locator('#site').click();
  await sleep(300);
  await popup.close();
  equal(await t.browser.stored('sites'), {}, 'while Chrome asks');
  await (await t.browser.worker()).evaluate((origins) => chrome.permissions.onAdded.dispatch({ origins }), [`${protocol}//${hostname}/*`]);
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
