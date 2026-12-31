// One case of the benchmark: ?<index>. Keeps count of what the site itself sees.
import { CASES } from '../bench/cases.js';
document.body.insertAdjacentHTML('beforeend', `<style>
  body { font: 16px sans-serif; margin: 24px } textarea, .rich, input:not([type=checkbox]) { box-sizing: border-box; font: inherit; border: 1px solid #ccc; padding: 6px } textarea, .rich { width: 100%; min-height: 48px }
  .composer { border: 1px solid #ddd; border-radius: 16px; padding: 10px; width: 640px; margin-bottom: 16px; background: #fff } .bar, .toolbar, .search { display: flex; gap: 4px; align-items: center } .gap { flex: 1 }
  button { min-width: 36px; height: 36px; border: 0; background: none } .log { min-height: 120px } .panel { position: fixed; right: 0; top: 0; bottom: 0; width: 400px; background: #fafafa; display: flex; flex-direction: column; justify-content: end } .panel .composer { width: auto }
  .mask { display: block; width: 20px; height: 20px; background: #444 } .backdrop { position: fixed; inset: 0; background: #0006 } .modal { position: fixed; left: 200px; top: 200px }
  body > .composer { box-sizing: border-box }
</style>`);
const { mount } = CASES[Number(location.search.slice(1))];
const given = mount() ?? {};
const el = (id) => given[id]?.isConnected ? given[id] : document.getElementById(id);
const read = (box) => (box ? box.value ?? box.innerText : '').replace(/\u00a0/g, ' ').trim();
const seen = { clicks: 0, sent: null };
const inPath = (e, id) => e.composedPath().includes(el(id)) || (el(id) && e.target === el(id));
const listen = (target) => target.addEventListener('click', (e) => {
  if (inPath(e, 'mic')) seen.clicks++;
  if (inPath(e, 'send')) seen.sent = read(el('want'));
});
listen(document);
for (const one of new Set([given.mic, given.send])) {
  const root = one?.getRootNode();
  // A closed root hides its inside from the document, not from itself.
  if (one && root !== document) {
    document.removeEventListener('click', () => {});
    root.addEventListener('click', (e) => {
      if (e.composedPath().includes(given.mic)) seen.inner = (seen.inner ?? 0) + 1;
      if (e.composedPath().includes(given.send)) seen.sent = read(given.want);
    });
  }
}
const at = (id) => {
  const one = el(id);
  if (!one) return null;
  const { x, y, width, height } = one.getBoundingClientRect();
  const outer = one.ownerDocument === document ? { x: 0, y: 0 } : given.frame.getBoundingClientRect();
  return width && height ? [outer.x + x + width / 2, outer.y + y + height / 2] : null;
};
Object.assign(window, { bench: { at, seen: () => ({ clicks: Math.max(seen.clicks, seen.inner ?? 0), sent: seen.sent }), want: () => read(el('want')), other: () => read(el('other')) } });
