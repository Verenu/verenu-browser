import { $ } from './request.js';

const port = chrome.runtime.connect({ name: 'confirm' });
port.onDisconnect.addListener(() => window.close());
port.onMessage.addListener(({ origin, top }) => {
  const short = (/** @type {string} */ o) => o.replace('https://', '');
  $('origin').textContent = short(origin);
  $('top').textContent = short(top);
  $('inside').hidden = origin === top;
  document.body.classList.toggle('long', origin.length + (origin === top ? 0 : top.length) > 70);
  arm();
});
let timer = 0;
/** A click meant for the page must not land on "Allow", neither when this window opens nor when it comes back. */
function arm() {
  clearTimeout(timer);
  $('yes').disabled = $('no').disabled = true;
  timer = setTimeout(() => {
    $('yes').disabled = $('no').disabled = !$('origin').textContent;
  }, 700);
}
addEventListener('focus', arm);
addEventListener('blur', arm);
$('yes').addEventListener('click', () => port.postMessage({ decision: 'on' }));
$('no').addEventListener('click', () => port.postMessage({ decision: 'off' }));
setInterval(() => port.postMessage({}), 20_000);
