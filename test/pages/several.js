// Claude Duet with the side chat of a task open: two message boxes. Names and order are from the real page. ?name picks
// how it is built: `duet` with a box and a bar for each, `flat` with everything in one container, `clear` with a
// see-through panel color over a link of the page below, `late` with a panel that opens after the page.
import { MIC, model } from './shell.js';
const kind = location.search.slice(1);
const button = (name, id, inner = '+') => `<button type="button" id="${id}" aria-label="${name}">${inner}</button>`;
const parts = (id, name, last) => `<textarea id="${id}-box" rows="1" aria-label="${name}" placeholder="${name}"></textarea>
  <div class="bar">${button('Add context', `${id}-add`)}${button('Press and hold to record', `${id}-mic`, MIC)}${last}</div>`;
const main = parts('main', 'Message Claude Duet', button('Talk with Claude', 'call'));
const side = parts('side', 'Reply to task', '<button type="button" id="side-send" aria-label="Send" disabled>^</button>');
const color = kind === 'clear' ? 'oklch(0.98 0.01 90 / 0.95)' : 'oklch(0.98 0.01 90)';
const panel = `<aside id="panel"><div class="composer">${side}</div></aside>`;
document.body.innerHTML = `<style>
    body { font: 16px sans-serif; margin: 0; background: #faf9f5 } textarea { border: 0; outline: 0; resize: none; font: inherit; min-height: 24px; width: 100%; background: none }
    .composer { border: 1px solid #ddd; border-radius: 16px; padding: 10px; background: ${kind === 'clear' ? 'none' : '#fff'} } .bar { display: flex; gap: 4px } button { width: 32px; height: 32px; border: 0; background: none }
    #main { position: fixed; left: 40px; bottom: 30px; width: 560px } #panel { position: fixed; right: 0; top: 0; bottom: 0; width: 400px; padding: 20px; background: ${color}; display: flex; align-items: end }
    #panel .composer { flex: 1 } #below { position: fixed; right: 0; bottom: 0; width: 420px; height: 200px } #flat { margin-top: 300px }
  </style><a id="below" href="#below">A link of the page below</a>
  ${kind === 'flat' ? `<div id="flat">${[main, side].map((html) => html.replace(/<\/?div.*?>/g, '')).join('')}</div>` : `<div id="main" class="composer">${main}</div>${kind === 'late' ? '' : panel}`}`;
window.own = 0;
const boxes = () => ['main-box', 'side-box'].map((id) => document.getElementById(id)).filter(Boolean);
window.texts = () => boxes().map((box) => box.value);
const start = () => {
  for (const id of ['main-mic', 'side-mic']) document.getElementById(id)?.addEventListener('pointerdown', () => window.own++);
  const [mainBox, sideBox] = boxes();
  mainBox.addEventListener('input', () => {
    document.getElementById('main-mic').hidden = Boolean(mainBox.value);
    document.getElementById('call').ariaLabel = mainBox.value ? 'Send' : 'Talk with Claude';
  });
  sideBox?.addEventListener('input', () => { document.getElementById('side-send').disabled = !sideBox.value; });
};
start();
window.openPanel = () => {
  document.body.insertAdjacentHTML('beforeend', panel);
  start();
};
model(() => window.texts().join('|'), () => {});
