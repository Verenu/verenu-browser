import { basicSetup, EditorView } from 'codemirror';
import { composer, model } from './shell.js';
const view = new EditorView({ parent: composer(), extensions: [basicSetup, EditorView.lineWrapping] });
model(() => view.state.doc.toString(), (t) => view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: t } }));
