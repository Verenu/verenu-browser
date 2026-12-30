// Text boxes without a dictation button, for our own microphone. ?name picks the layout.
import { listen, MIC, model, parts } from './shell.js';
const kind = location.search.slice(1);
const box = '<textarea id="box" aria-label="Message" style="width:400px;height:80px"></textarea>';
const layouts = {
  plain: box,
  dark: `<style>body{background:#111;color:#eee}textarea{background:#222;color:#eee}</style>${box}`,
  // Something to read or press on every side but one.
  crowded: `<div style="display:grid;grid-template-columns:120px 400px 120px;width:640px">
    <b></b><p id="above" style="margin:0 0 4px;text-align:right">Words that end above the right corner</p><b></b>
    <button>Left</button>${box}<button id="send" style="margin:0">Send</button>
    <b></b><span></span></div>`,
  full: `<div style="width:460px"><p style="margin:0;text-align:right">Text above it</p><div style="display:flex">
    <button style="width:60px">Left</button>${box}<button style="width:90px">Send</button></div><p style="margin:0;text-align:right">Text that is below it</p></div>`,
  scroller: `<div id="scroller" style="height:300px;width:600px;overflow:auto;border:1px solid"><div style="height:200px"></div>${box}<div style="height:900px"></div></div><div style="height:2000px"></div>`,
  editor: '<div id="box" contenteditable style="position:fixed;inset:0;width:auto;margin:0;padding:8px;line-height:24px;overflow-wrap:anywhere"></div>',
  padded: '<input id="box" type="search" aria-label="Search" style="width:300px;height:36px;padding:0 40px 0 8px"><button>Go</button>',
  // The site shows its own button only while the box is empty.
  swap: `<form>${box}<button type="button" id="mic" aria-label="Dictate">${MIC}</button></form>`,
  late: `<form>${box}</form>`,
  search: `<textarea id="box" aria-label="Message" style="width:400px;height:60px;display:block"></textarea>
    <div><input id="other" type="search" aria-label="Search" style="width:300px"><button type="button" id="mic" aria-label="Search by voice">${MIC}</button></div>`,
  frame: '<iframe id="inner" style="width:500px;height:120px"></iframe>',
};
document.body.innerHTML = layouts[kind];
const el = document.getElementById('box');
const mic = document.getElementById('mic');
parts({ box: el ?? document.getElementById('inner'), ...(mic && { mic: listen(mic) }), other: document.getElementById('other') });
window.seen = [];
for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click', 'keydown', 'keypress', 'keyup']) {
  document.addEventListener(type, (e) => window.seen.push(e.key ? `${type} ${e.key}` : type), true);
}
if (kind === 'swap') el.addEventListener('input', () => { mic.hidden = Boolean(el.value); });
if (kind === 'late') window.addMic = () => document.forms[0].insertAdjacentHTML('beforeend', `<button type="button" id="mic" aria-label="Dictate">${MIC}</button>`);
if (kind === 'frame') {
  const inner = document.getElementById('inner').contentDocument;
  inner.body.contentEditable = 'true';
  model(() => inner.body.innerText.trim(), () => {});
} else {
  const other = document.getElementById('other');
  model(() => (other ? `${el.value}|${other.value}` : el.value ?? el.innerText), (t) => { if ('value' in el) el.value = t; else el.innerText = t; });
}
