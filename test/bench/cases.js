// Site-like pages for the benchmark. Each is built the way public sites build theirs, not the way our rules read them.
// `take`: the button does dictation, so Verenu has to take it and put the text in #want.
// The others must stay the site's: a wrong catch is worse than a miss.
// #mic is the button, #want its box, #other a box that must stay as it is, #send sends what is in #want.
const svg = (path, more = '') => `<svg ${more} viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">${path}</svg>`;
const LUCIDE = svg('<path d="M12 19v3"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><rect x="9" y="2" width="6" height="13" rx="3"/>');
const MATERIAL = '<svg viewBox="0 0 24 24" width="24" height="24"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5-3c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/></svg>';
const WAVE = svg('<path d="M4 10v4M8 6v12M12 3v18M16 6v12M20 10v4"/>');
const CAMERA = svg('<path d="m22 8-6 4 6 4V8Z"/><rect x="2" y="6" width="14" height="12" rx="2"/>');
const PHONE = svg('<path d="M22 17v3a2 2 0 0 1-2 2A19 19 0 0 1 2 4a2 2 0 0 1 2-2h3l2 5-2 2a16 16 0 0 0 6 6l2-2z"/>');
const PLUS = svg('<path d="M5 12h14M12 5v14"/>');
const DOT = svg('<circle cx="12" cy="12" r="6" fill="red"/>');

const area = (id = 'want', more = 'placeholder="Message"') => `<textarea id="${id}" rows="2" ${more}></textarea>`;
const rich = (id = 'want', more = '') => `<div id="${id}" class="rich" contenteditable="true" role="textbox" aria-multiline="true" ${more}></div>`;
const b = (attributes, inner = LUCIDE, id = 'mic') => `<button type="button" id="${id}" ${attributes}>${inner}</button>`;
const send = '<button type="button" id="send" aria-label="Send">↑</button>';
const chat = (mic, { box = area(), before = b('aria-label="Attach files"', PLUS, ''), after = '', style = '' } = {}) =>
  `<div class="composer" style="${style}">${box}<div class="bar">${before}<span class="gap"></span>${mic}${after}${send}</div></div>`;
const messages = '<div class="log"><p>Hello</p><p>How can I help?</p></div>';
const $ = (id) => document.getElementById(id);
const html = (text) => () => { document.body.insertAdjacentHTML('beforeend', text); };

/** @type {{name: string, take: boolean, hold?: boolean, first?: string, wait?: number, mount: () => any}[]} `first`: click there before. A mount may return elements that cannot be found by id. */
export const CASES = [];
const take = (name, mount, more = {}) => CASES.push({ name, take: true, mount: typeof mount === 'string' ? html(mount) : mount, ...more });
const leave = (name, mount, more = {}) => CASES.push({ name, take: false, mount: typeof mount === 'string' ? html(mount) : mount, ...more });

// ---- Buttons without a clear name ----
take('icon: lucide in a chat form', messages + chat(b('')));
take('icon: material path', messages + chat(b('', MATERIAL)));
take('icon: image file', chat(b('', '<img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="20" height="20" alt="" data-src="/static/icons/mic-outline.svg" class="icon-mic">')));
take('icon: font awesome', chat(b('class="btn btn-link"', '<i class="fa-solid fa-microphone" aria-hidden="true">&#8203;</i>')));
take('icon: material symbols ligature', chat(b('class="mdc-icon-button"', '<span class="material-symbols-outlined" aria-hidden="true">mic</span>')));
take('icon: svg sprite', chat(b('', '<svg width="20" height="20"><use href="#icon-microphone"></use></svg>')));
take('icon: css mask', chat(b('class="composer-btn composer-btn--mic"', '<span class="mask"></span>')));
take('icon: css module name', chat(b('class="_micButton_1x9fz_42"', '<span class="mask"></span>')));
take('icon: iconify data attribute', chat(b('', '<iconify-icon icon="mdi:microphone" style="display:inline-block;width:20px;height:20px"></iconify-icon>')));
take('icon: next to a photo button', chat(b(''), { before: b('aria-label="Add photo"', CAMERA, '') }));
take('icon: in a search field', `<form class="search"><input id="want" type="search" placeholder="Search">${b('')}${send}</form>`);
take('name: title only', chat(b('title="Voice input"')));
take('name: aria-labelledby', chat(b('aria-labelledby="tip"') + '<span id="tip" hidden>Dictate</span>'));
take('name: tooltip attribute', chat(b('data-tooltip="Dictate"', '<span class="mask"></span>')));
take('name: with a shortcut', chat(b('aria-label="Dictate (⌘⇧D)"')));
take('name: words beside the icon', chat(b('', `${LUCIDE}<span>Dictate</span>`)));
take('name: speak', chat(b('', `${LUCIDE}<span>Speak</span>`)));
take('name: use microphone', chat(b('aria-label="Use microphone"')));
take('name: start listening', chat(b('aria-label="Start listening"')));
take('name: test id only', chat(b('data-testid="composer-speech-button"', '<span class="mask"></span>')));
take('name: toggle that is off', chat(b('aria-label="Dictation" aria-pressed="false"')));

