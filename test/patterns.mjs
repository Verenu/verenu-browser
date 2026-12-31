// Every kind of text box we claim to support, and the checks made on each.
import { sleep, until } from './harness.mjs';

const START = 'Alpha omega';
/** @type {Array<{name: string, path: string, start?: string, text?: string, want?: string, lines?: boolean, undo?: boolean, ownCaret?: boolean}>} `ownCaret`: starts with a caret before the text */
export const PATTERNS = [
  { name: 'textarea', path: 'field?textarea' },
  { name: 'input type=text', path: 'field?text', lines: false },
  { name: 'input type=search', path: 'field?search', lines: false },
  { name: 'input type=url', path: 'field?url', lines: false },
  { name: 'input type=tel', path: 'field?tel', lines: false },
  { name: 'input type=email', path: 'field?email', start: 'a@b.co', text: 'm', want: 'a@b.com', lines: false },
  { name: 'input type=number', path: 'field?number', start: '12', text: '34', want: '1234', lines: false },
  { name: 'contenteditable', path: 'field?contenteditable' },
  { name: 'contenteditable=plaintext-only', path: 'field?plaintext-only' },
  { name: 'Lexical', path: 'lexical' },
  { name: 'ProseMirror (Enter sends)', path: 'prosemirror' },
  { name: 'TipTap (Enter sends)', path: 'tiptap' },
  { name: 'Slate', path: 'slate' },
  { name: 'Quill', path: 'quill' },
  { name: 'Draft.js', path: 'draft' },
  { name: 'CKEditor 5', path: 'ckeditor' },
  { name: 'TinyMCE (iframe)', path: 'tinymce', ownCaret: true },
  { name: 'CodeMirror 5', path: 'codemirror5', ownCaret: true },
  { name: 'CodeMirror 6', path: 'codemirror6' },
  { name: 'Monaco (EditContext)', path: 'monaco', ownCaret: true },
  { name: 'Monaco (textarea)', path: 'monaco?textarea', ownCaret: true },
  { name: 'Ace', path: 'ace', ownCaret: true },
  { name: 'Trix', path: 'trix' },
  { name: 'React controlled textarea', path: 'react' },
  { name: 'React, renders every 50 ms', path: 'react?busy' },
  { name: 'Vue textarea', path: 'vue' },
  { name: 'Svelte bound textarea', path: 'svelte' },
  { name: 'Angular reactive form', path: 'angular' },
  { name: 'open shadow DOM, two levels', path: 'shadow?open' },
  { name: 'closed shadow DOM, two levels', path: 'shadow?closed' },
  { name: 'contenteditable in closed shadow DOM', path: 'shadow?rich' },
  { name: 'same-origin iframe', path: 'frame?same' },
  { name: 'srcdoc iframe', path: 'frame?srcdoc' },
  { name: 'about:blank iframe', path: 'frame?blank' },
  { name: 'button in iframe, box outside', path: 'frame?button' },
  { name: 'designMode iframe', path: 'frame?designmode' },
  { name: '10,000 nodes, composer replaced every 50 ms', path: 'hostile?rebuild', undo: false },
];

/** The frame in which a page script put `name` on window. */
export async function frameWith(page, name) {
  return until(async () => {
    for (const frame of page.frames()) if (await frame.evaluate((n) => n in window, name).catch(() => false)) return frame;
    return null;
  }, `window.${name}`, 15_000);
}

/** The middle of the button or the box, in page coordinates. */
export async function point(page, part) {
  return until(async () => {
    for (const frame of page.frames()) {
      // In one step, because some pages replace their elements all the time.
      const at = await frame.evaluate((p) => {
        const el = window.parts?.[p];
        if (!el?.isConnected) return null;
        const { x, y, width, height } = window.measure(el);
        const outer = el.ownerDocument === document ? null : el.ownerDocument.defaultView.frameElement;
        const offset = outer ? [window.measure(outer).x + outer.clientLeft, window.measure(outer).y + outer.clientTop] : [0, 0];
        return [x + width / 2 + offset[0], y + height / 2 + offset[1]];
      }, part).catch(() => null);
      if (!at) continue;
      const own = frame.parentFrame() ? await (await frame.frameElement()).boundingBox() : null;
      return [at[0] + (own?.x ?? 0), at[1] + (own?.y ?? 0)];
    }
    return null;
  }, `the ${part}`);
}

export async function open(browser, url) {
  browser.clearLog();
  const page = await browser.context.newPage();
  await page.goto(url);
  await frameWith(page, 'model');
  return page;
}
export const text = async (page) => (await frameWith(page, 'model')).evaluate('model.text()').then((t) => t?.replace(/\n$/, '').replaceAll('\u00a0', ' '));
export async function site(page) {
  for (const frame of page.frames()) {
    const seen = await frame.evaluate('window.parts?.mic && window.site').catch(() => null);
    if (seen) return seen;
  }
  throw new Error('No button on the page');
}

