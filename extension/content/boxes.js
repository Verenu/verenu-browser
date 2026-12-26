// Finds the text box that belongs to a dictation button, and remembers the
// caret in it.
(() => {
  const { parent, shadowOf, siteRule } = globalThis.verenu.detect;

  const TEXT_INPUTS = ['text', 'search', 'url', 'tel', 'email', 'number'];
  // These editors take keys in a tiny or transparent element and draw the text elsewhere.
  const DRAWN_EDITORS = '.CodeMirror, .monaco-editor, .ace_editor';

  /** The element that takes the keys for `el`, or null if `el` is not a usable text box. @param {Element} el @returns {HTMLElement | null} */
  function asBox(el) {
    if (!(el instanceof HTMLElement) && !('offsetWidth' in el)) return null;
    const box = /** @type {HTMLElement} */ (el);
    if (box.localName === 'input') {
      const input = /** @type {HTMLInputElement} */ (box);
      return TEXT_INPUTS.includes(input.type) && !input.readOnly && !input.disabled ? box : null;
    }
    if (box.localName === 'textarea') {
      const area = /** @type {HTMLTextAreaElement} */ (box);
      return !area.readOnly && !area.disabled ? box : null;
    }
    if (box.classList.contains('native-edit-context')) return box;
    if (!box.isContentEditable) return null;
    let host = box;
    while (host.parentElement?.isContentEditable) host = host.parentElement;
    return host.getAttribute('aria-readonly') === 'true' ? null : host;
  }

  /** What the user sees as the text box. @param {Element} box */
  const frameOf = (box) => box.closest(DRAWN_EDITORS) ?? box;

  /** @param {HTMLElement} box */
  function isUsable(box) {
    if (!box.isConnected || asBox(box) !== box) return false;
    const frame = frameOf(box);
    const { width, height } = frame.getBoundingClientRect();
    if (width < 20 || height < 8) return false;
    for (let el = /** @type {Element | null | undefined} */ (frame); el; el = outerFrame(el)) {
      if (!el.checkVisibility({ visibilityProperty: true })) return false;
    }
    return true;
  }

  /** The iframe an element is in, if this script may touch it. @param {Element} el */
  function outerFrame(el) {
    try {
      return el.ownerDocument.defaultView?.frameElement;
    } catch {
      return null;
    }
  }

  /** The outermost document this script may touch. */
  function topDocument() {
    /** @type {Window} */
    let w = window;
    try {
      while (w.parent !== w && w.parent.document) w = w.parent;
    } catch {}
    return w.document;
  }

  /** @param {Element} el */
  function frameDocument(el) {
    try {
      return el.localName === 'iframe' || el.localName === 'frame' ? /** @type {HTMLIFrameElement} */ (el).contentDocument : null;
    } catch {
      return null;
    }
  }

  /** Every usable text box, through shadow roots and same-origin frames. @param {ParentNode} root @param {Set<HTMLElement>} found */
  function collect(root, found = new Set()) {
    // Not forms: their fields can hide the methods used here.
    for (const el of root.querySelectorAll(':not(form)')) {
      const name = el.localName;
      if (name === 'input' || name === 'textarea' || el.hasAttribute('contenteditable') || el.classList.contains('native-edit-context')) {
        const box = asBox(el);
        if (box && isUsable(box)) found.add(box);
      }
      const inner = shadowOf(el) ?? frameDocument(el);
      if (!inner) continue;
      if ('designMode' in inner && inner.designMode === 'on' && inner.body) found.add(inner.body);
      collect(inner, found);
    }
    return found;
  }

  /** Position in the outermost document. @param {Element} el */
  function rectOf(el) {
    let { left, top, width, height } = el.getBoundingClientRect();
    for (let frame = outerFrame(el); frame; frame = outerFrame(frame)) {
      const outer = frame.getBoundingClientRect();
      left += outer.left;
      top += outer.top;
    }
    return new DOMRect(left, top, width, height);
  }

  /** Empty space between two rectangles. @param {DOMRect} a @param {DOMRect} b */
  function gap(a, b) {
    const x = Math.max(0, a.left - b.right, b.left - a.right);
    const y = Math.max(0, a.top - b.bottom, b.top - a.bottom);
    return Math.hypot(x, y);
  }

  /** @type {HTMLElement | null} */
  let lastFocused = null;

  /** The focused text box, if a text box has focus. @returns {HTMLElement | null} */
  function focused() {
    /** @type {any} */
    let el = topDocument().activeElement;
    for (let inner = el; inner; inner = shadowOf(el)?.activeElement ?? frameDocument(el)?.activeElement ?? null) el = inner;
    return el ? asBox(el) : null;
  }
  const rememberFocus = () => {
    lastFocused = focused() ?? lastFocused;
  };

  const NEAR = 200;

  /**
   * The box for a button:
   *   1. the site rule, if there is one
   *   2. among the boxes that share the button's closest container, the one
   *      last focused, else the nearest
   *   3. except that a last focused editor near the button wins over a lone
   *      small input in the toolbar, such as a font size field
   * @param {Element} button @returns {HTMLElement | null}
   */
  function boxFor(button) {
    const rule = siteRule().box;
    const byRule = rule && document.querySelector(rule);
    const ruled = byRule ? asBox(byRule) : null;
    if (ruled) return ruled;

    rememberFocus();
    const levels = new Map();
    for (let node = /** @type {Node | null} */ (button), i = 0; node; node = parent(node), i++) levels.set(node, i);
    const levelOf = (/** @type {Element} */ box) => {
      for (let node = /** @type {Node | null} */ (box); node; node = parent(node)) if (levels.has(node)) return levels.get(node);
      return Infinity;
    };
    const boxes = [...collect(topDocument())].map((box) => ({ box, level: levelOf(box) }));
    const closest = Math.min(...boxes.map((b) => b.level));
    const candidates = boxes.filter((b) => b.level === closest).map((b) => b.box);
    if (!candidates.length) return null;

    const at = rectOf(button);
    const distance = (/** @type {Element} */ box) => gap(at, rectOf(frameOf(box)));
    if (lastFocused && isUsable(lastFocused)) {
      if (candidates.includes(lastFocused)) return lastFocused;
      if (lastFocused.localName !== 'input' && candidates.every((b) => b.localName === 'input') && distance(lastFocused) < NEAR) return lastFocused;
    }
    return candidates.reduce((best, box) => (distance(box) < distance(best) ? box : best));
  }

  /** @param {HTMLElement} box */
  const selectionOf = (box) => {
    const root = /** @type {any} */ (box.getRootNode());
    return /** @type {Selection | null} */ (root.getSelection ? root.getSelection() : box.ownerDocument.getSelection());
  };

  /** The selection in a rich text box, if it is in there. @param {HTMLElement} box @returns {Range | null} */
  function rangeIn(box) {
    const selection = selectionOf(box);
    if (!selection?.rangeCount) return null;
    const range = selection.getRangeAt(0);
    return box.contains(range.commonAncestorContainer) ? range : null;
  }

  /**
   * A box as chosen when dictation starts. Pages replace elements while the
   * user talks, so `current` finds it again when the text arrives.
   * @param {HTMLElement} box @param {Element | null} button
   */
  function remember(box, button) {
    const range = rangeIn(box)?.cloneRange() ?? null;
    const place = rectOf(frameOf(box));
    const same = ['id', 'name', 'data-testid', 'aria-label', 'placeholder'].filter((a) => box.getAttribute(a));
    return {
      range,
      current() {
        if (isUsable(box)) return box;
        const boxes = [...collect(topDocument())].filter((b) => b.localName === box.localName);
        const twin = boxes.find((b) => same.length && same.every((a) => b.getAttribute(a) === box.getAttribute(a)));
        if (twin) return twin;
        if (button?.isConnected) return boxFor(button);
        const near = boxes.filter((b) => gap(place, rectOf(frameOf(b))) < NEAR);
        return near.sort((a, b) => gap(place, rectOf(a)) - gap(place, rectOf(b)))[0] ?? null;
      },
    };
  }

  globalThis.verenu.boxes = { boxFor, focused, rememberFocus, remember, collect, topDocument, frameOf, rectOf, selectionOf, rangeIn };
})();