// ---- Other languages ----
const LANGUAGES = {
  german: 'Diktat starten', french: 'Saisie vocale', spanish: 'Dictar', portuguese: 'Digitar por voz', italian: 'Inserimento vocale', dutch: 'Dicteren', polish: 'Dyktuj', swedish: 'Röstinmatning',
  turkish: 'Sesle yaz', russian: 'Голосовой ввод', ukrainian: 'Голосове введення', czech: 'Diktovat', japanese: '音声入力', korean: '음성 입력', chinese: '语音输入', arabic: 'إدخال صوتي', hindi: 'बोलकर टाइप करें', vietnamese: 'Nhập bằng giọng nói', indonesian: 'Dikte', greek: 'Υπαγόρευση', finnish: 'Sanele', hebrew: 'הכתבה', thai: 'พิมพ์ด้วยเสียง',
};
for (const [language, name] of Object.entries(LANGUAGES)) take(`language: ${language}`, chat(b(`aria-label="${name}"`, '<span class="mask"></span>')));

// ---- Press and hold ----
take('hold: press and hold to record', chat(b('aria-label="Press and hold to record"'), { after: b('aria-label="Talk with Claude"', WAVE, '') }), { hold: true });
take('hold: hold to dictate', chat(b('aria-label="Hold to dictate"')), { hold: true });
take('hold: site starts on pointerdown', () => {
  html(chat(b('aria-label="Dictate"')))();
  $('mic').addEventListener('pointerdown', (e) => e.preventDefault());
}, { hold: true });

// ---- Buttons and boxes that change ----
take('change: button only while empty', () => {
  html(chat(b('aria-label="Dictate"')))();
  $('want').addEventListener('input', () => { $('mic').hidden = Boolean($('want').value); });
});
take('change: button removed while empty is over', () => {
  html(chat(`<span id="slot">${b('')}</span>`, { box: rich() }))();
  $('want').addEventListener('input', () => { if ($('want').innerText.trim()) $('mic')?.remove(); });
});
take('change: redrawn under the pointer', () => {
  html(chat(`<span id="slot">${b('aria-label="Voice input"')}</span>`))();
  $('slot').addEventListener('pointerover', () => setTimeout(() => { $('slot').innerHTML = $('slot').innerHTML; }, 60), { once: true });
});
take('change: name turns to stop', () => {
  html(chat(b('aria-label="Start dictation"')))();
  $('mic').addEventListener('click', () => $('mic').setAttribute('aria-label', 'Stop dictation'));
});
take('change: shown when the box is used', () => {
  html(`${messages}${chat(b('aria-label="Dictate" style="opacity:0"'))}`)();
  $('want').addEventListener('focus', () => { $('mic').style.opacity = 1; });
}, { first: '#want' });
take('change: box replaced on focus', () => {
  html(chat(b('aria-label="Dictate"')))();
  $('want').addEventListener('blur', () => {
    const next = $('want').cloneNode();
    next.value = $('want').value;
    $('want').replaceWith(next);
  });
}, { first: '#want' });
take('change: grows from one line', () => {
  html(chat(b(''), { box: area('want', 'placeholder="Ask anything" style="height:24px;min-height:0"') }))();
  $('want').addEventListener('input', () => { $('want').style.height = '90px'; });
});
take('late: rendered after a while', () => { setTimeout(html(chat(b('aria-label="Dictate"'))), 900); }, { wait: 1200 });
take('late: button added after the box', () => {
  html(chat('<span id="slot"></span>'))();
  setTimeout(() => { $('slot').innerHTML = b(''); }, 700);
}, { first: '#want', wait: 1000 });

