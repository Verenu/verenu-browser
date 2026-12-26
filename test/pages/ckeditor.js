import { ClassicEditor, Essentials, Paragraph, Bold } from 'ckeditor5';
import 'ckeditor5/ckeditor5.css';
import { composer, model, parts } from './shell.js';
const editor = await ClassicEditor.create(composer(), { licenseKey: 'GPL', plugins: [Essentials, Paragraph, Bold], toolbar: ['bold', 'undo'] });
parts({ box: editor.ui.view.editable.element });
const text = (html) => new DOMParser().parseFromString(html.replaceAll('</p><p>', '\n').replaceAll('<br>', '\n'), 'text/html').body.textContent;
model(() => text(editor.getData()), (t) => editor.setData(`<p>${t}</p>`));
