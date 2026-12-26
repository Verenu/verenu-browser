// Plain boxes: /field?textarea, /field?email, /field?contenteditable, ...
import { composer, model, parts } from './shell.js';
const kind = location.search.slice(1);
const host = composer();
if (kind.includes('contenteditable') || kind === 'plaintext-only') {
  const el = document.createElement('div');
  el.contentEditable = kind === 'plaintext-only' ? kind : 'true';
  host.append(el);
  parts({ box: el });
  model(() => el.innerText, (t) => { el.textContent = t; });
} else {
  const el = document.createElement(kind === 'textarea' || kind === 'maxlength' ? 'textarea' : 'input');
  if (el.localName === 'input') el.type = kind;
  if (kind === 'maxlength') el.maxLength = 20;
  host.append(el);
  parts({ box: el });
  model(() => el.value, (t) => { el.value = t; });
}
