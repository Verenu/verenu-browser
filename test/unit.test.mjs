import assert from 'node:assert/strict';
import { test } from 'node:test';

// The content scripts are classic scripts that share one global. These parts need no page.
for (const name of ['rules', 'detect', 'fields', 'boxes', 'insert', 'keys']) await import(`../extension/content/${name}.js`);
const { detect: { judge }, fields: { takesText }, insert: { spaced, pieces }, keys, rules } = globalThis.verenu;

const icon = true;
/** @type {Array<[string, any]>} */
const OURS = [
  ['English', { label: 'Dictate' }],
  ['with a shortcut', { label: 'Dictation (Ctrl+Shift+D)', icon }],
  ['search by voice', { label: 'Search by voice', icon }],
  ['YouTube', { label: 'Search with your voice' }],
  ['German', { label: 'Spracheingabe starten' }],
  ['French', { label: 'Saisie vocale' }],
  ['French with accents', { label: 'Dictée vocale' }],
  ['Spanish', { label: 'Búsqueda por voz' }],
  ['Portuguese', { label: 'Pesquisa por voz' }],
  ['Italian', { label: 'Dettatura' }],
  ['Dutch', { label: 'Dicteren' }],
  ['Polish', { label: 'Wprowadzanie głosowe' }],
  ['Turkish capital İ', { label: 'SESLİ ARAMA YAP' }],
  ['Russian', { label: 'Голосовой ввод' }],
  ['Ukrainian', { label: 'Голосове введення' }],
  ['Greek', { label: 'Φωνητική αναζήτηση' }],
  ['Arabic', { label: 'البحث الصوتي' }],
  ['Hebrew', { label: 'חיפוש קולי' }],
  ['Hindi', { label: 'बोलकर खोजें' }],
  ['Thai', { label: 'ค้นหาด้วยเสียง' }],
  ['Vietnamese', { label: 'Tìm kiếm bằng giọng nói' }],
  ['Japanese', { label: '音声で検索' }],
  ['Chinese', { label: '语音输入' }],
  ['Korean', { label: '음성 검색' }],
  ['microphone name only', { label: 'Microphone' }],
  ['Mikrofon with a drawing', { label: 'Mikrofon', icon }],
  ['drawing only', { label: '', icon }],
  ['class only', { label: '', ids: 'btn fa-microphone' }],
  ['camelCase test id, foreign name', { label: 'Lipsesc', ids: 'composerSpeechToTextButton' }],
  ['dictation switch', { label: 'Dictate', toggle: true }],
  ['dictation next to a camera button', { label: 'Voice typing', inCall: true }],
  ['name and text', { label: 'Start dictation', text: 'Start' }],
  ['a toggle named for both ends', { label: 'Start / stop', ids: 'mic' }],
  ['"Start" with a microphone class', { label: 'Start', text: 'Start', ids: 'btn-mic btn' }],
  ['Jodit', { label: 'Speech Recognize' }],
  ['held to record', { label: 'Press and hold to record' }],
  ['the same as a switch', { label: 'Press and hold to record', toggle: true, ids: 'record-button' }],
  ['the same in Chinese', { label: '按住以录音' }],
  ['the same in Korean', { label: '길게 눌러 녹음' }],
];
/** @type {Array<[string, any]>} */
const NOT_OURS = [
  ['mute', { label: 'Mute microphone', icon }],
  ['German mute', { label: 'Mikrofon stummschalten', icon }],
  ['French mute', { label: 'Couper le micro', icon }],
  ['Japanese mute', { label: 'マイクをミュート', icon }],
  ['permission', { label: 'Allow microphone access', icon }],
  ['device menu', { label: 'Microphone settings', icon }],
  ['voice message', { label: 'Record voice message', icon }],
  ['Spanish voice message', { label: 'Grabar mensaje de voz', icon }],
  ['Chinese voice message', { label: '发送语音消息', icon }],
  ['voice mode', { label: 'Use voice mode', icon }],
  ['live', { label: 'Start Live conversation', icon }],
  ['call', { label: 'Start a voice call', icon }],
  ['music', { label: 'Identify song', icon }],
  ['read aloud', { label: 'Read aloud' }],
  ['ends site dictation', { label: 'Stop dictation', icon }],
  ['German end', { label: 'Diktat beenden', icon }],
  ['switch', { label: 'Microphone', icon, toggle: true }],
  ['in a call', { label: 'Microphone', icon, inCall: true }],
  ['muted drawing', { label: '', ids: 'mic-off', icon }],
  ['voice mode test id', { label: '', ids: 'composer-voice-mode-button', icon }],
  ['unrelated name, microphone drawing', { label: 'Podcasts', icon }],
  ['Microsoft', { label: 'Microsoft' }],
  ['micro word', { label: 'Micropayments' }],
  ['addict', { label: 'Addictive games' }],
  ['visible text says otherwise', { label: 'Dictate', text: 'Play video' }],
  ['nothing', { label: '' }],
  ['"Clear" with a label about dictation', { label: 'Clear Dictation Notepad', text: 'Clear' }],
  ['the same without text', { label: 'Clear dictation' }],
  ['what to do with dictated text', { label: 'Accept dictated text' }],
  ['"Start" of something else', { label: 'Start', text: 'Start' }],
  ['microphone test', { label: 'Test my mic', text: 'Test my mic' }],
  ['permission in a sentence', { label: 'Click here to allow access to microphone identifiers' }],
  ['many words and a microphone', { label: 'This guest hears your mic' }],
  ['copy an icon', { label: 'Copy URL for microphone icon' }],
  ['question', { label: 'Can I use voice to text?', text: 'Can I use voice to text?' }],
  ['Claude, voice call', { label: 'Talk with Claude', icon }],
  ['Claude, voice call by its icon name', { label: 'Use voice mode', ids: 'waveform' }],
  ...['Record', 'Record screen', 'Start recording', 'Record audio', 'Hold to record a voice message', 'Press and hold to record video', 'Hold to record your screen',
    'Hold to talk', 'Push to talk', 'Voice memo', 'Record macro', 'Hold to record audio clip', 'Press and hold to record, release to send'].map((label) => /** @type {[string, any]} */ ([label, { label, icon }])),
  ['hold to record, with a word to read', { label: 'Hold to record', text: 'Record' }],
  ['hold to record in a call', { label: 'Hold to record', inCall: true }],
  ['hold to record, a voice message by its id', { label: 'Hold to record', ids: 'voice-message-button' }],
  ['speech bubble', { label: '', ids: 'mw-ui-icon-speechBubbles' }],
];
test('dictation buttons are recognized', () => {
  for (const [name, facts] of OURS) assert.equal(judge(facts), true, name);
});
test('other microphone buttons are left alone', () => {
  for (const [name, facts] of NOT_OURS) assert.equal(judge(facts), false, name);
});
test('every phrase that means dictation wins on its own', () => {
  assert.deepEqual(rules.DICTATE.filter((phrase) => !judge({ label: phrase })), []);
});

