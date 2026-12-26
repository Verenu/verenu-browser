// Puts text in a box the way typing or pasting would, so that the page's
// editor updates its own state, and checks that it arrived.
(() => {
  const { selectionOf, rangeIn, frameOf } = globalThis.verenu.boxes;
  const { parent } = globalThis.verenu.detect;

  const NO_SPACES = /[\p{scx=Han}\p{scx=Hiragana}\p{scx=Katakana}\p{scx=Thai}\p{scx=Lao}\p{scx=Khmer}\p{scx=Myanmar}]/u;

  /**
   * Adds a space at either end only when words would run together.
   * @param {string} text @param {string} before the character left of the caret @param {string} after the one right of it
   */
  function spaced(text, before, after) {
    const first = [...text][0] ?? '';
    const last = [...text].at(-1) ?? '';
    const lead = before && !/[\s([{<"'“‘«¿¡/@#$-]/u.test(before) && !/[\s.,;:!?%)\]}»”’…、。]/u.test(first)
      && !NO_SPACES.test(before) && !NO_SPACES.test(first);
    const trail = /[\p{L}\p{N}]/u.test(after) && !/\s/u.test(last) && !NO_SPACES.test(after) && !NO_SPACES.test(last);
    return (lead ? ' ' : '') + text + (trail ? ' ' : '');
  }

  /** @param {Element} box @returns {box is HTMLInputElement | HTMLTextAreaElement} */
  const isField = (box) => box.localName === 'input' || box.localName === 'textarea';

  /** The characters around the caret. @param {HTMLElement} box @returns {[string, string]} */
  function around(box) {
    const frame = frameOf(box);
    if (frame !== box) return aroundDrawnCaret(frame);
    if (isField(box)) {
      if (box.selectionStart === null || box.selectionEnd === null) return ['', ''];
      return [[...box.value.slice(0, box.selectionStart)].at(-1) ?? '', [...box.value.slice(box.selectionEnd)][0] ?? ''];
    }
    const range = rangeIn(box);
    if (!range) return ['', ''];
    let block = /** @type {Element} */ (range.startContainer.nodeType === Node.ELEMENT_NODE ? range.startContainer : range.startContainer.parentElement);
    while (block !== box && getComputedStyle(block).display.startsWith('inline')) block = /** @type {Element} */ (parent(block));
    const side = (/** @type {boolean} */ start) => {
      const part = box.ownerDocument.createRange();
      part.selectNodeContents(block);
      if (start) part.setEnd(range.startContainer, range.startOffset);
      else part.setStart(range.endContainer, range.endOffset);
      // A line break next to the caret means there is nothing beside it.
      const line = part.cloneContents();
      for (const br of line.querySelectorAll('br')) br.replaceWith('\n');
      return [...(line.textContent ?? '').replace(/\p{Cf}/gu, '')].at(start ? -1 : 0) ?? '';
    };
    return [side(true), side(false)];
  }

  /** For editors that draw their own caret. @param {Element} frame @returns {[string, string]} */
  function aroundDrawnCaret(frame) {
    const caret = frame.querySelector('.CodeMirror-cursor, .cursor, .ace_cursor')?.getBoundingClientRect();
    if (!caret) return ['', ''];
    const middle = caret.top + caret.height / 2;
    const onRow = (/** @type {DOMRect} */ r) => r.top <= middle && r.bottom >= middle;
    let before = '';
    let after = '';
    // By measuring, because lines may ignore the pointer and so caretRangeFromPoint.
    for (const line of frame.querySelectorAll('.CodeMirror-line, .view-line, .ace_line')) {
      if (!onRow(line.getBoundingClientRect())) continue;
      const texts = frame.ownerDocument.createTreeWalker(line, NodeFilter.SHOW_TEXT);
      for (let node = /** @type {Text | null} */ (texts.nextNode()); node; node = /** @type {Text | null} */ (texts.nextNode())) {
        let offset = 0;
        for (const letter of node.data) {
          const range = frame.ownerDocument.createRange();
          range.setStart(node, offset);
          range.setEnd(node, offset += letter.length);
          const at = range.getBoundingClientRect();
          if (!at.width || !onRow(at)) continue;
          if (Math.abs(at.right - caret.left) < 3) before = letter;
          if (Math.abs(at.left - caret.left) < 3) after = letter;
        }
      }
    }
    return [before, after];
  }

  /** @param {HTMLElement} box */
  const contentOf = (box) => {
    const frame = frameOf(box);
    return frame === box && isField(box) ? box.value : /** @type {HTMLElement} */ (frame).innerText;
  };

  /** Letters and digits only, since editors may change quotes, dashes and spaces. @param {string} s */
  const essence = (s) => s.replace(/[^\p{L}\p{N}]/gu, '').toLowerCase() || s.replace(/[\s\p{Cf}]/gu, '');
  /** How often a box shows the end of the text. Long documents only draw the part around the caret. @param {string} content @param {string} text */
  const count = (content, text) => essence(content).split(essence(text).slice(-40)).length;

  /**
   * Waits for the page to settle, then says what it did with the text.
   * @param {HTMLElement} box @param {string} before @param {string} text
   * @returns {Promise<'landed' | 'changed' | 'unchanged'>}
   */
  async function outcome(box, before, text) {
    /** @type {'landed' | 'changed' | 'unchanged'} */
    let result = 'unchanged';
    for (let i = 0; i < 15; i++) {
      await new Promise((done) => setTimeout(done, 20));
      const now = contentOf(box);
      result = count(now, text) > count(before, text) ? 'landed' : now !== before ? 'changed' : 'unchanged';
      // Look twice: a framework may undo the change when it renders.
      if (result === 'landed' && i > 1) break;
    }
    return result;
  }

  // Each method returns true if the page took charge of it.

  /** @param {HTMLElement} box @param {string} text */
  function type(box, text) {
    box.ownerDocument.execCommand('insertText', false, text);
    return false;
  }

  /** @param {HTMLElement} box @param {string} text */
  function paste(box, text) {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', text);
    // Without a list of files, here one with only a comment, Monaco reads the clipboard to look for one, and Chrome asks the user to allow it.
    if (box.closest('.monaco-editor')) clipboardData.setData('text/uri-list', '#');
    const at = rangeIn(box)?.startContainer;
    const target = at?.nodeType === Node.ELEMENT_NODE ? at : at?.parentElement ?? box;
    return !target.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true, composed: true }));
  }

  /** @param {HTMLElement} box @param {string} text */
  function setValue(box, text) {
    const field = /** @type {HTMLInputElement} */ (box);
    const { selectionStart: start, selectionEnd: end, maxLength } = field;
    // Number and email inputs hide the caret, and wipe themselves when the text does not fit the type.
    if (start === null || end === null) return false;
    const value = field.value.slice(0, start) + text + field.value.slice(end);
    field.value = maxLength < 0 ? value : value.slice(0, maxLength);
    field.setSelectionRange(start + text.length, start + text.length);
    field.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, inputType: 'insertText', data: text }));
    return false;
  }

  // Slate looks at the caret at most every 100 ms.
  const settle = () => new Promise((done) => setTimeout(done, 120));

  /** @param {HTMLElement} box @param {Range | null} saved */
  async function focus(box, saved) {
    const hadCaret = Boolean(rangeIn(box));
    if (globalThis.verenu.boxes.focused() !== box) {
      box.focus({ preventScroll: true });
      // An editor that gets the focus puts its own caret somewhere, a moment later.
      if (!isField(box) || frameOf(box) !== box) await settle();
    }
    if (isField(box) || frameOf(box) !== box || hadCaret) return;
    const range = saved?.startContainer.isConnected && box.contains(saved.commonAncestorContainer) ? saved : null;
    const selection = selectionOf(box);
    if (range) selection?.setBaseAndExtent(range.startContainer, range.startOffset, range.endContainer, range.endOffset);
    else {
      const last = lastText(box);
      if (last) selection?.setPosition(last, last.data.length);
      else {
        selection?.selectAllChildren(box);
        selection?.collapseToEnd();
      }
    }
    await settle();
  }

  /** The last text the user can edit. @param {HTMLElement} box */
  function lastText(box) {
    const texts = box.ownerDocument.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    let last = null;
    for (let node = /** @type {Text | null} */ (texts.nextNode()); node; node = /** @type {Text | null} */ (texts.nextNode())) {
      if (node.parentElement?.isContentEditable && node.parentElement.checkVisibility()) last = node;
    }
    return last;
  }

  // Chat sites turn a long paste into an attached file.
  const LONGEST_PASTE = 1500;
  /** @param {string} text @returns {string[]} */
  const pieces = (text) => text.match(new RegExp(`[^]{1,${LONGEST_PASTE}}(?=\\s|$)|[^]{1,${LONGEST_PASTE}}`, 'gu')) ?? [];

  /**
   * Every rich editor we tested (see docs/RESULTS.md) handles a paste
   * correctly, while `insertText` can change the page without the editor
   * noticing, or turn a new line into Enter, which sends a chat message. So
   * rich boxes get a paste, and `insertText` only if the page ignored it.
   * @param {HTMLElement} box @param {string} text @returns {Promise<boolean>}
   */
  async function place(box, text) {
    const drawn = frameOf(box) !== box;
    for (const method of isField(box) && !drawn ? [type, setValue] : [paste, type]) {
      const before = contentOf(box);
      const taken = method(box, text);
      const result = await outcome(box, before, text);
      // If the page took it, trying another way could insert it twice.
      if (result !== 'unchanged' || taken) return result === 'landed' || (drawn && taken && result === 'changed');
    }
    return false;
  }

  // BlockNote reads a plain paste as Markdown and drops the spaces around it. So
  // does Plate, but a typed space leaves its caret inside the next word.
  const TRIMS_PASTE = '.bn-editor';
  /** @param {HTMLElement} box @param {string} text */
  async function insertTrimmed(box, text) {
    for (const piece of pieces(text)) {
      if (/^\s/.test(piece)) {
        type(box, ' ');
        await settle();
      }
      if (!await place(box, piece.trim())) return false;
    }
    if (text.endsWith(' ')) {
      await settle();
      type(box, ' ');
      await settle();
    }
    return true;
  }

  /**
   * @param {HTMLElement} box @param {string} text @param {Range | null} saved where the caret was
   * @returns {Promise<boolean>} whether all of the text is in the box
   */
  async function insert(box, text, saved) {
    await focus(box, saved);
    if (box.localName === 'input') text = text.replace(/\s*\n\s*/g, ' ');
    text = spaced(text, ...around(box));
    if (box.matches(TRIMS_PASTE)) return insertTrimmed(box, text);
    for (const piece of isField(box) && frameOf(box) === box ? [text] : pieces(text)) {
      if (!await place(box, piece)) return false;
    }
    return true;
  }

  globalThis.verenu.insert = { insert, spaced, pieces };
})();
