import CodeMirror from 'codemirror5';
import 'codemirror5/lib/codemirror.css';
import { composer, model } from './shell.js';
const editor = CodeMirror(composer(), { lineWrapping: true });
model(() => editor.getValue(), (t) => { editor.setValue(t); editor.clearHistory(); });
