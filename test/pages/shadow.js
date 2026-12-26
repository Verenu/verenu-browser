// The whole composer in a shadow root: /shadow?open, /shadow?closed, and /shadow?rich for a rich text box in a closed one.
import { composer, model, parts } from './shell.js';
const kind = location.search.slice(1);
const outer = document.createElement('chat-app');
document.body.append(outer);
const inner = document.createElement('div');
outer.attachShadow({ mode: kind === 'open' ? 'open' : 'closed' }).append(inner);
const root = document.createElement('div');
inner.attachShadow({ mode: kind === 'open' ? 'open' : 'closed' }).append(root);
const el = document.createElement(kind === 'rich' ? 'div' : 'textarea');
if (kind === 'rich') el.contentEditable = 'true';
composer({ root }).append(el);
parts({ box: el });
model(() => (kind === 'rich' ? el.innerText : el.value), (t) => { el[kind === 'rich' ? 'textContent' : 'value'] = t; });