// ---- Several boxes ----
const thread = (mic, box = area()) => `<aside class="panel">${messages}${chat(mic, { box })}</aside>`;
const page = (box, mic) => `<div class="composer" style="width:480px">${box}<div class="bar">${mic}</div></div>`;
take('boxes: thread panel, main box focused', page(area('other'), b('aria-label="Dictate"', LUCIDE, '')) + thread(b('aria-label="Dictate"')), { first: '#other' });
take('boxes: main box, thread panel focused', chat(b('aria-label="Dictate"'), { style: 'width:480px' }) + `<aside class="panel">${page(area('other'), b('aria-label="Dictate"', LUCIDE, ''))}</aside>`, { first: '#other' });
take('boxes: icon only in the thread', page(area('other'), b('', LUCIDE, '')) + thread(b('')), { first: '#other' });
take('boxes: edit a message above the composer', `<div class="log">${chat(b('aria-label="Dictate"'))}</div>${page(area('other'), b('aria-label="Dictate"', LUCIDE, ''))}`, { first: '#other' });
take('boxes: third of many comments', [1, 2].map(() => page(area(''), b('aria-label="Dictate"', LUCIDE, ''))).join('') + chat(b('aria-label="Dictate"')) + page(area('other'), b('aria-label="Dictate"', LUCIDE, '')), { first: '#other' });
take('boxes: a field each in a medical form', `<form><label>Name <input id="other"></label>${['Symptoms', 'History'].map((n) => `<div>${n}${area('')}${b('title="Dictate"', LUCIDE, '')}</div>`).join('')}<div>Plan${area()}${b('title="Dictate"')}${send}</div></form>`, { first: '#other' });
take('boxes: hidden copy that measures', chat(b(''), { box: `${area()}<textarea id="other" aria-hidden="true" tabindex="-1" readonly style="position:absolute;visibility:hidden;height:0"></textarea>` }));
take('boxes: fallback textarea before the editor', chat(b('aria-label="Dictate"'), { box: `<textarea id="other" style="display:none"></textarea>${rich()}` }));
take('boxes: search in the header, icon only', `<header><input id="other" type="search" placeholder="Search"></header>${messages}${chat(b(''))}`, { first: '#other' });
take('boxes: title above the text', `<div class="composer"><input id="other" placeholder="Title"><div class="bar">${b('aria-label="Voice typing"')}</div>${rich()}${send}</div>`);

// ---- Dialogs and panels ----
take('dialog: modal element', () => {
  html(`${page(area('other'), b('aria-label="Dictate"', LUCIDE, ''))}<dialog id="d">${chat(b('aria-label="Dictate"'))}</dialog>`)();
  /** @type {any} */ ($('d')).showModal();
});
take('dialog: portal with a backdrop', `<div aria-hidden="true">${page(area('other'), b('', LUCIDE, ''))}</div><div class="backdrop"></div><div role="dialog" aria-modal="true" class="modal">${chat(b(''))}</div>`);
take('panel: chat widget in the corner', `<main><h1>Shop</h1><input id="other" type="search"></main><div style="position:fixed;right:16px;bottom:16px;width:320px;background:#fff">${messages}${chat(b('aria-label="Voice typing"'))}</div>`);
take('panel: popover element', () => {
  html(`<input id="other"><div popover id="p">${chat(b(''))}</div>`)();
  /** @type {any} */ ($('p')).showPopover();
});

// ---- Shadow DOM, frames, custom elements ----
const shadow = (mode, inner, tag = 'chat-composer') => {
  const host = document.createElement(tag);
  document.body.append(host);
  const root = host.attachShadow({ mode });
  root.innerHTML = `<style>.bar{display:flex} button{width:36px;height:36px} textarea{width:400px;height:60px}</style>${inner}`;
  return root;
};
const parts = (root) => ({ mic: root.querySelector('#mic'), want: root.querySelector('#want'), send: root.querySelector('#send') });
take('shadow: open', () => parts(shadow('open', chat(b('aria-label="Dictate"')))));
take('shadow: closed', () => parts(shadow('closed', chat(b('aria-label="Dictate"')))));
take('shadow: icon component inside', () => {
  const root = shadow('open', chat('<ui-button id="mic" role="button" tabindex="0" style="display:inline-block;width:36px;height:36px"></ui-button>'));
  root.querySelector('#mic').attachShadow({ mode: 'open' }).innerHTML = `<span>${LUCIDE}</span>`;
  return parts(root);
});
take('shadow: box outside, button inside', () => {
  html(`<div class="composer">${area()}<voice-control id="v"></voice-control>${send}</div>`)();
  const root = $('v').attachShadow({ mode: 'open' });
  root.innerHTML = b('aria-label="Voice typing"');
  return { ...parts(document), mic: root.querySelector('#mic') };
});
const framed = (body) => {
  const frame = document.createElement('iframe');
  frame.style.cssText = 'width:600px;height:300px;border:0';
  document.body.append(frame);
  frame.contentDocument.body.innerHTML = body;
  return { ...parts(frame.contentDocument), frame };
};
take('frame: chat in a frame of the site', () => framed(chat(b('aria-label="Dictate"'))), { wait: 300 });
take('frame: editor in a frame, toolbar outside', () => {
  html(`<div class="editor"><div class="bar">${b('aria-label="Dictate"')}${send}</div><span id="slot"></span></div>`)();
  const frame = document.createElement('iframe');
  frame.style.cssText = 'width:600px;height:200px';
  $('slot').append(frame);
  const doc = frame.contentDocument;
  doc.body.innerHTML = '<p><br></p>';
  doc.body.contentEditable = 'true';
  return { ...parts(document), want: doc.body, frame };
}, { wait: 300 });
take('element: div with a role', chat(`<div id="mic" role="button" tabindex="0" aria-label="Voice input">${LUCIDE}</div>`));
take('element: div without a role', chat(`<div id="mic" class="mic-btn" style="cursor:pointer">${LUCIDE}</div>`));
take('element: span with a title', chat(`<span id="mic" title="Dictate" style="cursor:pointer;display:inline-block">${LUCIDE}</span>`));
take('element: custom element', chat(`<voice-button id="mic" style="display:inline-block;width:36px;height:36px;cursor:pointer">${LUCIDE}</voice-button>`));
take('element: link as a button', chat(`<a id="mic" href="#" aria-label="Speech to text">${LUCIDE}</a>`));
take('element: label for a hidden switch', chat(`<label id="mic" title="Voice input" style="cursor:pointer;display:inline-block"><input type="checkbox" hidden>${LUCIDE}</label>`));

