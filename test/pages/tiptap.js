import { Editor, Extension } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { composer, model, site } from './shell.js';
const Send = Extension.create({ name: 'send', addKeyboardShortcuts: () => ({ Enter: () => { site.submits++; return true; } }) });
const editor = new Editor({ element: composer(), extensions: [StarterKit, Send] });
model(() => editor.getText({ blockSeparator: '\n' }), (t) => editor.chain().setMeta('addToHistory', false).setContent(`<p>${t}</p>`).run());
