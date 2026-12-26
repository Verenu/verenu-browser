import * as monaco from 'monaco-editor/editor/editor.main.js';
import { composer, model } from './shell.js';
self.MonacoEnvironment = { getWorker: () => new Worker(URL.createObjectURL(new Blob(['']))) };
const target = composer();
target.style.height = '160px';
const editor = monaco.editor.create(target, { value: '', language: 'plaintext', wordWrap: 'on', editContext: !location.search.includes('textarea') });
model(() => editor.getValue(), (t) => editor.setValue(t));
// In a real window Chrome asks the user first, and Monaco waits. Headless Chromium refuses at once.
navigator.clipboard.read = () => {
  window.site.events.push('clipboard.read');
  return new Promise(() => {});
};
