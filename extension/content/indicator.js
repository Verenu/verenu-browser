// A short message next to the site's button, for what Verenu's own note cannot
// say. It lives in a closed shadow root, so the page can neither read it nor
// press its buttons.
(() => {
  const CSS = `
    :host { all: initial; }
    [role=status] {
      position: fixed; inset: auto; display: flex; align-items: center; gap: 8px; box-sizing: border-box; max-width: 340px;
      padding: 6px 6px 6px 12px; border-radius: 18px; border: 1px solid #3d3a38; background: #1c1b1a; color: #f5f4f0;
      font: 500 13px/1.4 system-ui, sans-serif; box-shadow: 0 4px 16px rgb(0 0 0 / .25); cursor: default; user-select: none;
    }
    button {
      flex: none; font: inherit; color: inherit; background: #3d3a38; border: 0; border-radius: 12px; padding: 3px 10px; cursor: pointer;
    }
    button:hover { background: #55514e; }
    button:focus-visible { outline: 2px solid #fff; outline-offset: 1px; }
  `;

  /** @type {{host: HTMLElement, note: HTMLElement, timer: number} | null} */
  let current = null;

  /**
   * @param {object} options
   * @param {() => DOMRect} options.anchor what to sit next to
   * @param {string} options.text
   * @param {Array<[string, () => void]>} [options.actions]
   */
  function show({ anchor, text, actions = [] }) {
    current ??= create();
    const { host, note } = current;
    const label = Object.assign(document.createElement('span'), { textContent: text });
    const buttons = actions.map(([name, run]) => {
      const button = Object.assign(document.createElement('button'), { type: 'button', textContent: name });
      // Keep focus and the caret where they are.
      button.addEventListener('mousedown', (e) => e.preventDefault());
      button.addEventListener('click', (e) => e.isTrusted && run());
      return button;
    });
    note.replaceChildren(label, ...buttons);
    clearInterval(current.timer);
    const place = () => {
      if (!host.isConnected || !note.checkVisibility()) return hide();
      const at = anchor();
      const { width, height } = note.getBoundingClientRect();
      const above = at.top - height - 8;
      note.style.top = `${above > 4 ? above : Math.min(at.bottom + 8, innerHeight - height - 4)}px`;
      note.style.left = `${Math.max(4, Math.min(at.right - width, innerWidth - width - 4))}px`;
    };
    place();
    current.timer = setInterval(place, 200);
  }

  /** An element of ours in the page, with a shadow root that the page cannot open. @param {string} css */
  function attach(css) {
    const host = document.createElement('div');
    host.style.setProperty('all', 'initial', 'important');
    const root = host.attachShadow({ mode: 'closed' });
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    root.adoptedStyleSheets = [sheet];
    // Everything outside an open modal dialog ignores clicks.
    const dialog = [...document.querySelectorAll('dialog:modal')].at(-1);
    (dialog ?? document.documentElement).append(host);
    return { host, root };
  }

  function create() {
    const { host, root } = attach(CSS);
    const note = document.createElement('div');
    note.setAttribute('role', 'status');
    note.popover = 'manual';
    root.append(note);
    note.showPopover();
    return { host, note, timer: 0 };
  }

  function hide() {
    if (!current) return;
    clearInterval(current.timer);
    current.host.remove();
    current = null;
  }

  globalThis.verenu.indicator = { show, hide, attach, owns: (/** @type {Element} */ el) => el === current?.host };
})();
