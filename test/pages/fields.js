// Fields where our own microphone must, and must not, appear.
import { model, parts } from './shell.js';
window.rows = [
  ['<textarea>', true], ['<div contenteditable>', true], ['<input type="search">', true], ['<input name="q">', true],
  ['<input placeholder="Search products">', true], ['<input aria-label="Suche">', true], ['<input placeholder="Ask anything">', true], ['<input name="subject">', true],
  ['<input role="searchbox">', true], ['<textarea name="email_body" aria-label="Reply">', false],
  ['<input type="password">', false], ['<input type="email">', false], ['<input type="number">', false], ['<input type="tel">', false], ['<input type="url">', false], ['<input type="date">', false],
  ['<input>', false], ['<input name="city">', false], ['<input name="coupon">', false], ['<input name="otp">', false], ['<input name="firstName">', false],
  ['<input name="message" maxlength="6">', false], ['<input name="message" inputmode="numeric">', false], ['<input name="search" autocomplete="one-time-code">', false],
  ['<input name="note" autocomplete="cc-number">', false], ['<input placeholder="Card number">', false], ['<input aria-label="Verification code">', false], ['<input aria-label="Search by ZIP code">', false],
  ['<textarea autocomplete="one-time-code">', false], ['<textarea name="recovery-passphrase">', false], ['<textarea style="-webkit-text-security:disc">', false],
  ['<label>Email <input></label>', false], ['<label>Comment <input></label>', true],
  ['<input type="search" readonly>', false], ['<input type="search" disabled>', false], ['<input type="search" style="width:60px">', false],
];
document.body.innerHTML = window.rows.map(([html]) => `<div class="row" style="margin:0 0 40px"><div style="width:300px">${html.replace(/^<(\w+)/, '<$1 class="f"')}${/^<(textarea|div)/.test(html) ? `</${html.slice(1).match(/^\w+/)[0]}>` : ''}</div></div>`).join('');
for (const f of document.querySelectorAll('input:not([style*=width])')) f.style.width = '260px';
parts({ box: document.querySelector('textarea') });
model(() => '', () => {});