/** Moves to the button and waits until the content script knows whether Verenu is there. */
export async function approach(browser, page) {
  await page.mouse.move(...await point(page, 'mic'), { steps: 3 });
  await until(() => browser.ops().includes('ready'), 'a ready check', 3000).catch(() => {});
  await sleep(60);
}
export async function press(page) {
  await page.mouse.move(...await point(page, 'mic'));
  await page.mouse.down();
  await page.mouse.up();
}
/** What our message next to the button says, or null. */
export async function pill(browser, page) {
  const frames = await browser.inContentScript(page, () => {
    for (const el of document.querySelectorAll('div')) {
      const status = chrome.dom.openOrClosedShadowRoot(el)?.querySelector('[role=status][popover]');
      if (status) return status.textContent;
    }
    return null;
  });
  return frames.find((f) => f.value)?.value ?? null;
}
/** '' if the page dictates nothing. */
export const phase = async (browser, page) => (await browser.inContentScript(page, () => globalThis.verenu?.phase?.())).find((f) => f.value)?.value ?? '';
/** Waits for the page, not for Verenu: until the page knows, a second click is ignored as a double click. Only Verenu's own pill shows it. */
export async function recording(browser, page) {
  await until(async () => await phase(browser, page) === 'recording', 'the recording to start');
  const says = await pill(browser, page);
  if (says) throw new Error(`a bar of ours says "${says}"`);
}

/** Click, speak, click. */
export async function dictate(browser, page) {
  await approach(browser, page);
  await press(page);
  await recording(browser, page);
  await press(page);
  await until(() => browser.ops().includes('stop'), 'the stop');
}

async function prepare(browser, base, { path, start = START, at = 5 }) {
  const page = await open(browser, `${base}/${path}`);
  await (await frameWith(page, 'model')).evaluate((t) => window.model.set(t), start);
  await sleep(550); // Editors merge edits made within half a second into one undo step.
  await page.mouse.click(...await point(page, 'box'));
  // Slowly: some editors read the caret from the page only a moment later.
  await sleep(300);
  await page.keyboard.press('Control+Home');
  await sleep(300);
  for (let i = 0; i < at; i++) {
    await sleep(30);
    await page.keyboard.press('ArrowRight');
  }
  await sleep(50);
  return page;
}

/** All checks for one pattern. A check is true, false, or a string that says what happened instead. */
export async function check(browser, base, pattern) {
  const { start = START, text: spoken = 'beta gamma', want = 'Alpha beta gamma omega', lines = true } = pattern;
  const at = pattern.start ? start.length : 5;
  const same = async (page, expected) => {
    let got;
    await until(async () => (got = await text(page)) === expected, 'the text', 2500).catch(() => {});
    return got === expected || JSON.stringify(got);
  };
  const checks = {};
  const attempt = async (name, run) => {
    try {
      checks[name] = await run();
    } catch (error) {
      checks[name] = error.message.split('\n')[0];
    }
  };

  browser.control({ text: spoken });
  let page = await prepare(browser, base, { ...pattern, at });
  await attempt('button found', async () => {
    await dictate(browser, page);
    return true;
  });
  await attempt('text once in model', () => same(page, want));
  await attempt('site saw nothing', async () => (await site(page)).events.length === 0 || (await site(page)).events.join());
  await attempt('caret after text', async () => {
    await sleep(100);
    await page.keyboard.type('9');
    const [head, tail] = pattern.start ? [want, ''] : ['Alpha beta gamma', ' omega'];
    return same(page, `${head}9${tail}`);
  });
  // A page that replaces its box throws the undo history away.
  if (pattern.undo !== false) await attempt('undo', async () => {
    for (let i = 0; i < 4 && await text(page) !== start; i++) {
      await page.keyboard.press('Control+z');
      await sleep(80);
    }
    return await text(page) === start || JSON.stringify(await text(page));
  });
  await page.close();

  await attempt('box never focused', async () => {
    browser.control({ text: spoken });
    page = await open(browser, `${base}/${pattern.path}`);
    await dictate(browser, page);
    const empty = await same(page, spoken);
    await page.close();
    if (empty !== true || pattern.start) return empty;
    page = await open(browser, `${base}/${pattern.path}`);
    await (await frameWith(page, 'model')).evaluate(() => window.model.set('Alpha'));
    await sleep(100);
    await dictate(browser, page);
    return same(page, pattern.ownCaret ? `${spoken} Alpha` : `Alpha ${spoken}`);
  });
  await page.close();

  if (lines) {
    await attempt('lines, emoji, RTL', async () => {
      browser.control({ text: 'One 👋🏽 é\nשלום two' });
      page = await prepare(browser, base, { ...pattern, at });
      await dictate(browser, page);
      const result = await same(page, 'Alpha One 👋🏽 é\nשלום two omega');
      return (await site(page)).submits ? 'the page sent the message' : result;
    });
    await page.close();
    await attempt('4,000 characters', async () => {
      const long = 'A sentence of about forty characters. '.repeat(105).trim();
      browser.control({ text: long });
      page = await prepare(browser, base, { ...pattern, at });
      await dictate(browser, page);
      const result = await same(page, `Alpha ${long} omega`);
      return result === true || `${result.length} characters: ${result.slice(0, 60)}`;
    });
    await page.close();
  }

  await attempt('site button works without Verenu', async () => {
    browser.control({ running: false });
    page = await prepare(browser, base, { ...pattern, at });
    await approach(browser, page);
    await press(page);
    await sleep(150);
    const { dictations, events } = await site(page);
    if (browser.ops().includes('start')) return 'the extension tried to start';
    return (dictations === 1 && events.join() === 'pointerdown,mousedown,pointerup,mouseup,click') || `${dictations}: ${events.join()}`;
  });
  await page.close();
  return checks;
}
