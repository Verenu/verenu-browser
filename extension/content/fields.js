// Which fields are for running text. Our own microphone only goes there.
(() => {
  // Any other autocomplete value names one short thing: a name, a card, a code.
  const FREE_AUTOCOMPLETE = ['', 'on', 'off', 'false', 'nope', 'none'];
  const SHORT_INPUT_MODES = ['none', 'numeric', 'decimal', 'tel', 'email', 'url'];
  // In a name, id or label. Beats everything below.
  const SINGLE_PURPOSE = new RegExp([
    'passw', 'passphrase', 'passcode', 'secret', '\\bpin\\b', '\\botp\\b', '\\b(2|m)fa\\b', 'one time', 'verif', 'captcha', '\\btoken\\b', 'api key',
    'card', 'credit', '\\bcv[vc]\\d?\\b', '\\bcsc\\b', 'expir', '\\biban\\b', '\\bbic\\b', '\\bssn\\b', 'social security', 'account number', 'routing',
    'e ?mail', 'phone', 'mobile', '\\btel\\b', 'user ?name', 'login', 'first name', 'last name', 'full name', 'surname',
    'zip', 'postal', 'postcode', '\\baddress\\b', '\\bcity\\b', 'birth', '\\bdate\\b', '\\bamount\\b', 'quantity', '\\bqty\\b', 'coupon', 'promo',
    'kennwort', 'passwort', 'telefon', 'postleitzahl', '\\bplz\\b', 'mot de passe', 'code postal', 'contrase', 'correo', 'senha',
    'пароль', 'телефон', 'почт', '密码', '密碼', '验证码', '驗證碼', 'パスワード', '비밀번호',
  ].join('|'));
  // A one-line field has to say that it takes words.
  const SEARCH = new RegExp('search|\\bquery\\b|^q$|\\bsuch|recherch|\\bbusca|pesquis|\\bcerca|zoek|szuk|поиск|пошук|検索|搜索|搜尋|검색|بحث|חיפוש');
  const TALK = new RegExp([
    '\\bask\\b', 'prompt', 'message', '\\bchat', 'comment', 'reply', 'subject', '\\btitle\\b', 'descri', '\\bnotes?\\b', 'question', 'feedback', 'review',
    'nachricht', 'kommentar', 'betreff', 'mensaje', 'mensagem', 'messaggio', 'pregunta', 'сообщен', 'коммент', 'メッセージ', 'コメント', '消息', '评论', '메시지', '댓글',
  ].join('|'));

  /** Lowercase, with camelCase and separators split into words. @param {string} s */
  const words = (s) => s.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().replace(/[-_.:[\]\s]+/g, ' ').trim();

  /** Pure, so it can be unit tested. @param {FieldFacts} facts */
  function takesText({ line, type = '', autocomplete = '', inputMode = '', maxLength = -1, role = '', names = [] }) {
    if (!FREE_AUTOCOMPLETE.includes(autocomplete.trim().toLowerCase())) return false;
    if (SHORT_INPUT_MODES.includes(inputMode.toLowerCase()) || (maxLength >= 0 && maxLength < 40)) return false;
    if (names.some((name) => SINGLE_PURPOSE.test(words(name)))) return false;
    if (!line) return true;
    if (type !== 'text' && type !== 'search') return false;
    return isSearch({ type, role, names }) || names.some((name) => TALK.test(words(name)));
  }
  /** @param {Pick<FieldFacts, 'type' | 'role' | 'names'>} facts */
  const isSearch = ({ type, role, names = [] }) => type === 'search' || role === 'searchbox' || names.some((name) => SEARCH.test(words(name)));

  /** @param {HTMLElement} box @returns {FieldFacts} */
  function factsOf(box) {
    const input = /** @type {HTMLInputElement} */ (box);
    const line = box.localName === 'input';
    const get = (/** @type {string} */ name) => box.getAttribute(name) ?? '';
    const root = /** @type {Document | ShadowRoot} */ (box.getRootNode());
    const labelledBy = get('aria-labelledby').split(/\s+/).map((id) => (id && root.getElementById?.(id)?.textContent) || '');
    const names = [get('name'), box.id, get('aria-label'), ...labelledBy, ...[...(input.labels ?? [])].map((l) => l.textContent ?? '')];
    // In a large field the placeholder can be a sentence about anything.
    if (line) names.push(input.placeholder);
    return {
      line, type: input.type, autocomplete: get('autocomplete'), inputMode: get('inputmode'), maxLength: Number(get('maxlength') || -1),
      role: get('role'), names: names.filter((name) => name && name.length < 200),
    };
  }

  /** May our own microphone sit at this box? @param {HTMLElement} box */
  function wantsMic(box) {
    const { width, height } = globalThis.verenu.boxes.frameOf(box).getBoundingClientRect();
    // Hidden characters, for example a one-time code in a plain field.
    if (/** @type {any} */ (getComputedStyle(box)).webkitTextSecurity !== 'none') return false;
    return width >= 120 && height >= 16 && takesText(factsOf(box));
  }

  /** A small field in an editor's toolbar, such as the font size. @param {HTMLElement} box */
  const isToolbarField = (box) => box.localName === 'input' && box.getBoundingClientRect().width < 160 && !isSearch(factsOf(box));

  globalThis.verenu.fields = { takesText, wantsMic, isToolbarField };
})();
