// Runs in every allowed frame. Decides whether a click on the site's button is
// ours, and drives one dictation. Everything here is in the isolated world:
// the page cannot call it, and only events made by the user count.
(() => {
  const V = globalThis.verenu;
  if (V.running) return;
  V.running = true;
  const { detect, boxes, indicator } = V;

  /** What the service worker last said: 'on', 'ask' (needs the user's yes first) or 'off'. */
  let mode = 'off';
  /** Whether Verenu could dictate at `stateAt`: 'ready', or why not. */
  let state = '';
  let stateAt = -Infinity;
  let askedAt = -Infinity;
  let decidedAt = -Infinity;
  const STATE_MAX_AGE = 60_000;

  /**
   * @typedef {object} Dictation
   * @property {'starting' | 'recording' | 'processing'} phase
   * @property {Element} button
   * @property {ReturnType<typeof boxes.remember>} box
   * @property {() => DOMRect} anchor
   * @property {chrome.runtime.Port} port
   * @property {number} watch
   * @property {boolean} [asking] the user is answering a question of ours
   */
  /** @type {Dictation | null} */
  let dictation = null;

  const listeners = new AbortController();
  /** False once the extension was reloaded or removed: this copy then does nothing. */
  function alive() {
    if (chrome.runtime?.id) return true;
    listeners.abort();
    clearInterval(hoverTimer);
    indicator.hide();
    return false;
  }

  /** Runs before the page's own listeners, which are added later or deeper. @param {string[]} types @param {(e: any) => void} handle */
  function on(types, handle, target = /** @type {Window} */ (window)) {
    for (const type of types) {
      target.addEventListener(type, (event) => {
        if (event.isTrusted && alive()) handle(event);
      }, { capture: true, passive: type.startsWith('touch'), signal: listeners.signal });
    }
  }

  /** Asks what a press would do. @param {number} [maxAge] @param {boolean} [early] the user is not at a button yet: only asks for the site's choice */
  async function refreshMode(maxAge = 2000, early = false) {
    if (performance.now() - (early ? decidedAt : askedAt) < maxAge || document.visibilityState !== 'visible') return;
    decidedAt = performance.now();
    if (!early) askedAt = decidedAt;
    try {
      const { value } = await chrome.runtime.sendMessage({ type: 'mode', early });
      mode = value.decision;
      if (early) return;
      state = value.state ?? '';
      stateAt = performance.now();
    } catch {
      mode = 'off';
      decidedAt = -Infinity;
    }
  }

  /** The dictation button under an event. Any surprise from the page means "not ours". @param {Event} event */
  function buttonOf(event) {
    try {
      let el = /** @type {Element | null} */ (event.composedPath()[0]);
      if (!el || el.nodeType !== Node.ELEMENT_NODE) return null;
      if (event instanceof MouseEvent && event.detail + event.clientX + event.clientY > 0) el = detect.deepestAt(el, event.clientX, event.clientY);
      else for (let inner = detect.shadowOf(el)?.activeElement; inner; inner = detect.shadowOf(el)?.activeElement) el = inner;
      return detect.buttonFrom(el);
    } catch {
      return null;
    }
  }

  // --- Hovering: keep `mode` fresh so a click can be decided at once ---

  let hoverTimer = 0;
  /** @type {{button: Element, rect: DOMRect, since: number} | null} */
  let hover = null;
  let pointer = { x: -1, y: -1 };
  /** @type {Element | null} the last one under the pointer inside a shadow root */
  let innermost = null;

  on(['pointermove', 'pointerdown'], (e) => {
    // Moving between elements of one shadow root sends nothing else out of it.
    // Before the new position is noted: `hovering` compares with the old one.
    const target = /** @type {Element} */ (e.composedPath()[0]);
    if (e.type === 'pointermove' && target.nodeType === Node.ELEMENT_NODE) {
      const inner = detect.deepestAt(target, e.clientX, e.clientY);
      if (inner !== innermost && inner?.getRootNode() !== document) hovering(e);
      innermost = inner;
    }
    // Let go where we could not see it, such as over another window.
    if (e.type === 'pointermove' && !e.buttons && press?.held) letGo();
    pointer = { x: e.clientX, y: e.clientY };
  });
  /** What the user moved the focus to with the keyboard. @type {Element | null} */
  let tabbedTo = null;
  on(['keyup'], (e) => {
    if (e.key === 'Tab' || e.key.startsWith('Arrow')) tabbedTo = buttonOf(e);
  });
  /** @param {any} e */
  function hovering(e) {
    refreshMode(Infinity, true);
    boxes.rememberFocus();
    const button = buttonOf(e);
    clearInterval(hoverTimer);
    if (!button) {
      if (e.type !== 'focusin') hover = null;
      return;
    }
    if (e.type !== 'focusin') {
      const rect = button.getBoundingClientRect();
      const { x, y } = pointer;
      const isAt = (/** @type {DOMRect} */ r) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
      // The page may replace a button that the pointer is on. Otherwise the button came to the pointer, not the pointer to it.
      const stayed = hover && (isAt(hover.rect) || Math.abs(hover.rect.x - rect.x) + Math.abs(hover.rect.y - rect.y) < 4);
      hover = { button, rect, since: stayed && hover ? hover.since : isAt(rect) ? performance.now() : -Infinity };
    }
    refreshMode();
    hoverTimer = setInterval(() => {
      if (alive()) refreshMode();
    }, 5000);
  }
  on(['pointerover', 'focusin'], hovering);

  // --- Deciding ---

  /** A button we would use, if Verenu can dictate. */
  const isForUs = (/** @type {Element} */ button) => {
    const movedUnderPointer = hover && performance.now() - hover.since < 500;
    return mode !== 'off' && !movedUnderPointer && detect.isVisible(button) && Boolean(boxes.boxFor(button));
  };

  /**
   * One press, from pointerdown or keydown to click. What we decide at its
   * first event holds to the end, so the site sees all of it or none.
   * `problem`: the button stays the site's because of this, and the user is told.
   * `held`: what it started, if it was held for a moment and is not over yet.
   * @type {{button: Element | null, rect: DOMRect | null, taken: boolean, at: number, problem?: string, since?: number, held?: Dictation | null, acted?: boolean, down?: boolean} | null}
   */
  let press = null;
  let holdTimer = 0;
  /** Held this long, a press starts at once and not when it is let go. */
  const HOLD_MS = 250;
  /** Held this long, letting go stops. Anything shorter is a click. */
  const TALK_MS = 500;
  function hold() {
    clearTimeout(holdTimer);
    const mine = press;
    if (!mine?.taken || !mine.button) return;
    mine.since = performance.now();
    mine.down = true;
    holdTimer = setTimeout(() => {
      if (press !== mine || !mine.button || !alive()) return;
      const running = dictation;
      mine.acted = true;
      activate(mine.button);
      if (!running) mine.held = dictation;
    }, HOLD_MS);
  }
  /** The end of a press. @returns {boolean} whether holding it already did what it was for */
  function letGo() {
    clearTimeout(holdTimer);
    const { held, since = 0, acted = false } = press ?? {};
    if (press) Object.assign(press, { held: null, down: false });
    // Not after a question: the user had to let go to answer it.
    if (held && held === dictation && !held.asking && performance.now() - since >= TALK_MS) stop(true);
    return acted;
  }

  /** @param {Event} event */
  function begin(event) {
    const at = performance.now();
    const button = buttonOf(event) ?? sameButton(event);
    let wanted = false;
    try {
      wanted = Boolean(button && (dictation || (isForUs(button) && isDeliberate(button, event))));
    } catch {}
    // On a site that is on, a press can come before Verenu answered. `start` gives it back if Verenu cannot.
    const known = at - stateAt < STATE_MAX_AGE && state;
    const taken = wanted && Boolean(dictation || known === 'ready' || (!known && mode === 'on'));
    press = { button, rect: button?.getBoundingClientRect() ?? null, taken, at, problem: wanted && !taken && known ? known : '' };
  }
  /** The site gets the press as it is. We only say why Verenu did not take it. */
  function explain() {
    if (!press?.problem || !press.button) return;
    const { button, problem, rect } = press;
    press.problem = '';
    say(problem, () => (button.isConnected ? button.getBoundingClientRect() : /** @type {DOMRect} */ (rect)));
  }
  /** The user chose this button, and the page did not put it under their finger. @param {Element} button @param {Event} event */
  function isDeliberate(button, event) {
    if (event.type === 'keydown') return tabbedTo === button;
    if (!(event instanceof MouseEvent) || !(event.detail + event.clientX + event.clientY)) return true;
    if (event.type === 'pointerdown' && !hover && button.getRootNode() === document) return false;
    return detect.isOnTop(button, event.clientX, event.clientY, /** @type {any} */ (event).pointerType === 'touch');
  }
  /** While we record, the site may relabel the button we started from. @param {Event} event */
  const sameButton = (event) => (dictation && event.composedPath().includes(dictation.button) ? dictation.button : null);

  /** @param {Event} event */
  function swallow(event) {
    event.stopImmediatePropagation();
    // Not on pointerdown and touchstart: that would also stop the click.
    if (/^(mouse|click|dblclick|contextmenu|key)/.test(event.type)) event.preventDefault();
  }

  on(['pointerdown'], (e) => {
    letGo();
    if (e.isPrimary && e.button === 0) begin(e);
    else press = null;
    if (!press?.taken) return;
    swallow(e);
    hold();
  });
  on(['pointerup'], (e) => {
    if (press) press.at = performance.now();
    if (!press?.taken || !press.button || !press.rect) return;
    swallow(e);
    if (letGo()) return;
    // Act here and not on click: pages that rebuild all the time replace the
    // button mid-press, and then there is no click.
    const { left, right, top, bottom } = press.rect;
    if (e.clientX >= left && e.clientX <= right && e.clientY >= top && e.clientY <= bottom) activate(press.button);
  });
  on(['mousedown', 'mouseup', 'touchstart', 'touchend', 'dblclick'], (e) => {
    if (press?.taken) swallow(e);
  });
  // A finger that holds the button asks for a menu. Any other menu is not part of the press.
  on(['contextmenu'], (e) => {
    if (press?.taken && press.down) swallow(e);
  });
  on(['pointercancel'], () => {
    letGo();
    press = null;
  });
  on(['click'], (e) => {
    // Assistive technology clicks without pressing. A click that follows a
    // press on something else (a label, say) is not the user choosing this button.
    if (!press || performance.now() - press.at > 1000) {
      begin(e);
      // A mouse click without a press, or one that a label may have passed on.
      if (press?.taken && (e.detail || /** @type {any} */ (press.button).labels?.length)) press.taken = false;
      if (press?.taken && press.button) activate(press.button);
    }
    if (press?.taken) swallow(e);
    else explain();
  });
  on(['keydown'], (e) => {
    cancelOnEscape(e);
    if (e.key !== 'Enter' && e.key !== ' ') return;
    if (!e.repeat) {
      begin(e);
      if (press?.taken && press.button) activate(press.button);
    }
    if (press?.taken) swallow(e);
  });
  on(['keypress', 'keyup'], (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    if (press) press.at = performance.now();
    if (press?.taken) swallow(e);
  });

  /** @param {KeyboardEvent} e */
  function cancelOnEscape(e) {
    if (e.key !== 'Escape' || !dictation) return;
    swallow(e);
    end();
  }
  /** Frames inside this page that can hold the caret while we record. @type {WeakSet<Window>} */
  const framesWithEscape = new WeakSet([window]);

  // --- Dictating ---

  /** Only what Verenu's own pill cannot say. @type {Record<string, string>} */
  const MESSAGES = {
    not_installed: 'Verenu does not know this extension yet. Open the extension and choose Connect.',
    not_running: 'Verenu is closed. Open it and try again.',
    not_connected: 'Verenu is not connected. Open the extension and choose Connect.',
    revoked: 'Verenu no longer allows this browser. Open the extension and choose Connect.',
    timeout: 'Verenu did not answer. Check that it is open.',
    busy: 'Verenu is already recording.',
    not_ready: 'Verenu is not ready to dictate. Open Verenu to finish setup.',
    lost: 'Verenu closed before it was done. Please dictate again.',
    client_gone: 'Verenu lost contact with the browser and stopped recording.',
    failed: 'Something went wrong in Verenu.',
  };
  /** The user did these, or Verenu's own pill says them. */
  const SILENT = ['cancelled_by_user', 'cancelled_by_app', 'declined', 'no_speech', 'too_short', 'too_quiet', 'transcription_failed', 'capture_failed'];

  /** @param {Element} button */
  function activate(button) {
    if (dictation) stop();
    else start(button);
  }

  /** @param {Element} button */
  function start(button) {
    const box = boxes.boxFor(button);
    const rect = button.getBoundingClientRect();
    if (!box) return replay(button, rect);
    let last = rect;
    /** Above the box as well as the button, so that a message does not hide the text. */
    const anchor = () => {
      const near = button.isConnected ? button.getBoundingClientRect() : last;
      last = near;
      const area = boxes.frameOf(box);
      if (!area.isConnected || (area.ownerDocument !== document && boxes.topDocument() !== document)) return near;
      const over = boxes.rectOf(area);
      if (over.height > innerHeight / 2) return near;
      const top = Math.min(near.top, over.top);
      return new DOMRect(near.left, top, near.width, Math.max(near.bottom, over.bottom) - top);
    };
    /** @type {chrome.runtime.Port} */
    let port;
    try {
      port = chrome.runtime.connect({ name: 'dictation' });
    } catch {
      return replay(button, rect);
    }
    indicator.hide();
    const frame = box.ownerDocument.defaultView;
    if (frame && !framesWithEscape.has(frame)) {
      framesWithEscape.add(frame);
      on(['keydown'], cancelOnEscape, frame);
    }
    // A page that writes itself anew (`document.open`) takes our listeners away, and with them the click and Escape that end it.
    const root = document.documentElement;
    const watch = setInterval(() => document.documentElement === root || end(), 200);
    const mine = /** @type {Dictation} */ (dictation = { phase: 'starting', button, box: boxes.remember(box, button), anchor, port, watch });

    /** @param {string} code */
    const fail = (code) => {
      if (dictation !== mine) return;
      const started = mine.phase !== 'starting';
      end();
      // Nothing was recorded yet, so the site's own dictation can still do it.
      if (!started) replay(button, rect);
      // Once it records, Verenu's pill also says what went wrong inside Verenu.
      if (!SILENT.includes(code) && !(started && code === 'internal')) say(code in MESSAGES ? code : 'failed', anchor);
    };
    port.onMessage.addListener((/** @type {any} */ message) => {
      if (dictation !== mine) return;
      if (message.state === 'done') message.text.trim() ? finish(mine, message.text) : fail('no_speech');
      else if (message.state === 'asking') mine.asking = true;
      else if (message.state === 'recording' || message.state === 'processing') {
        // Let go before Verenu answered: it is about to stop.
        if (mine.phase !== 'processing') mine.phase = message.state;
      }
      else fail(message.code);
    });
    port.onDisconnect.addListener(() => {
      void chrome.runtime?.lastError;
      fail('lost');
    });
  }

  /** @param {boolean} [early] also before Verenu answered. Without it, that is the second half of a double click. */
  function stop(early = false) {
    if (!dictation || !(dictation.phase === 'recording' || (early && dictation.phase === 'starting'))) return;
    dictation.phase = 'processing';
    dictation.port.postMessage({ type: 'stop' });
  }

  /** Closing the port cancels whatever is still running. */
  function end() {
    clearInterval(dictation?.watch);
    dictation?.port.disconnect();
    dictation = null;
    indicator.hide();
    refreshMode(0);
  }
  on(['pagehide'], () => dictation && end());

  /** @param {Dictation} d @param {string} text */
  async function finish(d, text) {
    end();
    let complete = false;
    try {
      const box = d.box.current();
      complete = Boolean(box) && await V.insert.insert(/** @type {HTMLElement} */ (box), text, d.box.range);
    } catch {}
    if (complete) return;
    indicator.show({
      anchor: d.anchor, text: 'Not all of the text reached the box.',
      actions: [['Copy text', () => {
        if (copy(text)) indicator.hide();
      }], ['Close', indicator.hide]],
    });
  }

  /** Copies without showing the page the text. @param {string} text @returns {boolean} whether the page let us */
  function copy(text) {
    let copied = false;
    const once = new AbortController();
    window.addEventListener('copy', (event) => {
      copied = true;
      event.clipboardData?.setData('text/plain', text);
      event.preventDefault();
      event.stopImmediatePropagation();
    }, { capture: true, signal: once.signal });
    document.execCommand('copy');
    once.abort();
    return copied;
  }

  let messageTimer = 0;
  /** @param {string} code @param {() => DOMRect} anchor */
  function say(code, anchor) {
    clearTimeout(messageTimer);
    indicator.show({ anchor, text: MESSAGES[code], actions: [['Close', indicator.hide]] });
    messageTimer = setTimeout(() => dictation || indicator.hide(), 6000);
  }

  /** Gives the site the press we took. @param {Element} button @param {DOMRect} rect */
  function replay(button, rect) {
    const x = rect.x + rect.width / 2;
    const y = rect.y + rect.height / 2;
    const target = button.isConnected ? detect.buttonFrom(button) === button && button : detect.buttonFrom(detect.deepestAt(document.elementFromPoint(x, y), x, y));
    if (!target) return;
    const init = { bubbles: true, cancelable: true, composed: true, view: window, clientX: x, clientY: y, detail: 1 };
    const pointerInit = { ...init, pointerId: 1, pointerType: 'mouse', isPrimary: true };
    target.dispatchEvent(new PointerEvent('pointerdown', { ...pointerInit, buttons: 1 }));
    target.dispatchEvent(new MouseEvent('mousedown', { ...init, buttons: 1 }));
    target.dispatchEvent(new PointerEvent('pointerup', pointerInit));
    target.dispatchEvent(new MouseEvent('mouseup', init));
    target.dispatchEvent(new PointerEvent('click', pointerInit));
  }

  /** For the tests. */
  V.phase = () => dictation?.phase ?? '';

  chrome.runtime.onMessage.addListener((message, sender) => {
    if (sender.id !== chrome.runtime.id || message.type !== 'changed') return;
    const wasUsed = decidedAt > -Infinity;
    mode = 'off';
    state = '';
    decidedAt = askedAt = stateAt = -Infinity;
    if (wasUsed) refreshMode(0, true);
  });
})();
