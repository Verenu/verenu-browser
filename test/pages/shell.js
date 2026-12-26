// The page around every test editor: a composer with a dictation button that
// counts what the site itself gets to see.
export const MIC = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"><path d="M12 19v3"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><rect x="9" y="2" width="6" height="13" rx="3"/></svg>';

const EVENTS = ['pointerdown', 'mousedown', 'touchstart', 'pointerup', 'mouseup', 'click', 'keydown', 'keyup'];

export const site = (window.site = { events: [], dictations: 0, submits: 0 });

/** Counts events on the button and starts "the site's own dictation" on click. */
export function listen(button) {
  for (const type of EVENTS) button.addEventListener(type, () => site.events.push(type));
  button.addEventListener('click', () => site.dictations++);
  return button;
}

/** @returns {HTMLElement} the element to put the editor in */
export function composer({ root = document.body, attributes = 'aria-label="Dictate"' } = {}) {
  const form = root.ownerDocument.createElement('form');
  form.className = 'composer';
  form.innerHTML = `<div id="editor"></div><div class="bar"><button type="button" id="mic" ${attributes}>${MIC}</button><button>Send</button></div>`;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    site.submits++;
  });
  root.append(form);
  parts({ mic: listen(form.querySelector('#mic')), box: form.querySelector('#editor') });
  return form.querySelector('#editor');
}

/** Where tests click. Elements in closed shadow roots cannot be found from outside. */
export function parts(elements) {
  window.parts = { ...window.parts, ...elements };
}

// Taken before a hostile page replaces it.
const { getBoundingClientRect } = Element.prototype;
window.measure = (el) => getBoundingClientRect.call(el);

/** What tests read: the text in the editor's own model, and a way to set it. */
export function model(text, set) {
  window.model = { text, set };
}