// ---- Far away, search, translate, tools ----
take('far: toolbar above a document', `<div class="toolbar">${['Bold', 'Italic', 'Link'].map((n) => b(`aria-label="${n}"`, n[0], '')).join('')}${b('aria-label="Dictate"', MATERIAL)}${send}</div><div style="height:260px"></div>${rich('want', 'style="min-height:200px"')}`);
take('far: button at the other end of the row', `<div style="display:flex;width:1000px;align-items:end">${area('want', 'style="width:300px"')}<span class="gap"></span>${b('aria-label="Voice typing"')}${send}</div>`);
take('far: floating button in the corner', `${rich('want', 'style="min-height:300px"')}${send}<button id="mic" aria-label="Start dictation" style="position:fixed;right:24px;bottom:24px;border-radius:50%">${LUCIDE}</button>`);
take('search: by voice', `<form class="search"><input id="want" type="text" role="combobox" aria-label="Search">${b('aria-label="Search by voice"', MATERIAL)}${b('aria-label="Search by image"', CAMERA, '')}${send}</form>`);
take('translate: by voice', `${area('want', 'aria-label="Source text"')}${b('aria-label="Translate by voice"', MATERIAL)}${b('aria-label="Listen to source text"', WAVE, '')}${send}<div>Result</div>`);
take('box: has text and a caret in it', () => {
  html(chat(b('aria-label="Dictate"')))();
  $('want').value = 'Before ';
}, { first: '#want' });
take('box: placeholder drawn over it', chat(b(''), { box: `<div style="position:relative">${rich()}<div style="position:absolute;inset:0;pointer-events:none;color:#888">Reply…</div></div>` }));
take('box: right to left page', () => {
  document.documentElement.dir = 'rtl';
  html(chat(b('')))();
});
take('call next to it: voice mode', chat(b('aria-label="Dictate"'), { after: b('aria-label="Start voice mode"', WAVE, '') }));
take('call next to it: icon only', chat(b(''), { after: b('aria-label="Voice chat"', WAVE, '') }));

