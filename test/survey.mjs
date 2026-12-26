// Tries the extension on public pages, with the fake host.
//   node test/survey.mjs https://example.com https://...
// For each URL it lists the dictation buttons and text boxes it finds, dictates
// into one, and then checks that the button works for the site without Verenu.
// It never signs in and never submits. The page's microphone access is a stub
// that counts calls, so the site gets no audio.
// Writes test-results/survey/<host>.json and .png.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, RESULTS, sleep, until } from './harness.mjs';

const TEXT = 'Verenu survey text';
const out = join(RESULTS, 'survey');
mkdirSync(out, { recursive: true });

/** Runs in the page before its own scripts. */
function stubMicrophone() {
  window.siteDictations = 0;
  const count = () => {
    window.siteDictations++;
  };
  if (navigator.mediaDevices) {
    navigator.mediaDevices.getUserMedia = async () => {
      count();
      throw new DOMException('Permission denied', 'NotAllowedError');
    };
  }
  window.SpeechRecognition = window.webkitSpeechRecognition = class extends EventTarget {
    start() { count(); }
    stop() {}
    abort() {}
  };
}

/** Runs next to our content script in every frame. */
function inspect() {
  const { detect, boxes } = globalThis.verenu;
  const describe = (el) => {
    const { x, y, width, height } = boxes.rectOf(el);
    const attributes = ['id', 'class', 'type', 'role', 'aria-label', 'title', 'name', 'data-testid', 'aria-pressed', 'placeholder']
      .filter((a) => el.getAttribute(a)).map((a) => `${a}="${el.getAttribute(a).slice(0, 80)}"`);
    return { html: `<${el.localName} ${attributes.join(' ')}>`, rect: [x, y, width, height].map(Math.round) };
  };
  const all = [];
  const walk = (root) => {
    for (const el of root.querySelectorAll('*')) {
      all.push(el);
      const inner = detect.shadowOf(el);
      if (inner) walk(inner);
    }
  };
  walk(document);
  const buttons = [...new Set(all.filter((el) => el.matches('button, [role=button], a, [tabindex], span, div, svg')).map((el) => detect.buttonFrom(el)).filter(Boolean))];
  const related = all.filter((el) => el.matches('button, [role=button], [role=switch], a') && !buttons.includes(el)
    && /\bmic|microphone|voice|dictat|speech|speak/i.test(`${el.getAttribute('aria-label')} ${el.title} ${el.id} ${el.getAttribute('data-testid')} ${el.innerHTML.slice(0, 2000)}`));
  return {
    url: location.href, reachable: boxes.topDocument() === top.document,
    buttons: buttons.map((b) => {
      const box = boxes.boxFor(b);
      return { ...describe(b), visible: detect.isVisible(b), box: box && describe(box) };
    }),
    leftAlone: related.slice(0, 12).map(describe),
    boxes: document === boxes.topDocument() ? [...boxes.collect(document)].map((b) => describe(boxes.frameOf(b))) : [],
  };
}

/** How often the text is in a text box, and whether our pill says something. */
function outcome(text) {
  const { detect, boxes } = globalThis.verenu;
  if (boxes.topDocument() !== document) return null;
  const contents = [...boxes.collect(document)].map((b) => b.value ?? boxes.frameOf(b).innerText).join('\n').replace(/\s+/g, ' ');
  let pill = null;
  for (const el of document.querySelectorAll('div')) pill ??= detect.shadowOf(el)?.querySelector('[role=status][popover]')?.textContent;
  return { count: contents.split(text).length - 1, pill };
}

const browser = await launch({ locale: 'en-US' });
await browser.context.addInitScript(stubMicrophone);

