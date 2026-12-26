import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createEditor, Editor, Node, Transforms } from 'slate';
import { Editable, Slate, withReact } from 'slate-react';
import { HistoryEditor, withHistory } from 'slate-history';
import { composer, model } from './shell.js';
const editor = withHistory(withReact(createEditor()));
const App = () => {
  const [initial] = useState([{ type: 'paragraph', children: [{ text: '' }] }]);
  return h(Slate, { editor, initialValue: initial }, h(Editable, {}));
};
createRoot(composer()).render(h(App));
model(
  () => editor.children.map((n) => Node.string(n)).join('\n'),
  (t) => HistoryEditor.withoutSaving(editor, () => Transforms.insertText(editor, t, { at: Editor.start(editor, []) })),
);
