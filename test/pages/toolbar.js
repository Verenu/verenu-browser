// Several boxes, to test which one gets the text. ?name picks the layout.
import { listen, MIC, model, parts } from './shell.js';
const mic = `<button type="button" id="mic" aria-label="Dictate">${MIC}</button>`;
const el = {
  // The user was in the search box, but the button belongs to the message box.
  container: `<input id="other" type="search"><div style="margin-top:100px"><textarea id="want"></textarea>${mic}</div>`,
  // Two boxes in one form: the last focused one.
  form: `<form><input id="other"><textarea id="want" autofocus></textarea>${mic}</form>`,
  // A font size field shares the toolbar with the button, but the text belongs in the editor.
  toolbar: `<div class="bar"><input id="other" value="11" size="3">${mic}</div><div id="want" contenteditable autofocus></div>`,
  // No box in the button's container: the nearest one.
  nearest: `<textarea id="other" style="display:block;margin-bottom:300px"></textarea><div>${mic}</div><textarea id="want"></textarea>`,
}[location.search.slice(1)];
document.body.innerHTML = el;
const want = document.getElementById('want');
const other = document.getElementById('other');
(location.search === '?container' ? other : document.querySelector('[autofocus]'))?.focus();
parts({ mic: listen(document.getElementById('mic')), box: want });
model(() => `${want.value ?? want.innerText}|${other.value}`, () => {});