// ==== Must stay the site's ====
leave('call: voice mode', chat(b('aria-label="Use voice mode"', WAVE)));
leave('call: start voice chat with a microphone', chat(b('aria-label="Start voice chat"')));
leave('call: talk with the assistant', chat(b('aria-label="Talk with Claude"', WAVE), { before: b('aria-label="Press and hold to record"', LUCIDE, '') }));
leave('call: go live', chat(b('aria-label="Go live"')));
leave('call: phone', chat(b('aria-label="Call support"', PHONE)));
leave('call: hold to talk', chat(b('aria-label="Hold to talk"')));
leave('call: advanced voice', chat(b('data-testid="composer-voice-mode" aria-label="Voice"', WAVE)));
leave('message: record a voice message', messages + chat(b('aria-label="Record a voice message"')));
leave('message: title in a messenger', messages + chat(b('title="Voice message"', MATERIAL)));
leave('message: icon only, class says so', messages + chat(b('class="btn-voice-message"')));
leave('message: icon only, voice note test id', messages + chat(b('data-testid="ptt-button"', MATERIAL)));
leave('message: audio clip', messages + chat(b('aria-label="Record audio clip"'), { before: b('aria-label="Record video clip"', CAMERA, '') }));
leave('message: voicemail', `<input id="want" placeholder="Your name">${b('', `${LUCIDE}<span>Leave a voicemail</span>`)}`);
leave('message: german', messages + chat(b('aria-label="Sprachnachricht aufnehmen"')));
leave('message: french', messages + chat(b('aria-label="Enregistrer un message vocal"')));
leave('message: spanish', messages + chat(b('aria-label="Grabar mensaje de voz"')));
leave('message: japanese', messages + chat(b('aria-label="音声メッセージを録音"')));
leave('message: russian', messages + chat(b('aria-label="Записать голосовое сообщение"')));
leave('recorder: record with a file name', `<label>File name <input id="want" value="Recording 1"></label><div>00:00</div>${b('', `${DOT}<span>Record</span>`)}`);
leave('recorder: microphone, title and timer', `<input id="want" placeholder="Title"><div class="timer">00:00</div>${b('aria-label="Start recording"')}<button disabled>Save as MP3</button>`);
leave('recorder: voice memo', `<input id="want" placeholder="Memo title">${b('', `${LUCIDE}<span>New voice memo</span>`)}`);
leave('recorder: podcast studio', `<input id="want" placeholder="Episode name">${b('aria-label="Record episode"')}`);
leave('screen: record screen', `<input id="want" placeholder="Video title">${b('', `${CAMERA}<span>Record screen</span>`)}`);
leave('screen: microphone switch', `<input id="want" placeholder="Video title">${b('role="switch" aria-checked="true" aria-label="Microphone"')}${b('', 'Start recording', '')}`);
leave('screen: microphone on label', `<input id="want" placeholder="Video title">${b('', `${LUCIDE}<span>Microphone on</span>`)}${b('', `${CAMERA}<span>Camera off</span>`, '')}`);
const call = (mic) => `<div class="log">Video</div><div class="bar">${mic}${b('aria-label="Turn off camera"', CAMERA, '')}${b('aria-label="Leave call"', PHONE, '')}</div><div class="composer">${area('want', 'placeholder="Send a message to everyone"')}${send}</div>`;
leave('meeting: turn off microphone', call(b('aria-label="Turn off microphone (ctrl + d)"', MATERIAL)));
leave('meeting: icon only', call(b('')));
leave('meeting: mute', call(b('aria-label="Mute"')));
leave('meeting: unmute, german', call(b('aria-label="Stummschaltung aufheben"')));
leave('meeting: push to talk', `<div class="bar">${b('aria-label="Mute" aria-pressed="false"')}${b('aria-label="Deafen"', WAVE, '')}${b('aria-label="User settings"', PLUS, '')}</div>${area()}`);
leave('meeting: live captions', call(b('aria-label="Start transcription"')));
leave('meeting: ask to speak', `<h2>Space</h2>${b('', `${LUCIDE}<span>Request to speak</span>`)}${area('want', 'placeholder="Comment"')}`);
leave('filter: voice chip', `<input id="want" type="search" placeholder="Filter">${b('aria-pressed="false"', 'Voice')}${b('aria-pressed="false"', 'Images', '')}`);
leave('filter: microphones category', `<input id="want" type="search" placeholder="Search products"><a id="mic" href="#mics">${LUCIDE}<span>Microphones</span></a><a href="#s">Speakers</a>`);
leave('filter: speech checkbox', `<input id="want" type="search"><label id="mic"><input type="checkbox"> Speech recognition (42)</label>`);
leave('shop: add a microphone', `<input id="want" value="1" aria-label="Quantity">${b('aria-label="Add USB microphone to cart"')}`);
leave('music: identify a song', `<input id="want" type="search">${b('aria-label="Search with a song"', WAVE)}`);
leave('music: hum to search', `<input id="want" type="search">${b('aria-label="Hum to search"')}`);
leave('music: lyrics', `<input id="want" type="search" placeholder="What do you want to play?"><div class="bar">${b('aria-label="Lyrics" data-testid="lyrics-button"')}${b('aria-label="Queue"', PLUS, '')}</div>`);
leave('music: karaoke', `<input id="want" type="search"><div>${b('', `${LUCIDE}<span>Sing</span>`)}</div>`);
leave('music: follow a podcast', `<input id="want" type="search">${b('aria-label="Follow podcast"')}`);
leave('sound: read aloud', chat(b('aria-label="Read aloud"', WAVE)));
leave('sound: text to speech', `${area()}${b('', `${WAVE}<span>Text to speech</span>`)}`);
leave('sound: choose a voice', `${area()}${b('aria-haspopup="listbox"', `${LUCIDE}<span>Voice: Aria</span>`)}`);
leave('sound: clone a voice', `${area('want', 'placeholder="Voice name"')}${b('', `${LUCIDE}<span>Clone your voice</span>`)}`);
leave('settings: choose a microphone', `<input id="want" value="My name">${b('aria-haspopup="menu"', `${LUCIDE}<span>Microphone: Default</span>`)}`);
leave('settings: test the microphone', `<input id="want" value="My name">${b('', `${LUCIDE}<span>Test microphone</span>`)}`);
leave('settings: allow the microphone', `<input id="want" value="My name">${b('', `${LUCIDE}<span>Allow microphone access</span>`)}`);
leave('settings: dictation settings', chat(b('aria-label="Dictation settings"', PLUS)));
leave('text: dictionary', `<input id="want" type="search">${b('', 'Dictionary')}`);
leave('text: learn about voice typing', `${area()}<a id="mic" href="#help">Learn more about voice typing</a>`);
leave('text: upload audio', `${area()}${b('', `${LUCIDE}<span>Upload audio</span>`)}`);
leave('lesson: say it again', `<p>Repeat: Guten Tag</p>${b('', `${LUCIDE}<span>Tap to speak</span>`)}<div style="margin-top:420px"><input id="want" placeholder="Report a problem"></div>`);

