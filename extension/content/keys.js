// The shortcut. The popup uses this file too, to record a new one.
(() => {
  globalThis.verenu ??= /** @type {any} */ ({});

  /** @param {KeyboardEvent} e @returns {Shortcut} */
  const from = (e) => ({ code: e.code, ctrl: e.ctrlKey, alt: e.altKey, shift: e.shiftKey, meta: e.metaKey });

  /** AltGr counts as Ctrl+Alt on Windows, but it is there to type letters. @param {Shortcut | null} shortcut @param {KeyboardEvent} e */
  function matches(shortcut, e) {
    if (!shortcut || !e.code || e.getModifierState('AltGraph')) return false;
    const now = from(e);
    return /** @type {Array<keyof Shortcut>} */ (['code', 'ctrl', 'alt', 'shift', 'meta']).every((k) => now[k] === shortcut[k]);
  }

  /** Two modifiers and a key, or a function key: anything less is likely to be taken, or to type. @param {KeyboardEvent} e */
  function isAllowed(e) {
    const { code, ctrl, alt, shift, meta } = from(e);
    if (!code || /^(Control|Alt|Shift|Meta|OS|Escape|Tab|Enter|Unidentified)/.test(code) || e.getModifierState('AltGraph')) return false;
    if (/^F\d+$/.test(code)) return true;
    return Number(ctrl) + Number(alt) + Number(shift) + Number(meta) >= 2 && (ctrl || alt || meta);
  }

  /** @param {Shortcut} shortcut @param {string} [key] what the key types on this keyboard */
  function label({ code, ctrl, alt, shift, meta }, key) {
    const name = key?.trim().toUpperCase() || code.replace(/^(Key|Digit)/, '').replace(/([a-z])([A-Z])/g, '$1 $2');
    return [ctrl && 'Ctrl', alt && 'Alt', shift && 'Shift', meta && 'Super', name].filter(Boolean).join('+');
  }

  globalThis.verenu.keys = { from, matches, isAllowed, label };
})();
