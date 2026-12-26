import Quill from 'quill';
import 'quill/dist/quill.snow.css';
import { composer, model } from './shell.js';
const quill = new Quill(composer(), { theme: 'snow' });
model(() => quill.getText(), (t) => { quill.setText(t); quill.history.clear(); });
