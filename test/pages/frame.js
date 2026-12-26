// Composers in frames.
//   ?srcdoc, ?blank      the whole composer in a frame without a URL of its own
//   ?same                the whole composer in a same-origin page
//   ?other=<url>         the whole composer in a page from another origin
//   ?sandbox             the whole composer in a frame without an origin
//   ?button              only the button is in a frame
//   ?designmode          only the box is in a frame, as old editors do
import { composer, listen, MIC, model, parts } from './shell.js';
const query = new URLSearchParams(location.search);
const frame = document.createElement('iframe');
frame.style.cssText = 'width:700px;height:420px;border:1px solid red';
const loaded = () => new Promise((done) => frame.addEventListener('load', done, { once: true }));
const textarea = (doc) => {
  const el = doc.createElement('textarea');
  parts({ box: el });
  model(() => el.value, (t) => { el.value = t; });
  return el;
};
if (query.has('other') || query.has('same') || query.has('sandbox')) {
  if (query.has('sandbox')) frame.setAttribute('sandbox', 'allow-scripts');
  frame.src = `${query.get('other') || location.origin}/field?textarea`;
  document.body.append(frame);
} else if (query.has('srcdoc') || query.has('blank')) {
  if (query.has('srcdoc')) frame.srcdoc = '<!doctype html><body></body>';
  document.body.append(frame);
  if (query.has('srcdoc')) await loaded();
  composer({ root: frame.contentDocument.body }).append(textarea(frame.contentDocument));
} else if (query.has('button')) {
  document.body.append(textarea(document), frame);
  frame.contentDocument.body.innerHTML = `<button aria-label="Dictate">${MIC}</button>`;
  parts({ mic: listen(frame.contentDocument.querySelector('button')) });
} else {
  composer().append(frame);
  const doc = frame.contentDocument;
  doc.designMode = 'on';
  parts({ box: frame });
  model(() => doc.body.innerText, (t) => { doc.body.textContent = t; });
}
