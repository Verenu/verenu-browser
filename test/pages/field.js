// Plain boxes: /field?textarea, /field?email, /field?contenteditable, ...
import { composer, model, parts } from './shell.js';
// ?none has no dictation button.
const kind = location.search.slice(1);
const host = composer();
if (kind.includes('contenteditable') || kind === 'plaintext-only') {
  const el = document.createElement('div');
  el.contentEditable = kind === 'plaintext-only' ? kind : 'true';
  host.append(el);
  parts({ box: el });
  model(() => el.innerText, (t) => { el.textContent = t; });
} else {
  const el = document.createElement(['textarea', 'maxlength', 'none'].includes(kind) ? 'textarea' : 'input');
  if (el.localName === 'input') el.type = kind;
  if (kind === 'maxlength') el.maxLength = 20;
  if (kind === 'none') document.getElementById('mic').remove();
  host.append(el);
  parts({ box: el });
  model(() => el.value, (t) => { el.value = t; });
}