test('spaces are added only between words', () => {
  /** @type {Array<[string, string, string, string]>} */
  const cases = [
    ['Hi there', '', '', 'Hi there'],
    ['there', 'i', '', ' there'],
    ['there', ' ', '', 'there'],
    ['there', '\n', '', 'there'],
    ['there', '\u00a0', '', 'there'],
    ['there', '(', ')', 'there'],
    ['there', '“', '”', 'there'],
    ['there', '.', '', ' there'],
    ['there', '', 'x', 'there '],
    ['there', 'a', 'b', ' there '],
    ['there', 'a', '.', ' there'],
    [', and', 'a', '', ', and'],
    ['there ', '', 'x', 'there '],
    ['日本', '東', '京', '日本'],
    ['hello', '東', '京', 'hello'],
    ['안녕', '요', '', ' 안녕'],
    ['שלום', 'א', 'ב', ' שלום '],
    ['👋 hi', 'a', '', ' 👋 hi'],
  ];
  for (const [text, before, after, want] of cases) assert.equal(spaced(text, before, after), want, JSON.stringify([text, before, after]));
});

test('long text is split without losing anything', () => {
  for (const text of ['short', 'word '.repeat(2000), 'x'.repeat(5000), 'a👋'.repeat(2001), 'line\n'.repeat(900), '👋'.repeat(2000)]) {
    assert.equal(pieces(text).join(''), text);
    assert.ok(pieces(text).every((p) => [...p].length <= 1500));
  }
});

test('our microphone: only where running text goes', () => {
  const line = { line: true, type: 'text' };
  for (const facts of [{ line: false }, { ...line, type: 'search' }, { ...line, names: ['q'] }, { ...line, names: ['searchQuery'] }, { ...line, names: ['Write a comment'] }, { ...line, names: ['Поиск'] }]) {
    assert.equal(takesText(facts), true, JSON.stringify(facts));
  }
  for (const facts of [
    line, { ...line, type: 'password', names: ['search'] }, { ...line, names: ['message'], maxLength: 8 }, { line: false, autocomplete: 'cc-number' },
    { line: false, inputMode: 'numeric' }, { ...line, names: ['search', 'cardNumber'] }, { ...line, names: ['smsOtp'] }, { ...line, names: ['Ask for your PIN'] },
  ]) assert.equal(takesText(facts), false, JSON.stringify(facts));
});

test('shortcut: exact keys, no AltGr, and no weak ones', () => {
  const press = (code, mods = '', altGraph = false) => ({
    code, ctrlKey: mods.includes('c'), altKey: mods.includes('a'), shiftKey: mods.includes('s'), metaKey: mods.includes('m'), getModifierState: () => altGraph,
  });
  const shortcut = keys.from(press('KeyD', 'ca'));
  assert.equal(keys.label(shortcut), 'Ctrl+Alt+D');
  assert.equal(keys.label(shortcut, 'e'), 'Ctrl+Alt+E');
  assert.equal(keys.matches(shortcut, press('KeyD', 'ca')), true);
  for (const other of [press('KeyD'), press('KeyD', 'c'), press('KeyD', 'cas'), press('KeyE', 'ca'), press('KeyD', 'ca', true)]) assert.equal(keys.matches(shortcut, other), false);
  assert.equal(keys.matches(null, press('KeyD', 'ca')), false);
  for (const [mods, code, ok] of [['ca', 'KeyD', true], ['', 'F8', true], ['c', 'KeyC', false], ['s', 'KeyA', false], ['', 'KeyA', false], ['ca', 'ControlLeft', false], ['cs', 'Space', true]]) {
    assert.equal(keys.isAllowed(press(code, mods)), ok, `${mods} ${code}`);
  }
});
