import { $ } from './request.js';

const port = chrome.runtime.connect({ name: 'confirm' });
port.onDisconnect.addListener(() => window.close());
port.onMessage.addListener(({ origin, top }) => {
  const short = (/** @type {string} */ o) => o.replace('https://', '');
  $('origin').textContent = short(origin);
  $('top').textContent = short(top);
  $('inside').hidden = origin === top;
  // The second click of a double click in the page must not land on "Allow".
  setTimeout(() => {
    $('yes').disabled = $('no').disabled = false;
  }, 700);
});
$('yes').addEventListener('click', () => port.postMessage({ decision: 'on' }));
$('no').addEventListener('click', () => port.postMessage({ decision: 'off' }));
setInterval(() => port.postMessage({}), 20_000);