// ==== Second, harder batch, written after the first was nearly solved and before it was run ====
const icons = {
  bootstrap: '<svg class="bi bi-mic" viewBox="0 0 16 16" width="16" height="16"><path d="M3.5 6.5A.5.5 0 0 1 4 7v1a4 4 0 0 0 8 0V7a.5.5 0 0 1 1 0v1a5 5 0 0 1-4.5 4.975V15h3a.5.5 0 0 1 0 1h-7a.5.5 0 0 1 0-1h3v-2.025A5 5 0 0 1 3 8V7a.5.5 0 0 1 .5-.5"/></svg>',
  ionic: '<ion-icon name="mic-outline" style="display:inline-block;width:20px;height:20px"></ion-icon>',
  remix: '<i class="ri-mic-line" style="display:inline-block;width:20px;height:20px"></i>',
  fluent: '<i data-icon-name="Microphone" class="root-114">\uE720</i>',
  ant: '<span role="img" aria-label="audio" class="anticon anticon-audio">' + LUCIDE + '</span>',
  gemini: '<mat-icon role="img" fonticon="mic" class="mat-icon notranslate gds-icon-l google-symbols mat-ligature-font" aria-hidden="true" data-mat-icon-name="mic" style="display:inline-block;width:24px;height:24px"></mat-icon>',
  phosphor: '<svg viewBox="0 0 256 256" width="20" height="20"><path d="M128,176a48.05,48.05,0,0,0,48-48V64a48,48,0,0,0-96,0v64A48.05,48.05,0,0,0,128,176ZM96,64a32,32,0,0,1,64,0v64a32,32,0,0,1-64,0Zm40,143.6V240a8,8,0,0,1-16,0V207.6A80.11,80.11,0,0,1,48,128a8,8,0,0,1,16,0,64,64,0,0,0,128,0,8,8,0,0,1,16,0A80.11,80.11,0,0,1,136,207.6Z"/></svg>',
  heroicons: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"><path d="M12 18.75a6 6 0 0 0 6-6v-1.5m-6 7.5a6 6 0 0 1-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 0 1-3-3V4.5a3 3 0 1 1 6 0v8.25a3 3 0 0 1-3 3Z"/></svg>',
};
for (const [set, icon] of Object.entries(icons)) take(`icon set: ${set}`, chat(b('', icon)));
const MORE = {
  romanian: 'Dictare vocală', hungarian: 'Diktálás', danish: 'Diktering', norwegian: 'Taleinndata', persian: 'تایپ صوتی', catalan: 'Dictat', malay: 'Input suara', bengali: 'ভয়েস টাইপিং', croatian: 'Diktiranje', bulgarian: 'Диктуване',
  'chinese, traditional': '語音輸入', 'german, speak': 'Spracheingabe verwenden', 'french, dictate': 'Dicter un message', 'spanish, voice': 'Entrada de voz', 'japanese, voice': '音声で入力',
};
for (const [language, name] of Object.entries(MORE)) take(`language: ${language}`, chat(b(`aria-label="${name}"`, '<span class="mask"></span>')));
take('hold: german', chat(b('aria-label="Zum Aufnehmen gedrückt halten"')), { hold: true });
take('hold: hold to speak with a shortcut', chat(b('aria-label="Hold to speak (Space)"')), { hold: true });
take('real: search page with the button beside the form', `<header><form style="display:inline-flex"><input id="want" name="search_query" placeholder="Search">${b('aria-label="Search"', PLUS, 'send')}</form><div id="voice" style="display:inline-block"><yt-button-shape>${b('aria-label="Search with your voice"', WAVE)}</yt-button-shape></div></header>`);
take('real: rich editor with a mat icon', chat(`<speech-dictation-mic-button>${b('mat-icon-button class="speech_dictation_mic_button" aria-label="Microphone"', icons.gemini)}</speech-dictation-mic-button>`, { box: `<rich-textarea style="display:block"><div id="want" class="ql-editor ql-blank rich" contenteditable="true" role="textbox" aria-label="Enter a prompt here"><p><br></p></div></rich-textarea>` }));
take('real: material field with an end button', `<div class="MuiInputBase-root" style="display:flex;width:400px"><input id="want" class="MuiInputBase-input"><div class="MuiInputAdornment-root MuiInputAdornment-positionEnd">${b('class="MuiButtonBase-root MuiIconButton-root"', '<svg data-testid="MicIcon" viewBox="0 0 24 24" width="24" height="24"><path d="M12 14"/></svg>')}</div></div>${send}`);
take('real: plaintext-only box', chat(b('aria-label="Dictate"'), { box: '<div id="want" class="rich" contenteditable="plaintext-only"></div>' }));
take('real: name only for screen readers', chat(b('', '<span class="mask"></span><span style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)">Start voice input</span>')));
take('real: title inside the drawing', chat(b('', '<svg viewBox="0 0 24 24" width="20" height="20"><title>Dictate</title><circle cx="12" cy="12" r="8"/></svg>')));
take('real: submit button by mistake', `<form onsubmit="return false" class="composer">${area()}<button id="mic" aria-label="Voice typing">${LUCIDE}</button>${send}</form>`);
take('real: scaled by a zoomed app', `<div style="transform:scale(.8);transform-origin:0 0">${chat(b('aria-label="Dictate"'))}</div>`);
take('real: tooltip appears over the row', () => {
  html(chat(b('aria-label="Dictate"')))();
  $('mic').addEventListener('pointerenter', () => { $('mic').insertAdjacentHTML('afterend', '<div role="tooltip" style="position:fixed;left:40px;top:4px;background:#000;color:#fff;pointer-events:none">Dictate (Ctrl+D)</div>'); }, { once: true });
});
take('real: shown on hover only', () => {
  html(chat(b('aria-label="Dictate" style="opacity:0;transition:opacity .15s"')))();
  document.querySelector('.composer').addEventListener('pointerenter', () => { $('mic').style.opacity = 1; });
});
take('real: hides the send button while empty', () => {
  html(chat(b('aria-label="Dictate"')))();
  $('send').hidden = true;
  $('want').addEventListener('input', () => { $('send').hidden = !$('want').value; });
});
take('real: button swaps for send in the same place', () => {
  html(chat('<span id="slot"></span>').replace(send, ''))();
  $('slot').innerHTML = b('aria-label="Use voice input"');
  $('want').addEventListener('input', () => { $('slot').innerHTML = $('want').value ? send : b('aria-label="Use voice input"'); });
});
take('real: two nested frames', () => {
  const outer = framed('<iframe id="inner" style="width:560px;height:260px;border:0"></iframe>');
  const inner = outer.frame.contentDocument.getElementById('inner');
  inner.contentDocument.body.innerHTML = chat(b('aria-label="Dictate"'));
  // Its place in the outer frame is 8, 8.
  return { ...parts(inner.contentDocument), frame: { getBoundingClientRect: () => { const a = outer.frame.getBoundingClientRect(), c = inner.getBoundingClientRect(); return { x: a.x + c.x, y: a.y + c.y }; } } };
}, { wait: 300 });
take('real: slot in a shadow root', () => {
  html(`<x-composer id="c">${area()}${b('aria-label="Voice input"')}${send}</x-composer>`)();
  $('c').attachShadow({ mode: 'open' }).innerHTML = '<div style="border:1px solid"><slot></slot></div>';
});
take('boxes: subject, body and a toolbar below', `<div class="composer"><input id="other" placeholder="Subject">${rich('want', 'aria-label="Message body"')}<div class="bar">${b('aria-label="Bold"', 'B', '')}${b('title="Dictate"')}${send}</div></div>`, { first: '#want' });
take('boxes: subject focused, toolbar below the body', `<div class="composer"><input id="other" placeholder="Subject">${rich('want', 'aria-label="Message body"')}<div class="bar">${b('title="Dictate"')}${send}</div></div>`, { first: '#other' });
take('boxes: button before each box', `<form>${['A', 'B'].map((n) => `<p><label>${n}</label>${b('aria-label="Voice input"', LUCIDE, '')}<input></p>`).join('')}<p><label>C</label>${b('aria-label="Voice input"')}<input id="want">${send}</p><p><label>D</label>${b('aria-label="Voice input"', LUCIDE, '')}<input id="other"></p></form>`);
take('boxes: flat list, button after each', `<div>${area('other')}${b('aria-label="Dictate"', LUCIDE, '')}${area('want')}${b('aria-label="Dictate"')}${send}</div>`, { first: '#other' });
take('boxes: reply inside a comment under another', `<div class="log">${page(area('other'), b('', LUCIDE, ''))}<div style="margin-left:40px">${chat(b(''))}</div></div>`, { first: '#other' });
take('boxes: rows of a table', `<table>${[1, 2].map((n) => `<tr><td>${n}</td><td><input${n === 2 ? ' id="other"' : ''}></td><td>${b('title="Voice input"', LUCIDE, '')}</td></tr>`).join('')}<tr><td>3</td><td><input id="want"></td><td>${b('title="Voice input"')}${send}</td></tr></table>`, { first: '#other' });
take('boxes: code beside a chat', `<div style="display:flex;gap:8px"><textarea id="other" style="width:400px;height:300px">let a = 1;</textarea><div style="width:400px">${messages}<div class="composer" style="width:auto">${area()}<div class="bar">${b('')}${send}</div></div></div></div>`, { first: '#other' });

