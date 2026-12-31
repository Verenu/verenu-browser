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
  const STATE = list(rules.STATE);
  const HOLD = new Set(rules.HOLD.map(words));
  /** Without the keys at the end: "Hold to speak (Space)". @param {string} label */
  const withoutKeys = (label) => label.replace(/\s*[([]([^()[\]]+)[)\]]\s*$/, (all, keys) =>
    (keys.split(/[\s+-]+/).every((/** @type {string} */ key) => /^(ctrl|control|alt|option|shift|cmd|command|meta|win|space|enter|f\d+|[⌘⌥⌃⇧]*.?)$/iu.test(key)) ? '' : all));
  const NOT_HOLD_IDS = rules.NEVER_IDS.filter((id) => id !== ' record');
  const CALL_CONTROLS = list(rules.CALL_CONTROLS);
  const ICON_PATHS = new Set(rules.ICON_PATHS.map(pathStart));
  const has = (/** @type {string} */ s, /** @type {string[]} */ phrases) => phrases.some((p) => s.includes(p));

  /** Is this a dictation button? Pure, so the rules can be unit tested. @param {Facts} facts */
  function judge({ label, text = '', ids = '', icon = false, toggle = false, inCall = false }) {
    const seen = words(text);
    let name = words(withoutKeys(label || text));
    const id = idWords(ids);
    const starts = (/** @type {string} */ s) => rules.START.includes(s.trim());
    if (starts(name) && (icon || has(id, rules.MIC_IDS))) name = '';
    // Ant Design's drawing of a microphone is called "audio".
    if (name === ' audio ' && !text && has(id, rules.MIC_IDS)) name = '';
    if (HOLD.has(name)) return seen.length <= 4 && !inCall && !has(id, NOT_HOLD_IDS);
    if (has(name, NEVER) || (has(seen, NEVER) && !starts(seen))) return false;
    // A question or a sentence about dictation is not a button for it.
    if (seen.length > 42 || /[?？]\s*$/.test(text)) return false;
    // What the user reads decides: a "Clear" or "Play" button may have a label about dictation.
    if (seen.length > 4 && !starts(seen) && !has(seen, DICTATE) && !has(seen, MICROPHONE)) return false;
    if (has(name, DICTATE)) return true;
    if (has(id, rules.NEVER_IDS)) return false;
    if (has(id, rules.DICTATE_IDS)) return true;
    if (name.trim() && !has(name, MICROPHONE)) return false;
    if (toggle || inCall || STATE.some((state) => name.endsWith(state)) || name.trim().split(' ').length > 4) return false;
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
  const HEADINGS = 'h1, h2, h3, h4, h5, h6';
  const NOT_BUTTONS = `:disabled, [aria-disabled=true], select, summary, ${HEADINGS}, [aria-haspopup]:not([aria-haspopup=false]), [data-google-vignette], [data-google-interstitial]`;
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

  /**
   * The classes that can name a thing. Not those that only say how it looks, or how it would look while it records:
   * `text-muted-foreground`, `data-[recording]:bg-blue`. Icon sets do write `i-lucide:mic`.
   * @param {string} classes
   */
  const naming = (classes) => classes.split(/\s+/)
    .filter((c) => /^(i-|icon-\[)/.test(c) || !/[:[\](){}/]|^(text|bg|border|fill|stroke|ring|from|via|to|color)-(\w+-)?muted\b|\bmuted-(foreground|text|color)/i.test(c)).join(' ');

  /** @param {Element} el @returns {Facts} */
  function factsOf(el) {
    const parts = [el, ...[...el.querySelectorAll(':not(select, option, input)')].slice(0, 24)];
    const ids = [];
    let icon = false;
    for (const part of parts) {
      for (const a of ['id', 'class', 'name', 'icon', 'data-testid', 'data-test-id', 'data-icon', 'data-action', 'href', 'xlink:href', 'src']) {
        const value = a === 'class' ? naming(part.getAttribute(a) ?? '') : part.getAttribute(a);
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
      .some((other) => {
        if (other === el) return false;
        const label = labelOf(other);
        // Of a button with words on it, only a single one such as "Camera". "Leave a comment" is no call.
        const name = words(label || (other.textContent ?? '').slice(0, 80));
        return has(name, CALL_CONTROLS) && (Boolean(label) || !name.trim().includes(' '));
      });
  }

  /** @param {Element} el */
  function isMic(el) {
    const site = siteRule();
    if (site.ignore && el.matches(site.ignore)) return false;
    if (site.button && el.matches(site.button)) return true;
    if (el.matches(NOT_BUTTONS) || el.querySelector(HEADINGS)) return false;
    const role = el.getAttribute('role');
    if (role && !['button', 'switch', 'img', 'presentation', 'none'].includes(role)) return false;
    const link = el instanceof HTMLAnchorElement && role !== 'button';
    if (link && /^(?!#$|javascript:)./i.test(el.getAttribute('href') ?? '')) return false;
    const facts = factsOf(el);
    if (facts.text && (el.hasAttribute('aria-expanded') || (link && !el.hasAttribute('onclick') && el.closest('nav, header, [role=navigation], .navbar')))) return false;
    return judge(facts) && (judge({ ...facts, inCall: true }) || !isInCall(el));
  }

  /** Its name only says that it records while it is held. @param {Element} el */
  const isHold = (el) => HOLD.has(words(withoutKeys(labelOf(el))));
  /** Only a microphone says that this is for dictation, no word or id. @param {Element} el */
  function isVague(el) {
    const { button } = siteRule();
    return !(button && el.matches(button)) && !judge({ ...factsOf(el), toggle: true });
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
    return opacityOf(button) > 0.25;
  }

  /** Of a computed color, in any notation: `rgb(1, 2, 3)`, `rgba(1, 2, 3, 0.5)`, `oklch(1 0 0 / 0.5)`. @param {string} color */
  function alphaOf(color) {
    const alpha = /^rgba\(.*,\s*([\d.e-]+)\)$|\/\s*([\d.e-]+)\)$/.exec(color);
    return alpha ? Number(alpha[1] ?? alpha[2]) : 1;
  }

  /** @param {Element} el how much of it shows, or 0 if a filter, mask or clip makes that unclear */
  function opacityOf(el) {
    let opacity = 1;
    for (let node = /** @type {Node | null} */ (el); node; node = parent(node)) {
      if (nodeType.call(node) !== Node.ELEMENT_NODE) continue;
      const style = getComputedStyle(/** @type {Element} */ (node));
      opacity *= /opacity/.test(style.filter) ? 0 : Number(style.opacity);
    }
    return opacity;
  }

  /**
   * No other control shows through the button at this point. Looks down until
   * something hides what is below, such as a dialog or a bar over a chat. A finger gives no sign that
   * the button just jumped there, so for touch nothing may be below at all.
   * @param {Element} button @param {number} x @param {number} y @param {boolean} touch
   */
  function isOnTop(button, x, y, touch) {
    const around = new Set();
    for (let node = /** @type {Node | null} */ (button); node; node = parent(node)) around.add(node);
    let through = 1;
    for (const el of document.elementsFromPoint(x, y)) {
      if (el instanceof HTMLFormElement) continue;
      if (!around.has(el) && !button.contains(el) && el.matches(`${BUTTON}, label, video, iframe`)) return false;
      if (touch) continue;
      const { backgroundColor, backdropFilter, clipPath, maskImage } = getComputedStyle(el);
      if (clipPath !== 'none' || maskImage !== 'none') continue;
      const shows = opacityOf(el);
      through *= 1 - alphaOf(backgroundColor) * shows;
      if (through < 0.1 || (shows === 1 && Number(/blur\((\d+)/.exec(backdropFilter)?.[1]) >= 4)) return true;
    }
    return true;
  }

  /** Dictation buttons right around a text box, also in shadow roots beside it. @param {Element} box */
  function buttonsNear(box) {
    const NEAR = 120;
    const { rectOf } = globalThis.verenu.boxes;
    const at = rectOf(box);
    /** @type {Node} */
    let area = box;
    for (let i = 0; i < 8; i++) {
      const outer = parent(area);
      if (!outer || outer === document.documentElement) break;
      area = outer;
    }
    /** @type {Set<Element>} */
    const found = new Set();
    const look = (/** @type {ParentNode} */ root) => {
      for (const el of root.querySelectorAll(':not(form)')) {
        const inner = shadowOf(el);
        if (inner) look(inner);
        if (!el.matches(`${BUTTON}, svg, img, i`)) continue;
        const { left, right, top, bottom, width } = rectOf(el);
        if (!width || width > 400 || left > at.right + NEAR || right < at.left - NEAR || top > at.bottom + NEAR || bottom < at.top - NEAR) continue;
        const button = buttonFrom(el);
        if (button && isVisible(button)) found.add(button);
      }
    };
    look(/** @type {ParentNode} */ (/** @type {unknown} */ (area)));
    return [...found];
  }

  globalThis.verenu.detect = { judge, buttonFrom, buttonsNear, deepestAt, isHold, isOnTop, isVague, isVisible, parent, shadowOf, siteRule };
})();
