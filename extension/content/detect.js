// Finds the dictation button for an event, using the data in rules.js.
(() => {
  const { rules } = globalThis.verenu;

  /** Lowercase words separated by single spaces, with a space at both ends. @param {string} s */
  const words = (s) =>
    ` ${s.normalize('NFKD').toLowerCase().replace(/[\p{M}\p{Cf}]/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;
  /** The same for identifiers: splits camelCase. @param {string} s */
  const idWords = (s) => words(s.replace(/([a-z0-9])([A-Z])/g, '$1 $2'));
  const pathStart = (/** @type {string} */ d) => d.toLowerCase().replace(/[\s,]+/g, ' ').trim().slice(0, 22);

  // Phrases keep the spaces they are written with, because the spaces carry meaning.
  const list = (/** @type {string[]} */ phrases) =>
    phrases.map((p) => (p.startsWith(' ') ? ' ' : '') + words(p).trim() + (p.endsWith(' ') ? ' ' : ''));
  const DICTATE = list(rules.DICTATE);
  const MICROPHONE = list(rules.MICROPHONE);
  const NEVER = list(rules.NEVER);
  const CALL_CONTROLS = list(rules.CALL_CONTROLS);
  const ICON_PATHS = new Set(rules.ICON_PATHS.map(pathStart));
  const has = (/** @type {string} */ s, /** @type {string[]} */ phrases) => phrases.some((p) => s.includes(p));

  /** Is this a dictation button? Pure, so the rules can be unit tested. @param {Facts} facts */
  function judge({ label, text = '', ids = '', icon = false, toggle = false, inCall = false }) {
    const seen = words(text);
    const name = words(label || text);
    const id = idWords(ids);
    if (has(name, NEVER) || has(seen, NEVER)) return false;
    // A page must not label a "Play" button "Dictate" and collect the click.
    const honest = seen.length <= 4 || name.includes(seen.trim()) || has(seen, DICTATE) || has(seen, MICROPHONE);
    if (!honest) return false;
    if (has(name, DICTATE)) return true;
    if (has(id, rules.NEVER_IDS)) return false;
    if (has(id, rules.DICTATE_IDS)) return true;
    if (name.trim() && !has(name, MICROPHONE)) return false;
    if (toggle || inCall) return false;
    return Boolean(name.trim()) || icon || has(id, rules.MIC_IDS);
  }

  // A form's fields hide its properties, in our world too: <input name="parentNode">
  // makes form.parentNode that input. Getters from the prototype are not fooled.
  const getter = (/** @type {string} */ name) => /** @type {(this: Node) => any} */ (Object.getOwnPropertyDescriptor(globalThis.Node?.prototype ?? {}, name)?.get);
  const parentNode = getter('parentNode');
  const nodeType = getter('nodeType');

  /** The parent in the page as the user sees it: out of shadow roots and same-origin frames. @param {Node} node @returns {Node | null} */
  function parent(node) {
    const inside = parentNode.call(node);
    if (inside) return inside;
    if ('host' in node) return /** @type {ShadowRoot} */ (node).host;
    try {
      return /** @type {Document} */ (node).defaultView?.frameElement ?? null;
    } catch {
      return null;
    }
  }

  /** @param {Element} el */
  const shadowOf = (el) => ('offsetWidth' in el ? chrome.dom.openOrClosedShadowRoot(/** @type {HTMLElement} */ (el)) : null);

  function siteRule() {
    const host = location.hostname;
    const key = Object.keys(rules.SITES).find((k) => host === k || host.endsWith(`.${k}`));
    return key ? rules.SITES[key] : {};
  }

  const BUTTON = 'button, [role=button], [role=switch], input[type=button], input[type=image], a, summary, [tabindex]';
  const EDITOR = 'textarea, input:not([type=button], [type=image]), [contenteditable]:not([contenteditable=false])';

  /** @param {Element} el */
  function labelOf(el) {
    const root = /** @type {Document | ShadowRoot} */ (el.getRootNode());
    const labelled = (el.getAttribute('aria-labelledby') ?? '')
      .split(/\s+/).map((id) => (id ? root.getElementById(id)?.textContent : '')).join(' ').trim();
    const attributes = ['aria-label', 'title', 'alt', 'data-tooltip', 'data-original-title', 'data-tooltip-content'];
    const own = labelled || attributes.map((a) => el.getAttribute(a)).find((v) => v?.trim()) || '';
    if (own) return own;
    const inner = el.querySelector('[aria-label], [title], img[alt], svg > title');
    return inner ? inner.getAttribute('aria-label') || inner.getAttribute('title') || inner.getAttribute('alt') || inner.textContent || '' : '';
  }

  /** The text a user can see: not what is there for screen readers or later. @param {Element} el */
  function shownText(el) {
    const texts = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let shown = '';
    for (let node = texts.nextNode(); node && shown.length < 200; node = texts.nextNode()) {
      const holder = node.parentElement;
      if (!holder || !node.textContent?.trim() || holder.offsetWidth < 3) continue;
      if (holder.checkVisibility({ opacityProperty: true, visibilityProperty: true })) shown += ` ${node.textContent.trim()}`;
    }
    return shown.trim();
  }

  /** @param {Element} el @returns {Facts} */
  function factsOf(el) {
    const parts = [el, ...[...el.querySelectorAll('*')].slice(0, 24)];
    const ids = [];
    let icon = false;
    for (const part of parts) {
      for (const a of ['id', 'class', 'name', 'icon', 'data-testid', 'data-test-id', 'data-icon', 'data-action', 'href', 'xlink:href', 'src']) {
        const value = part.getAttribute(a);
        if (value && value.length < 400 && !(a === 'href' && part.localName === 'a')) ids.push(value.replace(/^.*\/(?=[^/]+$)/, ''));
      }
      if (part.localName === 'path') icon ||= ICON_PATHS.has(pathStart(part.getAttribute('d') ?? ''));
    }
    for (const part of parts.slice(0, 3)) {
      const style = getComputedStyle(part);
      for (const image of [style.maskImage, style.backgroundImage]) {
        const file = /url\("?[^"]*?([\w-]+)\.(?:svg|png|webp)/.exec(image)?.[1];
        if (file) ids.push(file);
      }
    }
    // Text can name the button and still be hidden, so the name uses all of it.
    let name = (el.textContent ?? '').trim().slice(0, 200);
    let text = shownText(el);
    if (rules.ICON_TEXT.includes(name)) {
      icon = true;
      name = text = '';
    }
    return {
      label: labelOf(el) || name, text, ids: ids.join(' '), icon,
      toggle: el.hasAttribute('aria-pressed') || el.hasAttribute('aria-checked') || el.getAttribute('role') === 'switch',
    };
  }

  /** @param {Element} el */
  function isInCall(el) {
    let area = el;
    for (let i = 0; i < 4; i++) {
      const outer = parent(area);
      if (outer instanceof Element) area = outer;
    }
    return [...area.querySelectorAll('button, [role=button]')].slice(0, 40)
      .some((other) => other !== el && has(words(labelOf(other)), CALL_CONTROLS));
  }

  /** @param {Element} el */
  function isMic(el) {
    const site = siteRule();
    if (site.ignore && el.matches(site.ignore)) return false;
    if (site.button && el.matches(site.button)) return true;
    if (el instanceof HTMLAnchorElement && el.getAttribute('role') !== 'button' && /^[^#]/.test(el.getAttribute('href') ?? '')) return false;
    if (el.matches(':disabled, [aria-disabled=true]')) return false;
    const facts = factsOf(el);
    return judge(facts) && (judge({ ...facts, inCall: true }) || !isInCall(el));
  }

  /** The dictation button that contains `start`, if any. @param {Element | null} start @returns {Element | null} */
  function buttonFrom(start) {
    /** @type {Element | null} */
    let clickable = null;
    /** @type {Node | null} */
    let node = start;
    for (let depth = 0; node && depth < 8; node = parent(node), depth++) {
      if (node instanceof HTMLFormElement) break;
      if (!(node instanceof Element)) continue;
      if (node.matches(EDITOR)) return null;
      if (node.matches(BUTTON)) return isMic(node) ? node : null;
      if (node instanceof HTMLElement && node.offsetWidth < 200 && getComputedStyle(node).cursor === 'pointer') clickable = node;
    }
    return clickable && isMic(clickable) ? clickable : null;
  }

  /** The innermost element at a point, inside open and closed shadow roots. @param {Element | null} el @param {number} x @param {number} y */
  function deepestAt(el, x, y) {
    for (let root = el && shadowOf(el); root; root = el && shadowOf(el)) {
      const inner = root.elementFromPoint(x, y);
      if (!inner || inner === el) break;
      el = inner;
    }
    return el;
  }

  /**
   * Can the user see that this is a button? Guards against a page laying an
   * invisible or page-sized microphone button over something else.
   * @param {Element} button
   */
  function isVisible(button) {
    const { width, height } = button.getBoundingClientRect();
    if (width < 10 || height < 10 || width > 400 || height > 120) return false;
    if (!button.checkVisibility({ visibilityProperty: true })) return false;
    let opacity = 1;
    for (let node = /** @type {Node | null} */ (button); node; node = parent(node)) {
      if (nodeType.call(node) === Node.ELEMENT_NODE) opacity *= Number(getComputedStyle(/** @type {Element} */ (node)).opacity);
    }
    return opacity > 0.25;
  }

  globalThis.verenu.detect = { judge, buttonFrom, deepestAt, isVisible, parent, shadowOf, siteRule };
})();