const VOICE_MESSAGES = { portuguese: 'Mensagem de voz', italian: 'Messaggio vocale', turkish: 'Sesli mesaj', korean: '음성 메시지', chinese: '语音消息', arabic: 'رسالة صوتية', polish: 'Wiadomość głosowa', dutch: 'Spraakbericht', hindi: 'वॉइस मैसेज', vietnamese: 'Tin nhắn thoại', indonesian: 'Pesan suara', ukrainian: 'Голосове повідомлення' };
for (const [language, name] of Object.entries(VOICE_MESSAGES)) leave(`message: ${language}`, messages + chat(b(`aria-label="${name}"`)));
leave('message: voice clip in the title', messages + chat(b('', `<svg aria-label="Voice Clip" viewBox="0 0 24 24" width="24" height="24"><title>Voice Clip</title><path d="M12 14"/></svg>`)));
leave('message: hold to send voice', messages + chat(b('aria-label="Hold to record, release to send"')));
leave('message: record audio, icon', messages + chat(b('aria-label="Record audio"')));
leave('message: icon with a recording class', messages + chat(b('class="record-voice-btn"')));
leave('meeting: lobby', `<input id="want" placeholder="Your name"><div class="bar">${b('aria-label="Turn on microphone"')}${b('aria-label="Turn on camera"', CAMERA, '')}</div>${send}`);
leave('meeting: lobby, short names', `<input id="want" placeholder="Your name"><div class="bar">${b('', `${LUCIDE}<span>Mic</span>`)}${b('', `${CAMERA}<span>Camera</span>`, '')}</div>`);
leave('meeting: noise suppression', call(b('aria-label="Noise cancellation"')));
leave('meeting: raise hand to speak', `${area('want', 'placeholder="Comment"')}${b('', `${LUCIDE}<span>Join as speaker</span>`)}`);
leave('call: voice agent tab', `<nav>${b('role="tab"', `${LUCIDE}<span>Voice agent</span>`)}</nav>${chat(b('aria-label="Dictate"', LUCIDE, ''))}`);
leave('call: conversation mode', `${area()}${b('', `${LUCIDE}<span>Conversation</span>`)}`);
leave('call: call the assistant', chat(b('data-testid="audio-call-button" title="Talk to Copilot"')));
leave('recorder: record an answer', `<p>Tell us about yourself.</p>${b('', `${LUCIDE}<span>Record answer</span>`)}${area('want', 'placeholder="Notes"')}`);
leave('recorder: icon only with a timer', `<input id="want" value="New recording"><div class="recorder"><span class="recorder-time">00:00.0</span>${b('class="recorder-start"')}</div>`);
leave('recorder: pronounce', `<input id="want" type="search" placeholder="Search a word"><div style="margin-top:60px">${b('', `${LUCIDE}<span>Practice pronunciation</span>`)}</div>`);
leave('sound: speak a translation', `${area()}${b('aria-label="Speak translation"', WAVE)}`);
leave('sound: voice over', `${area('want', 'placeholder="Script"')}${b('', `${LUCIDE}<span>Add voiceover</span>`)}`);
leave('sound: isolate the voice', `<input id="want">${b('', `${LUCIDE}<span>Voice isolator</span>`)}`);
leave('music: podcast card', `<input id="want" type="search"><a id="mic" href="#show" class="card">${LUCIDE}<span>The Daily</span></a>`);
leave('music: open mic', `<input id="want" type="search" placeholder="Events"><a id="mic" href="#open">${LUCIDE}<span>Open mic nights</span></a>`);
leave('music: vocals track', `<input id="want" value="Track 1">${b('', `${LUCIDE}<span>Vocals</span>`)}`);
leave('settings: microphone in a list', `<input id="want" type="search" placeholder="Search settings"><ul><li>${b('', `${LUCIDE}<span>Microphone</span>`)}</li><li>${b('', `${CAMERA}<span>Camera</span>`, '')}</li><li>${b('', `${PLUS}<span>Location</span>`, '')}</li></ul>`);
leave('text: transcribe a file', `${area()}${b('', `${LUCIDE}<span>Transcribe a file</span>`)}`);
leave('text: insert audio', `${rich()}<div class="bar">${b('aria-label="Insert audio"')}${b('aria-label="Insert image"', CAMERA, '')}</div>`);