async function load(url) {
  await browser.store({ sites: {} });
  const page = await browser.context.newPage();
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30_000 });
  await sleep(5000);
  const { origin } = new URL(page.url());
  await browser.store({ sites: { [origin]: 'on' } });
  return page;
}
const center = ([x, y, width, height]) => /** @type {const} */ ([x + width / 2, y + height / 2]);
const visibleButton = (frames) => frames.filter((f) => f.reachable).flatMap((f) => f.buttons).find((b) => b.visible && b.box);
/** Looks until the page has stopped moving the button. */
async function settledButton(page) {
  for (let before = '', i = 0; i < 10; i++) {
    const button = visibleButton(await look(page));
    const now = JSON.stringify(button?.rect);
    if (button && now === before) return button;
    before = now;
    await sleep(500);
  }
  return null;
}
const look = async (page) => (await browser.inContentScript(page, inspect)).map((f) => f.value).filter(Boolean);
const siteDictations = async (page) => (await Promise.all(page.frames().map((f) => f.evaluate('window.siteDictations').catch(() => 0)))).reduce((a, b) => a + (b ?? 0), 0);

async function survey(url) {
  const result = { url };
  browser.control({ text: TEXT });
  browser.clearLog();
  const page = await load(url);
  try {
    result.landedOn = page.url();
    const frames = await look(page);
    result.buttons = frames.flatMap((f) => f.buttons);
    result.leftAlone = frames.flatMap((f) => f.leftAlone);
    result.boxes = frames.flatMap((f) => f.boxes);
    const button = visibleButton(frames) && await settledButton(page);
    const box = result.boxes[0];
    if (!button && !box) {
      await page.screenshot({ path: join(out, `${new URL(url).host}.png`) });
      return { ...result, insertion: 'no text box' };
    }
    result.by = button ? 'button' : 'command';
    const toggle = async () => {
      if (!button) return browser.command(page);
      await page.mouse.move(...center(button.rect), { steps: 5 });
      await until(() => browser.ops().includes('ready'), 'ready', 3000).catch(() => {});
      await sleep(100);
      await page.mouse.down();
      await page.mouse.up();
    };
    if (!button) await page.mouse.click(...center(box.rect));
    await toggle();
    result.started = await until(() => browser.ops().includes('status'), 'start', 3000).catch(() => false);
    result.siteAlsoStarted = await siteDictations(page) > 0;
    if (result.started) {
      await page.screenshot({ path: join(out, `${new URL(url).host}-recording.png`) });
      await toggle();
      await sleep(1800);
      result.after = (await browser.inContentScript(page, outcome, TEXT))[0].value;
    }
    result.insertion = result.after?.count === 1 ? 'landed once' : result.after?.count > 1 ? 'landed in more than one place' : 'not found in the box';
    await page.screenshot({ path: join(out, `${new URL(url).host}.png`) });
    if (!button) return result;

    await page.close();
    browser.control({ running: false });
    const second = await load(url);
    const again = await settledButton(second);
    if (!again) result.siteWorksWithoutVerenu = 'showed no button the second time';
    else {
      await second.mouse.click(...center(again.rect));
      await sleep(1500);
      result.siteWorksWithoutVerenu = await siteDictations(second) > 0 ? 'asked for the microphone' : 'did not ask for the microphone (it may show a dialog first, see the screenshot)';
      await second.screenshot({ path: join(out, `${new URL(url).host}-without.png`) });
    }
    await second.close();
    return result;
  } finally {
    await page.close();
  }
}

for (const url of process.argv.slice(2)) {
  const result = await survey(url).catch((error) => ({ url, error: error.message.split('\n')[0] }));
  writeFileSync(join(out, `${new URL(url).host}.json`), `${JSON.stringify(result, null, 1)}\n`);
  console.log(`\n${url}\n  buttons: ${result.buttons?.map((b) => `${b.html}${b.visible ? '' : ' (hidden)'}`).join('\n           ') || 'none'}`);
  console.log(`  boxes: ${result.boxes?.length ?? 0}, left alone: ${result.leftAlone?.length ?? 0}`);
  console.log(`  ${result.error ?? `${result.by ?? ''}: ${result.insertion}${result.siteAlsoStarted ? ', and the site started too' : ''}`}`);
  if (result.siteWorksWithoutVerenu) console.log(`  without Verenu the site ${result.siteWorksWithoutVerenu}`);
  for (const page of browser.context.pages().slice(1)) await page.close().catch(() => {});
}
await browser.close();
