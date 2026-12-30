// Our own microphone, for the focused text box that has none. It floats beside
// the box in a closed shadow root and takes no space in the page. main.js
// handles the press, because it sees events before the page does.
(() => {
  const { detect, boxes, fields, indicator } = globalThis.verenu;
  const SIZE = 26;
  const GAP = 6;
  // From the Verenu app: icons.ts, and the colors of its recording pill.
  const ICONS = {
    mic: ['M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z', 'M19 10v2a7 7 0 0 1-14 0v-2', 'M12 19v3', 'M8 22h8'],
    stop: ['M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z'],
  };
  const CSS = `
    :host { all: initial; }
    [popover] { position: fixed; inset: auto; margin: 0; padding: 0; border: 0; background: none; overflow: visible; width: ${SIZE}px; height: ${SIZE}px; }
    button {
      --body: #fff; --ink: rgb(17 17 16 / .72); --full: #111110; --line: rgb(17 17 16 / .24); --hover: #e7e7e7; --danger: #b91c1c;
      all: unset; box-sizing: border-box; width: 100%; height: 100%; display: grid; place-items: center; cursor: pointer;
      border-radius: 50%; border: 1px solid var(--line); background: var(--body); color: var(--ink);
    }
    button.dark { --body: rgb(15 14 14); --ink: rgb(255 255 255 / .85); --full: #fff; --line: rgb(255 255 255 / .24); --hover: rgb(49 48 48); --danger: rgb(255 143 128); }
    button:hover { background: var(--hover); color: var(--full); }
    button.recording { color: var(--danger); }
    button.busy { cursor: default; opacity: .6; }
    svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round; }
  `;

  /** @type {{host: HTMLElement, layer: HTMLElement, button: HTMLElement, style: string | null} | null} */
  let shown = null;
  /** @type {HTMLElement | null} */
  let box = null;
  let on = false;
  let hint = '';
  /** @type {'recording' | 'busy' | ''} */
  let phase = '';
  let slot = '';
  let at = { x: 0, y: 0 };
  let movedAt = 0;
  /** Boxes with a dictation button of their own. For good: sites swap it for "Send" as soon as there is text. @type {WeakSet<Element>} */
  const served = new WeakSet();
  /** Boxes where the text grew into the corner we sat in. @type {WeakSet<Element>} */
  const full = new WeakSet();

  /** @param {{mic: boolean, hint: string}} settings */
  function configure(settings) {
    ({ mic: on, hint } = settings);
    update();
  }

  let soon = 0;
  /** After the focus moved. Waits a moment: the site may still be drawing its own button. */
  function update(delay = 120) {
    clearTimeout(soon);
    soon = setTimeout(check, delay);
  }

  let timer = 0;
  let ticks = 0;
  function check() {
    if (!phase) {
      const focused = on ? boxes.focused() : null;
      if (focused !== box) slot = '';
      box = focused && !served.has(focused) && boxes.isUsable(focused) && fields.wantsMic(focused) ? focused : null;
      if (box && detect.buttonsNear(boxes.frameOf(box)).some((b) => boxes.boxFor(b) === box)) {
        served.add(box);
        box = null;
      }
    }
    if (!box) return hide();
    place(true);
    clearInterval(timer);
    timer = setInterval(() => (++ticks % 5 ? place(false) : check()), 200);
  }

  function hide() {
    clearInterval(timer);
    shown?.host.remove();
    shown = null;
  }

  /** The box as part of this document: the frame, for a box inside one. @param {HTMLElement} box */
  function outline(box) {
    /** @type {Element} */
    let el = boxes.frameOf(box);
    while (el.ownerDocument !== document) {
      const outer = el.ownerDocument.defaultView?.frameElement;
      if (!outer) break;
      el = outer;
    }
    return el;
  }

  /** Places the microphone could go, best first. @param {Element} area @param {HTMLElement} box @returns {Map<string, {x: number, y: number}>} */
  function slots(area, box) {
    const rect = area.getBoundingClientRect();
    const top = Math.max(rect.top, 0);
    const bottom = Math.min(rect.bottom, innerHeight);
    const middle = rect.height <= 60 ? rect.top + (rect.height - SIZE) / 2 : bottom - SIZE - 4;
    const places = new Map();
    const style = getComputedStyle(area);
    const [left, right] = [parseFloat(style.paddingLeft), parseFloat(style.paddingRight)];
    // Text never enters the padding of a field. A scroll bar and a background picture do.
    if (area === box && style.backgroundImage === 'none' && box.scrollHeight <= box.clientHeight + 1) {
      if (right >= SIZE + 4) places.set('padding', { x: rect.right - (right + SIZE) / 2, y: middle });
      else if (left >= SIZE + 4 && style.direction === 'rtl') places.set('padding', { x: rect.left + (left - SIZE) / 2, y: middle });
    }
    places.set('right', { x: rect.right + GAP, y: middle });
    places.set('above', { x: rect.right - SIZE, y: top - GAP - SIZE });
    places.set('below', { x: rect.right - SIZE, y: rect.bottom + GAP });
    places.set('left', { x: rect.left - GAP - SIZE, y: middle });
    // Only where we can see the text. In a textarea we cannot.
    if (area === box && box.localName !== 'textarea' && box.localName !== 'input' && !full.has(box)) {
      places.set('corner', { x: rect.right - SIZE - GAP, y: bottom - SIZE - GAP });
    }
    return places;
  }

  const CONTROLS = 'button, a, input, textarea, select, label, summary, img, video, canvas, iframe, object, embed, svg, [role=button], [role=textbox], [tabindex], [contenteditable]';
  /** Nothing to read or press below this spot. @param {{x: number, y: number}} spot @param {Element} area @param {boolean} inside */
  function isFree({ x, y }, area, inside) {
    if (x < 2 || y < 2 || x + SIZE > document.documentElement.clientWidth - 2 || y + SIZE > innerHeight - 2) return false;
    const seen = new Set();
    for (const dx of [0, SIZE / 2, SIZE]) {
      for (const dy of [0, SIZE / 2, SIZE]) {
        for (const hit of document.elementsFromPoint(x + dx, y + dy)) {
          if (hit === shown?.host || indicator.owns(hit)) continue;
          const el = detect.deepestAt(hit, x + dx, y + dy) ?? hit;
          if (!seen.has(el)) {
            seen.add(el);
            const around = el.contains(area) || hit.contains(area);
            if (!(inside && el === area) && !(inside && area.contains(el)) && !around && el.closest(CONTROLS)) return false;
            if (el === area && !inside) return false;
            if (hasTextAt(el, x, y)) return false;
          }
          if (getComputedStyle(el).backgroundColor.startsWith('rgb(')) break;
        }
      }
    }
    return true;
  }
  /** @param {Element} el @param {number} x @param {number} y */
  function hasTextAt(el, x, y) {
    const range = document.createRange();
    for (const node of el.childNodes) {
      if (node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim()) continue;
      range.selectNodeContents(node);
      for (const r of range.getClientRects()) if (r.right > x && r.left < x + SIZE && r.bottom > y && r.top < y + SIZE) return true;
    }
    return false;
  }
  /** Is the box itself in sight next to the spot, and not under a header or outside its scrolling parent? @param {Element} area @param {{x: number, y: number}} spot */
  function isInSight(area, spot) {
    const rect = area.getBoundingClientRect();
    const clamp = (/** @type {number} */ v, /** @type {number} */ low, /** @type {number} */ high) => Math.max(low, Math.min(high, v));
    const x = clamp(spot.x + SIZE / 2, rect.left + 4, rect.right - 4);
    const y = clamp(spot.y + SIZE / 2, rect.top + 4, rect.bottom - 4);
    const hit = document.elementsFromPoint(x, y).find((el) => el !== shown?.host && !indicator.owns(el));
    if (!hit) return false;
    // Placeholders and overlays of the same composer may lie over the box.
    /** @type {Node | null} */
    let node = area;
    for (let i = 0; node && i < 4 && node !== document.body; i++, node = detect.parent(node)) if (node.contains(hit)) return true;
    return hit.contains(area);
  }

  /** @param {boolean} choose whether to look if the spot is still free, too */
  function place(choose) {
    if (!box) return;
    if (!box.isConnected) return check();
    const area = outline(box);
    const places = slots(area, box);
    const inside = (/** @type {string} */ name) => name === 'padding' || name === 'corner';
    const fits = (/** @type {string} */ name) => {
      const spot = places.get(name);
      return Boolean(spot && isFree(spot, area, inside(name)) && isInSight(area, spot));
    };
    if (choose || !places.has(slot)) {
      if (!slot || !fits(slot)) {
        if (slot === 'corner' && places.has(slot)) full.add(box);
        slot = [...places.keys()].find((name) => !(name === 'corner' && full.has(/** @type {any} */ (box))) && fits(name)) ?? '';
      }
    }
    const spot = places.get(slot);
    if (!spot) {
      shown?.host.remove();
      shown = null;
      return;
    }
    if (!shown?.host.isConnected) {
      shown = create();
      movedAt = performance.now();
    }
    const [x, y] = [Math.round(spot.x), Math.round(spot.y)];
    if (x !== at.x || y !== at.y) movedAt = performance.now();
    at = { x, y };
    shown.layer.style.translate = `${x}px ${y}px`;
    paint();
  }

  function paint() {
    if (!shown || !box) return;
    const name = phase === 'recording' ? 'Stop dictating' : phase ? 'Verenu is busy' : 'Dictate with Verenu';
    const className = `${isLight(getComputedStyle(boxes.frameOf(box)).color) ? 'dark' : ''} ${phase}`.trim();
    const { button } = shown;
    if (button.className === className && button.ariaLabel === name) return;
    button.className = className;
    button.ariaLabel = name;
    button.title = hint ? `${name} (${hint})` : name;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    for (const d of phase === 'recording' ? ICONS.stop : ICONS.mic) {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', d);
      svg.append(path);
    }
    button.replaceChildren(svg);
  }

  /** Light text means a dark page. The canvas understands every way to write a color. @param {string} color */
  function isLight(color) {
    const context = new OffscreenCanvas(1, 1).getContext('2d');
    if (!context) return false;
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;
    return a > 60 && 0.299 * r + 0.587 * g + 0.114 * b > 140;
  }

  function create() {
    const { host, root } = indicator.attach(CSS);
    const layer = document.createElement('div');
    layer.popover = 'manual';
    layer.style.cssText = 'top: 0; left: 0';
    const button = document.createElement('button');
    // Not a stop for Tab: moving there would take the focus from the box. The shortcut does the same.
    button.tabIndex = -1;
    layer.append(button);
    root.append(layer);
    layer.showPopover();
    return { host, layer, button, style: host.getAttribute('style') };
  }

  /**
   * The user pressed our microphone knowingly: it has been there for a moment,
   * and the page neither faded nor moved it.
   */
  function isDeliberate() {
    if (!shown || !box || performance.now() - movedAt < 400 || shown.host.getAttribute('style') !== shown.style) return false;
    const { x, y } = shown.button.getBoundingClientRect();
    if (Math.abs(x - at.x) + Math.abs(y - at.y) > 2) return false;
    return shown.button.checkVisibility({ visibilityProperty: true }) && detect.opacityOf(shown.host) === 1 && getComputedStyle(shown.host).clipPath === 'none';
  }

  /** @param {'recording' | 'busy' | ''} next */
  function setPhase(next) {
    phase = next;
    if (next) paint();
    else update(0);
  }

  globalThis.verenu.mic = {
    configure, update, isDeliberate, setPhase,
    reposition: () => shown && place(false),
    remove: () => {
      on = false;
      phase = '';
      clearTimeout(soon);
      hide();
    },
    owns: (el) => Boolean(shown && el === shown.host),
    get button() { return shown?.button ?? null; },
    get box() { return shown ? box : null; },
  };
})();
