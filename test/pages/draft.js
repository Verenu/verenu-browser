import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ContentState, Editor, EditorState } from 'draft-js';
import 'draft-js/dist/Draft.css';
import { composer, model } from './shell.js';
let state;
let setState;
const App = () => {
  [state, setState] = useState(() => EditorState.createEmpty());
  return h(Editor, { editorState: state, onChange: setState, handleKeyCommand: (c) => (c === 'undo' ? (setState(EditorState.undo(state)), 'handled') : 'not-handled') });
};
createRoot(composer()).render(h(App));
model(() => state.getCurrentContent().getPlainText('\n'), (t) => setState(EditorState.createWithContent(ContentState.createFromText(t))));
