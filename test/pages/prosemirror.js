import { EditorState } from 'prosemirror-state';
import { EditorView } from 'prosemirror-view';
import { schema } from 'prosemirror-schema-basic';
import { history, redo, undo } from 'prosemirror-history';
import { keymap } from 'prosemirror-keymap';
import { baseKeymap } from 'prosemirror-commands';
import 'prosemirror-view/style/prosemirror.css';
import { composer, model, site } from './shell.js';
// Enter sends, as in most chat apps.
const send = () => { site.submits++; return true; };
const plugins = [history(), keymap({ Enter: send, 'Mod-z': undo, 'Mod-y': redo }), keymap(baseKeymap)];
const doc = (t) => schema.node('doc', null, [schema.node('paragraph', null, t ? [schema.text(t)] : [])]);
const view = new EditorView(composer(), { state: EditorState.create({ doc: doc(''), plugins }) });
model(() => view.state.doc.textBetween(0, view.state.doc.content.size, '\n'), (t) => view.updateState(EditorState.create({ doc: doc(t), plugins })));
