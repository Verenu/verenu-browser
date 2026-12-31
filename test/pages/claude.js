// Copies of Claude's two message boxes: ?duet and ?chat. Names and order are from the real pages. The rest is
// built to behave like them: the microphone records from the press on, and gives way to "Send" once there is text.
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { listen, MIC, model, parts } from './shell.js';
const kind = location.search.slice(1);
const BARS = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"><path d="M4 10v4M8 6v12M12 3v18M16 7v10M20 10v4"/></svg>';
const button = (name, id, inner = '+') => `<button type="button" id="${id}" aria-label="${name}">${inner}</button>`;
const duet = kind.startsWith('duet');
const trailing = duet
  ? button('Press and hold to record', 'mic', MIC) + button('Talk with Claude', 'call', BARS)
  : button('Dictate', 'mic', MIC) + `<button type="button" id="device" aria-label="Microphone" aria-haspopup="menu">v</button>` + button('Use voice mode', 'call', BARS);
document.body.innerHTML = `<style>
    body { font: 16px sans-serif; background: #faf9f5; margin: 160px 40px }
    #composer { display: flex; flex-wrap: wrap; align-items: end; gap: 4px; width: 640px; padding: 10px; border: 1px solid #ddd; border-radius: 20px; background: #fff }
    #composer button { width: 32px; height: 32px; border: 0; border-radius: 8px; background: none; padding: 6px } #composer #call { background: #f0eee6 }
    #box { flex: 1; min-height: 22px; margin: 5px; border: 0; outline: 0; resize: none; font: inherit } #editor { flex: 1 0 100% } .gap { flex: 1 }
    [inert] { visibility: hidden }
  </style>
  <fieldset id="composer" class="${duet ? 'duet' : 'chat'}">
    ${duet ? button('Add context', 'add') : ''}
    ${duet ? '<textarea id="box" rows="1" aria-label="Message Claude Duet" placeholder="Message Claude Duet"></textarea>'
    : `<div id="editor"></div>${button('Add files, connectors, and more', 'add')}<span class="gap"></span>`}
    <span id="idle" style="display:flex">${trailing}</span>
  </fieldset>`;
if (!duet) {
  new Editor({ element: document.getElementById('editor'), extensions: [StarterKit], editorProps: { attributes: { id: 'box', role: 'textbox', 'aria-label': 'Write your prompt to Claude' } } });
}
const [box, mic, call] = ['box', 'mic', 'call'].map((id) => document.getElementById(id));
/** What the site itself does. Its microphone starts on the press, so a click caught later is caught too late. */
window.own = { recordings: 0, calls: 0 };
/** The title shows it too, for a look in a real browser. */
const count = (what) => {
  window.own[what]++;
  document.title = `mic ${window.own.recordings}, call ${window.own.calls}`;
};
for (const type of ['pointerdown', 'mousedown', 'touchstart']) mic.addEventListener(type, () => count('recordings'));
call.addEventListener('click', () => count('calls'));
box.addEventListener('input', () => document.getElementById('idle').toggleAttribute('inert', Boolean((box.value ?? box.innerText).trim())));
parts({ box, mic: listen(mic), call, device: document.getElementById('device') });
model(() => (box.value ?? box.innerText).trim(), () => {});
