import 'trix';
import 'trix/dist/trix.css';
import { composer, model } from './shell.js';
const el = document.createElement('trix-editor');
composer().append(el);
await new Promise((done) => el.addEventListener('trix-initialize', done, { once: true }));
model(() => el.editor.getDocument().toString().replace(/\n$/, ''), (t) => el.editor.loadHTML(`<div>${t}</div>`));
