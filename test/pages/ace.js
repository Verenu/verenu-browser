import ace from 'ace-builds/src-noconflict/ace.js';
import { composer, model } from './shell.js';
const target = composer();
target.style.height = '160px';
const editor = ace.edit(target, { useWorker: false, wrap: true });
model(() => editor.getValue(), (t) => { editor.setValue(t, -1); editor.session.getUndoManager().reset(); });
