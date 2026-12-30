// Buttons that are, and are not, for dictation. ?i=<n> picks the row, so a test sees one at a time.
import { listen, MIC, model, parts } from './shell.js';
const FA = '<i class="fa fa-microphone"></i>';
const CAMERA = '<button aria-label="Turn off camera"></button><button aria-label="Leave call"></button>';
window.rows = [
  // [html, expected, has a text box]
  [`<button aria-label="Dictate">${MIC}</button>`, true],
  [`<button aria-label="Dictate button" aria-pressed="false">${MIC}</button>`, true],
  [`<button title="Spracheingabe">${MIC}</button>`, true],
  ['<button aria-label="音声入力">🎤</button>', true],
  ['<div role="button" tabindex="0" aria-label="Search by voice"><span>🎤</span></div>', true],
  [`<button>${MIC}</button>`, true],
  [`<button>${FA}</button>`, true],
  ['<button><span class="material-icons">mic</span></button>', true],
  ['<button data-testid="composerSpeechToTextButton"><svg viewBox="0 0 9 9"></svg></button>', true],
  ['<button><svg><use href="/icons.svg#microphone"/></svg></button>', true],
  [`<button aria-label="Microphone">${MIC}</button>`, true],
  [`<span class="voice-input-icon" style="cursor:pointer;display:inline-block;width:30px;height:30px">${MIC}</span>`, true],
  [`<button><span style="position:absolute;clip-path:inset(50%)">Voice typing</span>${MIC}</button>`, true],
  [`<button>${MIC} Dictate</button>`, true],
  [`<button aria-label="Translate by voice">${MIC}<span style="opacity:0">Busy</span></button>`, true],
  [`<button aria-label="Dictate" disabled>${MIC}</button>`, false],
  [`<button aria-label="Mute microphone">${MIC}</button>`, false],
  [`<button aria-label="Turn off microphone (ctrl + d)">${MIC}</button>`, false],
  [`<button aria-label="Microphone" aria-pressed="true">${MIC}</button>`, false],
  [`<button aria-label="Microphone">${MIC}</button>${CAMERA}`, false],
  [`<button>${MIC}</button>${CAMERA}`, false],
  [`<button aria-label="Record voice message">${MIC}</button>`, false],
  [`<button aria-label="Sprachnachricht aufnehmen">${MIC}</button>`, false],
  [`<button aria-label="Start voice mode">${MIC}</button>`, false],
  [`<button aria-label="Talk to assistant live">${MIC}</button>`, false],
  [`<button aria-label="Identify song">${MIC}</button>`, false],
  [`<button aria-label="Stop dictation">${MIC}</button>`, false],
  ['<button aria-label="Read aloud">🔊</button>', false],
  [`<button aria-label="Podcasts">${MIC}</button>`, false],
  [`<a href="/podcasts">${MIC}</a>`, false],
  ['<button aria-label="Microsoft account">M</button>', false],
  [`<button aria-label="Search by voice">${MIC}</button>`, false, false],
  // Claude's name for its dictation. Anywhere else, "record" is about something else.
  [`<button aria-label="Press and hold to record">${MIC}</button>`, true],
  [`<button aria-label="Press and hold to record" aria-pressed="false">${MIC}</button>`, true],
  [`<button aria-label="Press and hold to record">${MIC}</button>`, false, false],
  [`<div style="height:300px"></div><button aria-label="Press and hold to record">${MIC}</button>`, false],
  [`<button aria-label="Press and hold to record">${MIC}</button>${CAMERA}`, false],
  [`<button aria-label="Hold to record a voice message">${MIC}</button>`, false],
  [`<button aria-label="Hold to talk">${MIC}</button>`, false],
  [`<button aria-label="Record">${MIC}</button>`, false],
  ['<button aria-label="Start recording">⏺</button>', false],
  ['<button aria-label="Record screen">⏺</button>', false],
  ['<button>Hold to record</button>', false],
  ['<button aria-label="Talk with Claude"><svg viewBox="0 0 9 9"></svg></button>', false],
  // From public sites. Each of these was taken over, or missed, once.
  ['<a data-tooltip="Clear Dictation Notepad" href="#" class="btn btn-clear"><span>Clear</span></a>', false],
  ['<a href="#" class="btn-mic btn"><span class="listen">Start</span></a>', true],
  ['<span role="button" class="accept" style="cursor:pointer"><img title="Accept dictated text" alt="Accept text button" width="30" height="30"></span>', false],
  ['<div role="button" id="mic" title="Start / stop" style="width:30px;height:30px"></div>', true],
  ['<button id="mic-launcher">Test my mic</button>', false],
  ['<button>Click here to allow access to microphone identifiers</button>', false],
  ['<a href="#speech-recognition-modes">Speech Recognition Modes</a>', false],
  ['<nav><a href="#">Dictate</a></nav>', false],
  ['<a href="#" class="google-anno" data-google-vignette="false">microphone</a>', false],
  ['<span tabindex="0" role="combobox" aria-expanded="false" aria-label="dropdownlist"><select id="stt-styling"><option>Style</option></select></span>', false],
  ['<button role="tab">Speech to Text</button>', false],
  ['<a href="#" id="ca-talk-sticky-header"><span class="mw-ui-icon-speechBubbles">T</span></a>', false],
  [`<button aria-label="Speech Recognize" aria-pressed="false">${MIC}</button>`, true],
  ['<button aria-label="Speech Recognize" aria-haspopup="true">v</button>', false],
  ['<button aria-expanded="false">Voice to text in other apps</button>', false],
  ['<button aria-label="Copy URL for microphone icon">Font Awesome</button>', false],
];
const [html, , box = true] = window.rows[Number(new URLSearchParams(location.search).get('i'))];
document.body.innerHTML = `${box ? '<textarea></textarea>' : ''}<div>${html}</div>`;
addEventListener('click', (e) => e.preventDefault()); // links stay on the page
parts({ mic: listen(document.querySelector('button, [role=button], a, span')), box: document.querySelector('textarea') });
model(() => document.querySelector('textarea')?.value, () => {});
