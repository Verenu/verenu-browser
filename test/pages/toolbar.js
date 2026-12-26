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
  // Only a microphone, and the box is far away.
  far: `<input id="other"><textarea id="want"></textarea><div style="margin-top:300px">${'<div>'.repeat(7)}${mic.replace('aria-label="Dictate"', '')}${'</div>'.repeat(7)}</div>`,
  // The only box is in a closed drawer beside the window, a folded panel, or a panel that is faded out.
  drawer: `${mic}<div style="position:fixed;right:0;top:0;width:300px;transform:translateX(100%)"><input id="other"><textarea id="want"></textarea></div>`,
  clipped: `${mic}<div style="position:relative;width:300px;height:200px;overflow:hidden"><div style="position:absolute;left:310px"><input id="other"><textarea id="want"></textarea></div></div>`,
  folded: `${mic}<div style="height:0;overflow:hidden"><input id="other"><textarea id="want"></textarea></div>`,
  faded: `${mic}<div style="opacity:0"><input id="other"><textarea id="want"></textarea></div>`,
  // A dialog over a link of the page below.
  dialog: `<a href="#below" style="position:absolute;left:0;top:0;width:300px;height:200px">Below</a><div style="position:absolute;left:0;top:0;width:300px;height:200px;background:#fff"><input id="other"><textarea id="want" autofocus></textarea>${mic}</div>`,
}[location.search.slice(1)];
document.body.innerHTML = el;
const want = document.getElementById('want');
const other = document.getElementById('other');
(location.search === '?container' ? other : document.querySelector('[autofocus]'))?.focus();
parts({ mic: listen(document.getElementById('mic')), box: want });
model(() => `${want.value ?? want.innerText}|${other.value}`, () => {});
