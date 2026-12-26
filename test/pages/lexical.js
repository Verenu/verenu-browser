import { $createParagraphNode, $createTextNode, $getRoot, createEditor } from 'lexical';
import { registerRichText } from '@lexical/rich-text';
import { createEmptyHistoryState, registerHistory } from '@lexical/history';
import { composer, model } from './shell.js';
const el = document.createElement('div');
el.contentEditable = 'true';
composer().append(el);
const editor = createEditor({ onError: (e) => { throw e; } });
editor.setRootElement(el);
registerRichText(editor);
registerHistory(editor, createEmptyHistoryState(), 300);
model(
  () => editor.getEditorState().read(() => $getRoot().getChildren().map((n) => n.getTextContent()).join('\n')),
  (t) => editor.update(() => $getRoot().clear().append($createParagraphNode().append($createTextNode(t))), { discrete: true }),
);
