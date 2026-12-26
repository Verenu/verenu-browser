// Runs everything in one browser, one page at a time.
//   node test/run.mjs            all checks
//   node test/run.mjs --write    all checks, and writes docs/RESULTS.md and docs/results.json
//   node test/run.mjs <regex>    only what matches
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, RESULTS, serve } from './harness.mjs';
import { check, open, PATTERNS, press, site } from './patterns.mjs';
import { SCENARIOS } from './scenarios.mjs';

const write = process.argv[2] === '--write';
const only = !write && process.argv[2] && new RegExp(process.argv[2], 'i');
const wanted = (/** @type {string} */ name) => !only || only.test(name);
const server = await serve();
const browser = await launch({ sites: { [server.url]: 'on' } });
const shots = join(RESULTS, 'screenshots');
mkdirSync(shots, { recursive: true });

const report = (ok, name, detail = '') => console.log(`${ok ? 'pass' : 'FAIL'}  ${name}${detail && `  ${detail}`}`);

const patterns = [];
for (const pattern of PATTERNS.filter((p) => wanted(p.name))) {
  await browser.reset();
  const checks = await check(browser, server.url, pattern);
  patterns.push({ name: pattern.name, checks });
  const bad = Object.entries(checks).filter(([, value]) => value !== true);
  report(!bad.length, pattern.name, bad.map(([name, value]) => `${name}: ${value}`).join(' | ').slice(0, 400));
}

const buttons = [];
if (wanted('buttons')) {
  const list = await open(browser, `${server.url}/buttons?i=0`);
  const rows = await list.evaluate('rows');
  await list.close();
  for (const [i, [html, expected, box = true]] of rows.entries()) {
    await browser.reset();
    const page = await open(browser, `${server.url}/buttons?i=${i}`);
    const found = (await browser.inContentScript(page, () => {
      const { detect, boxes } = globalThis.verenu;
      const button = detect.buttonFrom(document.querySelector('button, [role=button], a, span'));
      return Boolean(button && boxes.boxFor(button));
    }))[0].value;
    await press(page);
    const reached = (await site(page)).events.length > 0;
    await page.close();
    // The event result only says something for buttons we leave alone: those must work.
    const ok = found === expected && (expected || html.includes('disabled') || reached);
    const name = `${html.replace(/<svg.*?<\/svg>/g, '<svg/>')}${box ? '' : ' (no text box)'}`;
    buttons.push({ name, expected, ok });
    report(ok, `buttons: ${name}`);
  }
}

const scenarios = [];
for (const { group, name, run, last } of SCENARIOS.filter((s) => wanted(`${s.group}: ${s.name}`)).sort((a, b) => Number(a.last) - Number(b.last))) {
  await browser.reset();
  browser.clearLog();
  const t = { browser, base: server.url, other: server.other, page: null, shot: (page, file) => page.screenshot({ path: join(shots, `${file}.png`) }) };
  let error = '';
  try {
    await run(t);
  } catch (e) {
    error = e.message.split('\n')[0];
  }
  scenarios.push({ group, name, ok: !error, error });
  report(!error, `${group}: ${name}`, error);
  if (last) break;
  for (const page of browser.context.pages().slice(1)) await page.close().catch(() => {});
}
await browser.close();
server.close();

const results = [...patterns.flatMap((p) => Object.values(p.checks).map((v) => v === true)), ...buttons.map((b) => b.ok), ...scenarios.map((s) => s.ok)];
const failed = results.filter((ok) => !ok).length;
console.log(`${results.length - failed} of ${results.length} checks passed`);
process.exitCode = failed ? 1 : 0;

if (write) {
  const columns = [...new Set(patterns.flatMap((p) => Object.keys(p.checks)))];
  const cell = (value) => (value === undefined ? 'n/a' : value === true ? 'pass' : `**FAIL** ${String(value).replaceAll('|', '\\|').slice(0, 120)}`);
  const groups = Object.groupBy(scenarios, (s) => s.group);
  const docs = join(import.meta.dirname, '../docs');
  mkdirSync(docs, { recursive: true });
  writeFileSync(join(docs, 'results.json'), `${JSON.stringify({ passed: results.length - failed, failed, patterns, buttons, scenarios }, null, 1)}\n`);
  writeFileSync(join(docs, 'RESULTS.md'), `# Test results

Written by \`npm run results\`. ${results.length - failed} of ${results.length} checks passed, in Chromium with a fake Verenu host.

## Text boxes

Each row is a page with the real library. "Text once in model" reads the editor's own state, not the page. "Caret" types a
character afterwards and looks where it goes. "Undo" presses Ctrl+Z until the old text is back, at most four times. "Site button"
turns Verenu off and checks that the site gets every event of the click. "Box never focused" opens the page and uses only the
microphone button, once with an empty box and once with text in it. "n/a" means that the box has one line, or that the page
replaces the box and with it the undo history.

| Box | ${columns.join(' | ')} |
|---|${columns.map(() => '---').join('|')}|
${patterns.map((p) => `| ${p.name} | ${columns.map((c) => cell(p.checks[c])).join(' | ')} |`).join('\n')}

## Buttons

| Button | Ours | Result |
|---|---|---|
${buttons.map((b) => `| \`${b.name}\` | ${b.expected ? 'yes' : 'no'} | ${cell(b.ok || 'detected wrongly')} |`).join('\n')}

${Object.entries(groups).map(([group, list]) => `## ${group}\n\n| Case | Result |\n|---|---|\n${list.map((s) => `| ${s.name} | ${cell(s.ok || s.error)} |`).join('\n')}`).join('\n\n')}

${readFileSync(join(import.meta.dirname, 'public-sites.md'), 'utf8')}`);
}
