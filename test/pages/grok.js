// grok.com: a normal chat, and a bot's chat that opens without a page load. Names and order are from the real page. How
// the bot's chat is built is not known without signing in, so ?name builds the differences there could be.
import { MIC, model } from './shell.js';
const kind = location.search.slice(1);
const button = (name, id, inner = '+', more = '') => `<button type="button" id="${id}" aria-label="${name}" ${more}>${inner}</button>`;
const composer = (box, first, last) => `<div class="bar" ${kind === 'far' ? 'style="height:320px"' : ''}><div contenteditable="true" role="textbox" id="box" aria-label="${box}"></div>
  <div class="row">${button(first, 'add')}<span style="flex:1"></span>${button('Dictate', 'mic', MIC, kind === 'muted' ? 'class="text-muted-foreground data-[recording]:bg-blue-500 hover:bg-muted"' : '')}${button(last, 'voice', '|||')}</div></div>`;
const style = `<style>
    body { font: 16px sans-serif; margin: 0 } nav { position: fixed; left: 0; top: 0; width: 200px } .bar { position: fixed; left: 240px; bottom: 20px; width: 640px; padding: 12px; box-sizing: border-box; border: 1px solid #ccc; border-radius: 24px; display: flex; flex-direction: column; justify-content: space-between;
      background: ${kind === 'over' ? 'color(srgb 1 1 1 / 0.6); backdrop-filter: blur(12px)' : 'oklch(1 0 0)'} }
    .row { display: flex; gap: 4px } .row button { width: 36px; height: 36px; border-radius: 18px; border: 0 } #box { min-height: 24px; outline: 0 } #chat a { display: block; height: 900px }
  </style>`;
window.own = window.calls = 0;
const show = (html) => {
  document.getElementById('root').innerHTML = html;
  const mic = document.getElementById('mic');
  if (kind === 'press') {
    // It draws itself anew on every press.
    mic.addEventListener('pointerdown', () => { window.own++; mic.replaceWith(mic.cloneNode(true)); });
  } else mic.addEventListener('click', () => window.own++);
  document.getElementById('voice').addEventListener('click', () => window.calls++);
};
document.body.innerHTML = `${style}<nav><button id="bot">CEO of corp</button></nav><main id="root"></main>`;
show(composer('Message Grok', 'Add files, skills, and connectors', 'Voice mode'));
document.getElementById('bot').addEventListener('click', () => {
  history.pushState({}, '', `/bot/1234?${kind}`);
  show(`<div id="chat" style="margin-left:240px"><a href="#x">A long answer with a link</a></div>${composer('Message CEO of corp', 'Attach files', 'Start voice chat')}`);
});
window.texts = () => [document.getElementById('box').innerText.trim()];
model(() => window.texts()[0], () => {});
