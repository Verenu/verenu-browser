// Scores the extension on the site-like pages in cases.js.
//   node test/bench/run.mjs                 the cases we tune on
//   node test/bench/run.mjs --holdout       only the score of the others. Never tune on them.
//   node test/bench/run.mjs --only <regex>  what matches, of the cases we tune on
// A fifth of the cases is held out, picked by a hash of the name.
//
// A dictation button gives 2 points if Verenu takes it, 2 if the text lands in its box and nowhere else, and 1 if the
// box and the site's send button still work after. Any other button gives 5 if the site gets the click, and costs 10 if
// Verenu takes it.
import { createHash } from 'node:crypto';
import { launch, serve, sleep, until } from '../harness.mjs';
import { CASES } from './cases.js';

const isHeldOut = ({ name }) => createHash('sha1').update(name).digest()[0] % 5 === 0;
const holdout = process.argv.includes('--holdout');
const only = process.argv.includes('--only') ? new RegExp(process.argv[process.argv.indexOf('--only') + 1], 'i') : /./;
const wanted = CASES.map((one, index) => ({ ...one, index })).filter((one) => isHeldOut(one) === holdout && only.test(one.name));
const SAID = 'Hello from Verenu.';

const server = await serve();
/** @returns {Promise<Record<string, any>>} */
async function play(browser, one) {
  await browser.reset();
  browser.clearLog();
  const page = await browser.context.newPage();
  try {
    await page.goto(`${server.url}/bench?${one.index}`);
    await page.waitForFunction('window.bench');
    await sleep(one.wait ?? 0);
    const read = (what) => page.evaluate(`bench.${what}()`);
    const move = async (id) => {
      const at = await until(() => page.evaluate(`bench.at('${id}')`), id, 1500);
      await page.mouse.move(at[0], at[1], { steps: 4 });
      return at;
    };
    if (one.first) await page.locator(one.first).first().click();
    const before = { want: await read('want'), other: await read('other') };
    await move('mic');
    // Long enough for the page to redraw, and for the extension to have asked Verenu.
    await sleep(650);
    await move('mic');
    await page.mouse.down();
    if (one.hold) await sleep(700);
    const caught = await until(() => browser.ops().includes('start'), 'start', one.hold ? 100 : 1).catch(() => false);
    if (one.hold) await sleep(200);
    await page.mouse.up();
    const taken = Boolean(caught || await until(() => browser.ops().includes('start'), 'start', 500).catch(() => false));
    if (!one.take) return taken ? { points: -10, wrong: true } : (await read('seen')).clicks ? { points: 5 } : { points: 0, note: 'the site did not get the click' };
    if (!taken) return { points: 0, note: 'missed' };
    if ((await read('seen')).clicks) return { points: 0, note: 'the site started too' };
    if (!one.hold) {
      await sleep(350);
      await move('mic');
      await page.mouse.down();
      await page.mouse.up();
    }
    const landed = await until(async () => (await read('want')).includes(SAID), 'the text', 2500).catch(() => false);
    const right = landed && await read('other') === before.other && (await read('want')).split(SAID).length === 2 && (await read('want')).startsWith(before.want);
    if (!right) return { points: 2, caught: true, note: `the text did not land in its box: "${await read('want')}", other "${await read('other')}"` };
    await page.keyboard.type('!');
    const at = await page.evaluate("bench.at('send')");
    if (at) await page.mouse.click(at[0], at[1]);
    await sleep(60);
    const { sent } = await read('seen');
    const works = sent?.includes('!') && sent.includes(SAID.slice(0, -1));
    return { points: works ? 5 : 4, caught: true, right: true, works, note: works ? '' : `sent "${sent}"` };
  } catch (error) {
    return { points: 0, note: error.message.split('\n')[0] };
  } finally {
    await page.close();
  }
}

const results = [];
const queue = [...wanted];
await Promise.all([1, 2].map(async () => {
  const browser = await launch({ sites: { [server.url]: 'on' } });
  for (let one = queue.shift(); one; one = queue.shift()) results.push({ name: one.name, take: one.take, ...await play(browser, one) });
  await browser.close();
}));
server.close();

const count = (/** @type {(r: any) => any} */ test) => results.filter(test).length;
const mine = count((r) => r.take);
const theirs = results.length - mine;
if (!holdout) for (const { name, points, note, wrong } of results.filter((r) => r.points < 5).sort((a, b) => a.name.localeCompare(b.name))) console.log(`${String(points).padStart(3)}  ${name}  ${wrong ? 'WRONGLY TAKEN' : note}`);
console.log(`${holdout ? 'holdout' : 'tuned on'}: ${results.reduce((sum, r) => sum + r.points, 0)} of ${results.length * 5} points
  caught ${count((r) => r.caught)} of ${mine}, right box ${count((r) => r.right)}, still works ${count((r) => r.works)}
  left alone ${count((r) => !r.take && r.points === 5)} of ${theirs}, wrongly taken ${count((r) => r.wrong)}`);
