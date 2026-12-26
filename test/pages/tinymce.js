import tinymce from 'tinymce';
import 'tinymce/icons/default';
import 'tinymce/themes/silver';
import 'tinymce/models/dom';
import { composer, model, parts } from './shell.js';
const target = composer();
const [editor] = await tinymce.init({ target, license_key: 'gpl', skin: false, content_css: false, height: 200, promotion: false, menubar: false });
parts({ box: editor.iframeElement });
model(() => editor.getContent({ format: 'text' }).replace(/\n+/g, '\n'), (t) => { editor.setContent(`<p>${t}</p>`); editor.undoManager.clear(); editor.undoManager.add(); });
