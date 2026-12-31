# Test results

Written by `npm run results`. 507 of 507 checks passed, in Chromium with a fake Verenu host.

## Text boxes

Each row is a page with the real library. "Text once in model" reads the editor's own state, not the page. "Caret" types a
character afterwards and looks where it goes. "Undo" presses Ctrl+Z until the old text is back, at most four times. "Site button"
turns Verenu off and checks that the site gets every event of the click. "Box never focused" opens the page and uses only the
microphone button, once with an empty box and once with text in it. "n/a" means that the box has one line, or that the page
replaces the box and with it the undo history.

| Box | button found | text once in model | site saw nothing | caret after text | undo | box never focused | lines, emoji, RTL | 4,000 characters | site button works without Verenu |
|---|---|---|---|---|---|---|---|---|---|
| textarea | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| input type=text | pass | pass | pass | pass | pass | pass | n/a | n/a | pass |
| input type=search | pass | pass | pass | pass | pass | pass | n/a | n/a | pass |
| input type=url | pass | pass | pass | pass | pass | pass | n/a | n/a | pass |
| input type=tel | pass | pass | pass | pass | pass | pass | n/a | n/a | pass |
| input type=email | pass | pass | pass | pass | pass | pass | n/a | n/a | pass |
| input type=number | pass | pass | pass | pass | pass | pass | n/a | n/a | pass |
| contenteditable | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| contenteditable=plaintext-only | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| Lexical | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| ProseMirror (Enter sends) | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| TipTap (Enter sends) | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| Slate | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| Quill | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| Draft.js | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| CKEditor 5 | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| TinyMCE (iframe) | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| CodeMirror 5 | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| CodeMirror 6 | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| Monaco (EditContext) | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| Monaco (textarea) | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| Ace | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| Trix | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| React controlled textarea | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| React, renders every 50 ms | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| Vue textarea | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| Svelte bound textarea | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| Angular reactive form | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| open shadow DOM, two levels | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| closed shadow DOM, two levels | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| contenteditable in closed shadow DOM | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| same-origin iframe | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| srcdoc iframe | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| about:blank iframe | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| button in iframe, box outside | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| designMode iframe | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| 10,000 nodes, composer replaced every 50 ms | pass | pass | pass | pass | n/a | pass | pass | pass | pass |

## Buttons

| Button | Ours | Result |
|---|---|---|
| `<button aria-label="Dictate"><svg/></button>` | yes | pass |
| `<button aria-label="Dictate button" aria-pressed="false"><svg/></button>` | yes | pass |
| `<button title="Spracheingabe"><svg/></button>` | yes | pass |
| `<button aria-label="音声入力">🎤</button>` | yes | pass |
| `<div role="button" tabindex="0" aria-label="Search by voice"><span>🎤</span></div>` | yes | pass |
| `<button><svg/></button>` | yes | pass |
| `<button><i class="fa fa-microphone"></i></button>` | yes | pass |
| `<button><span class="material-icons">mic</span></button>` | yes | pass |
| `<button data-testid="composerSpeechToTextButton"><svg/></button>` | yes | pass |
| `<button><svg/></button>` | yes | pass |
| `<button aria-label="Microphone"><svg/></button>` | yes | pass |
| `<span class="voice-input-icon" style="cursor:pointer;display:inline-block;width:30px;height:30px"><svg/></span>` | yes | pass |
| `<button><span style="position:absolute;clip-path:inset(50%)">Voice typing</span><svg/></button>` | yes | pass |
| `<button><svg/> Dictate</button>` | yes | pass |
| `<button aria-label="Translate by voice"><svg/><span style="opacity:0">Busy</span></button>` | yes | pass |
| `<button aria-label="Dictate" disabled><svg/></button>` | no | pass |
| `<button aria-label="Mute microphone"><svg/></button>` | no | pass |
| `<button aria-label="Turn off microphone (ctrl + d)"><svg/></button>` | no | pass |
| `<button aria-label="Microphone" aria-pressed="true"><svg/></button>` | no | pass |
| `<button aria-label="Microphone"><svg/></button><button aria-label="Turn off camera"></button><button aria-label="Leave call"></button>` | no | pass |
| `<button><svg/></button><button aria-label="Turn off camera"></button><button aria-label="Leave call"></button>` | no | pass |
| `<button aria-label="Record voice message"><svg/></button>` | no | pass |
| `<button aria-label="Sprachnachricht aufnehmen"><svg/></button>` | no | pass |
| `<button aria-label="Start voice mode"><svg/></button>` | no | pass |
| `<button aria-label="Talk to assistant live"><svg/></button>` | no | pass |
| `<button aria-label="Identify song"><svg/></button>` | no | pass |
| `<button aria-label="Stop dictation"><svg/></button>` | no | pass |
| `<button aria-label="Read aloud">🔊</button>` | no | pass |
| `<button aria-label="Podcasts"><svg/></button>` | no | pass |
| `<a href="/podcasts"><svg/></a>` | no | pass |
| `<button aria-label="Microsoft account">M</button>` | no | pass |
| `<button aria-label="Search by voice"><svg/></button> (no text box)` | no | pass |
| `<button aria-label="Press and hold to record"><svg/></button>` | yes | pass |
| `<button aria-label="Press and hold to record" aria-pressed="false"><svg/></button>` | yes | pass |
| `<button aria-label="Press and hold to record"><svg/></button> (no text box)` | no | pass |
| `<div style="height:300px"></div><button aria-label="Press and hold to record"><svg/></button>` | no | pass |
| `<button aria-label="Press and hold to record"><svg/></button><button aria-label="Turn off camera"></button><button aria-label="Leave call"></button>` | no | pass |
| `<button aria-label="Hold to record a voice message"><svg/></button>` | no | pass |
| `<button aria-label="Hold to talk"><svg/></button>` | no | pass |
| `<button aria-label="Record"><svg/></button>` | no | pass |
| `<button aria-label="Start recording">⏺</button>` | no | pass |
| `<button aria-label="Record screen">⏺</button>` | no | pass |
| `<button>Hold to record</button>` | no | pass |
| `<button aria-label="Talk with Claude"><svg/></button>` | no | pass |
| `<a data-tooltip="Clear Dictation Notepad" href="#" class="btn btn-clear"><span>Clear</span></a>` | no | pass |
| `<a href="#" class="btn-mic btn"><span class="listen">Start</span></a>` | yes | pass |
| `<span role="button" class="accept" style="cursor:pointer"><img title="Accept dictated text" alt="Accept text button" width="30" height="30"></span>` | no | pass |
| `<div role="button" id="mic" title="Start / stop" style="width:30px;height:30px"></div>` | yes | pass |
| `<button id="mic-launcher">Test my mic</button>` | no | pass |
| `<button>Click here to allow access to microphone identifiers</button>` | no | pass |
| `<a href="#speech-recognition-modes">Speech Recognition Modes</a>` | no | pass |
| `<nav><a href="#">Dictate</a></nav>` | no | pass |
| `<a href="#" class="google-anno" data-google-vignette="false">microphone</a>` | no | pass |
| `<span tabindex="0" role="combobox" aria-expanded="false" aria-label="dropdownlist"><select id="stt-styling"><option>Style</option></select></span>` | no | pass |
| `<button role="tab">Speech to Text</button>` | no | pass |
| `<a href="#" id="ca-talk-sticky-header"><span class="mw-ui-icon-speechBubbles">T</span></a>` | no | pass |
| `<button aria-label="Speech Recognize" aria-pressed="false"><svg/></button>` | yes | pass |
| `<button aria-label="Speech Recognize" aria-haspopup="true">v</button>` | no | pass |
| `<button aria-expanded="false">Voice to text in other apps</button>` | no | pass |
| `<button aria-label="Copy URL for microphone icon">Font Awesome</button>` | no | pass |

## Site keeps its own dictation

| Case | Result |
|---|---|
| Verenu not running: says so | pass |
| Verenu busy: says so | pass |
| Verenu not set up: says so | pass |
| token revoked in Verenu: says so | pass |
| Verenu not running, with the keyboard | pass |
| never connected: says so | pass |
| native host not installed | pass |
| Verenu quits after hover, click is replayed | pass |
| Verenu becomes busy after hover, click is replayed | pass |
| start takes too long, click is replayed | pass |
| site turned off | pass |
| extension gone, its old script still in the page | pass |

## Recording

| Case | Result |
|---|---|
| Enter and Space on the button | pass |
| touch | pass |
| a double click starts once and does not stop | pass |
| Escape cancels and the page does not see it | pass |
| Escape cancels while the caret is in an editor iframe | pass |
| no bar of ours: the page has nothing of us to see or hide | pass |
| held: records until it is let go | pass |
| held and let go before Verenu answered | pass |
| a slow click is still a click | pass |
| a held press while recording stops once | pass |
| held with a finger | pass |
| navigating away cancels | pass |
| closing the tab cancels | pass |
| stopped from Verenu, the text still lands | pass |
| cancelled from Verenu | pass |
| host crashes while recording | pass |
| Verenu quits while recording | pass |
| access revoked while recording | pass |
| nothing heard: only Verenu's pill says it | pass |
| too short: only Verenu's pill says it | pass |
| too quiet: only Verenu's pill says it | pass |
| could not transcribe: only Verenu's pill says it | pass |
| slow result: we wait, and show nothing | pass |
| after an update, open pages work again, and only once | pass |
| a click faster than Verenu can answer is taken, and given back if Verenu is closed | pass |

## Text box

| Case | Result |
|---|---|
| right box: beats the focused search box | pass |
| right box: last focused in the form | pass |
| right box: editor, not the font size field | pass |
| right box: nearest when nothing is shared | pass |
| a site rule picks the button and the box, or leaves the button alone | pass |
| replaces the selection | pass |
| caret kept when the box lost focus | pass |
| text over maxlength: offers Copy, and the page cannot read it | pass |
| box became read-only: offers Copy | pass |
| box disappeared: offers Copy | pass |
| text is never treated as HTML | pass |
| bare microphone far from any box: left to the site | pass |
| box in a closed drawer | pass |
| box beside the visible part of its panel | pass |
| box in a folded panel | pass |
| box in a faded out panel | pass |
| drawer that closes while recording: offers Copy | pass |
| button in a dialog over a link | pass |

## All sites

| Case | Result |
|---|---|
| never asks, on a new site or in a frame of another one | pass |
| a site that is off stays off, also as a frame | pass |
| a frame without an origin is still left alone | pass |
| without the browser's permission the choice does not count | pass |
| permission taken back: open pages stop at once | pass |
| popup: choose it, turn one site off, and go back | pass |
| popup: the browser's question comes from our own window, and only a yes counts | pass |

## Permission

| Case | Result |
|---|---|
| first use asks in our own window, then remembers | pass |
| "Do not allow" gives the click back and is remembered | pass |
| closing the question gives the click back and decides nothing | pass |
| question about a very long name | pass |
| a frame from another origin does not inherit the page's permission | pass |
| a frame without an origin is left alone | pass |

## Claude

| Case | Result |
|---|---|
| Duet, "Press and hold to record": click, and click again | pass |
| Duet, "Press and hold to record": hold | pass |
| Duet, "Press and hold to record": finish and cancel in Verenu's pill, and Escape | pass |
| Duet, "Press and hold to record": the call stays the site's | pass |
| Duet, "Press and hold to record": Verenu closed, the site gets the real press | pass |
| normal box, "Dictate": click, and click again | pass |
| normal box, "Dictate": hold | pass |
| normal box, "Dictate": finish and cancel in Verenu's pill, and Escape | pass |
| normal box, "Dictate": the call stays the site's | pass |
| normal box, "Dictate": Verenu closed, the site gets the real press | pass |

## Several boxes

| Case | Result |
|---|---|
| Claude Duet with a side chat: main microphone, click | pass |
| Claude Duet with a side chat: main microphone, hold | pass |
| Claude Duet with a side chat: side microphone, click | pass |
| Claude Duet with a side chat: side microphone, hold | pass |
| all in one container: main microphone, click | pass |
| all in one container: main microphone, hold | pass |
| all in one container: side microphone, click | pass |
| all in one container: side microphone, hold | pass |
| panel with a see-through color over a link: main microphone, click | pass |
| panel with a see-through color over a link: main microphone, hold | pass |
| panel with a see-through color over a link: side microphone, click | pass |
| panel with a see-through color over a link: side microphone, hold | pass |
| panel that opens later: main microphone, click | pass |
| panel that opens later: main microphone, hold | pass |
| panel that opens later: side microphone, click | pass |
| panel that opens later: side microphone, hold | pass |
| the panel closes while recording: offers Copy, and the main box stays empty | pass |
| the panel draws its box anew while recording | pass |

## Grok

| Case | Result |
|---|---|
| bot chat, reached without a page load | pass |
| its button starts on press | pass |
| its bar floats over a link in the chat | pass |
| its box is far from the button | pass |
| its button has a muted color | pass |

## Tabs that were already open

| Case | Result |
|---|---|
| installed or updated: the microphone works without a refresh | pass |
| switched to All sites: the microphone works without a refresh | pass |

## Hostile pages

| Case | Result |
|---|---|
| made-up clicks and keys do nothing | pass |
| see-through button over another one | pass |
| page-sized button | pass |
| "Play video" labeled "Dictate" | pass |
| label elsewhere that clicks the button | pass |
| button that jumps under the pointer | pass |
| picture painted over the button: a new site still has to ask | pass |
| made-up messages reach nobody | pass |
| page that rewired the DOM | pass |
| content scripts cannot read the token | pass |
| the extension cannot use the network | pass |
| focus moved to the button while the user types | pass |
| button that jumps under a finger | pass |
| button without a face over another one | pass |
| button that became another one is not pressed for the user | pass |
| page that stops our copy: the message stays | pass |
| document.open() while recording: cancelled | pass |

## Our own windows

| Case | Result |
|---|---|
| connect shows the code and waits for Verenu | pass |
| connect shows our ID until Verenu knows us | pass |
| connect, denied | pass |
| connect, Verenu not running | pass |
| popup: a site is on only after Chrome granted it | pass |
| popup: this site, the list and disconnecting | pass |
| popup: its corners take the color of the website behind them, short and tall | pass |

## Public sites

111 pages, visited once each on 2026-12-26 in headless Chromium: signed out, with a new profile and a fake Verenu host. The page's
microphone calls were stubbed. Nothing was submitted. "Command" means that the page had no button to press, so the
keyboard command was used. That command no longer exists; those rows still show that the text box takes the text.

**Measured** says when. "before" rows (76) were measured before the last changes to detection, text boxes and insertion, and
were not repeated. "after" rows (35) were repeated with them. A timeout or a blocked page is not a pass.

| Site | Button found | Wrong buttons | Text once in the box | Site saw nothing | Site's own works without Verenu | Measured | Notes |
|---|---|---|---|---|---|---|---|
| [Google Search](https://www.google.com/) | yes | none | yes (button) | yes | yes | after |  |
| [YouTube](https://www.youtube.com/) | yes | none | yes (button) | yes | yes | after |  |
| [Google Translate](https://translate.google.com/?sl=en&tl=es&op=translate) | yes | none | yes (button) | yes | yes | after | with "Detect language" the site disables its mic, and the extension leaves it alone |
| [Bing](https://www.bing.com/) | none on page | none | yes (command) | - | - | before | home page had no mic for this browser |
| [DuckDuckGo](https://duckduckgo.com/) | none on page | none | yes (command) | - | - | before |  |
| [DeepL](https://www.deepl.com/en/translator) | none on page | none | yes (command) | - | - | before | "Translate speech" is a link to a product page, correctly left alone |
| [Yandex Translate](https://translate.yandex.com/) | not tested | - | not tested | - | - | before | Timeout 25000ms exceeded. |
| [Yandex](https://yandex.com/) | not tested | - | not tested | - | - | before | Timeout 25000ms exceeded. |
| [Papago (Naver)](https://papago.naver.com/) | none on page | none | yes (command) | - | - | before |  |
| [Naver](https://www.naver.com/) | none on page | none | yes (command) | - | - | before |  |
| [Baidu](https://www.baidu.com/) | yes | none | yes (button) | yes | yes | after |  |
| [Baidu Translate](https://fanyi.baidu.com/) | none on page | none | yes (command) | - | - | before | Slate editor |
| [Google Maps](https://www.google.com/maps) | none on page | none | yes (command) | - | - | before |  |
| [Amazon](https://www.amazon.com/) | none on page | none | yes (command) | - | - | before |  |
| [Flipkart](https://www.flipkart.com/) | none on page | none | yes (command) | - | - | before | banner for microphones, left alone |
| [Walmart](https://www.walmart.com/) | none on page | none | yes (command) | - | - | before |  |
| [Home Depot](https://www.homedepot.com/) | none on page | none | yes (command) | - | - | before |  |
| [IndiaMART](https://www.indiamart.com/) | none on page | none | yes (command) | - | - | before |  |
| [JioMart](https://www.jiomart.com/) | not tested | - | not tested | - | - | before | blocked |
| [Justdial](https://www.justdial.com/) | not tested | - | not tested | - | - | before | net::ERR_HTTP2_PROTOCOL_ERROR at https://www.justdial.com/ |
| [Reverso](https://www.reverso.net/text-translation) | not tested | - | not tested | - | - | before | blocked |
| [SpanishDict](https://www.spanishdict.com/translation) | none on page | none | yes (command) | - | - | before |  |
| [Brave Search](https://search.brave.com/) | yes | none | yes (button) | yes | yes | after |  |
| [YouTube Music](https://music.youtube.com/) | none on page | none | no box | - | - | before | site only shows an "update your browser" page |
| [ChatGPT](https://chatgpt.com/) | not tested | - | not tested | - | - | before | blocked |
| [Copilot](https://copilot.microsoft.com/) | none on page | none | no box | - | - | before | redirects to a sign-in page |
| [Gemini](https://gemini.google.com/app) | yes | none | yes (button) | yes | yes | after | Quill editor |
| [Perplexity](https://www.perplexity.ai/) | yes | none | yes (button) | yes | yes | after | "Use voice mode" next to it was left alone, correctly |
| [Grok](https://grok.com/) | none on page | none | yes (command) | - | - | before | no mic signed out |
| [Mistral Le Chat](https://chat.mistral.ai/chat) | not tested | - | not tested | - | - | before | blocked |
| [DeepSeek](https://chat.deepseek.com/) | not tested | - | not tested | - | - | before | blocked |
| [Duck.ai](https://duck.ai/) | yes | none | yes (button) | yes | yes | after |  |
| [HuggingChat](https://huggingface.co/chat/) | yes | none | not tested, needs sign-in | - | - | after | the button is recognized now. The welcome dialog covers the page and leads to a sign-in page, so it was not pressed |
| [Meta AI](https://www.meta.ai/) | none on page | none | yes (command) | - | - | before | page renders although the status is 403 |
| [Qwen Chat](https://chat.qwen.ai/) | none on page | none | yes (command) | - | - | before | "Voice mode" left alone, correctly |
| [Kimi](https://www.kimi.com/) | yes | none | yes (button) | yes | yes | after |  |
| [Z.ai](https://chat.z.ai/) | none on page | none | yes (command) | - | - | before |  |
| [Lumo](https://lumo.proton.me/) | none on page | none | no box | - | - | before | stayed on its loading screen |
| [Arena](https://lmarena.ai/) | not tested | - | not tested | - | - | before | blocked |
| [Venice](https://venice.ai/chat) | yes | none | yes (button) | yes | yes | after |  |
| [Chrome Web Speech demo](https://www.google.com/intl/en/chrome/demos/speech.html) | no, left alone | none | no box | - | - | before | results go into spans |
| [Speechnotes](https://speechnotes.co/dictate/) | yes | none | yes (button) | yes | not tested, an ad covered the button | after | site rule |
| [Dictation.io](https://dictation.io/speech) | yes | none | yes (button) | yes | yes | after | rerun used the keyboard command |
| [SpeechTexter](https://www.speechtexter.com/) | yes | none | yes (button) | yes | not tested, an ad covered the button | after |  |
| [TalkTyper](https://talktyper.com/) | yes | none | yes (button) | yes | yes | after |  |
| [Voice Notebook](https://voicenotebook.com/) | not tested | - | not tested | - | - | before | Timeout 25000ms exceeded. |
| [Kendo SpeechToTextButton](https://demos.telerik.com/kendo-ui/speechtotextbutton/index) | yes | none | yes (button) | yes | yes | after |  |
| [Syncfusion Speech to Text](https://ej2.syncfusion.com/demos/speech-to-text/default/) | yes | none | yes (button) | yes | yes | after |  |
| [AI Elements speech input](https://elements.ai-sdk.dev/components/speech-input) | left alone | none | not taken over | - | not measured | after | its only text box is in a closed panel, so the site keeps its button |
| [assistant-ui](https://www.assistant-ui.com/) | yes | none | yes (button) | yes | yes | after | the first mic on the page is part of a picture and takes no clicks; the live chat below it was tested |
| [Deep Chat](https://deepchat.dev/) | yes | none | yes (button) | yes | yes | after | open shadow DOM |
| [DevExtreme SpeechToText](https://js.devexpress.com/Vue/Demos/WidgetsGallery/Demo/SpeechToText/Overview/MaterialBlueDark/) | yes | none | yes (button) | yes | yes | after | button and box are in an iframe |
| [Telerik ASP.NET Core](https://demos.telerik.com/aspnet-core/speechtotextbutton) | yes | none | yes (button) | yes | yes | after |  |
| [Notevibes](https://notevibes.com/speech-to-text) | yes | none | yes (button) | yes | yes | after |  |
| [Superwhisper web](https://superwhisper.com/voice-to-text-online) | no, left alone | none that can start (1 wide FAQ row matches) | no box for it | - | - | before | results are not in a text box |
| [Laxis](https://www.laxis.com/tools/voice-to-text/) | yes | none that can start (4 wide FAQ rows match) | yes (button) | yes | yes | after |  |
| [DeepAI voice](https://deepai.org/voice) | none on page | none | no box | - | - | before | voice calls only, left alone |
| [Lexical playground](https://playground.lexical.dev/) | yes | none | yes (button) | yes | yes | after |  |
| [ProseMirror](https://prosemirror.net/examples/basic/) | none on page | none | yes (command) | - | - | before |  |
| [TipTap template](https://template.tiptap.dev/preview/templates/simple) | none on page | none | yes (command) | - | - | before |  |
| [Slate](https://www.slatejs.org/examples/richtext) | none on page | none | yes (command) | - | - | before |  |
| [Quill](https://quilljs.com/playground/snow) | none on page | none | yes (command), in the page's code pane, not in Quill | - | - | before | the script tested the code pane (CodeMirror 6) next to Quill; Quill itself passed on Gemini and Dictation.io |
| [Draft.js](https://draftjs.org/) | none on page | none | yes (command) | - | - | before |  |
| [CKEditor 5](https://ckeditor.com/ckeditor-5/demo/feature-rich/) | none on page | none | yes (command) | - | - | before |  |
| [TinyMCE](https://www.tiny.cloud/docs/tinymce/latest/basic-example/) | none on page | none | yes (command) | - | - | before |  |
| [CodeMirror 6](https://codemirror.net/try/) | none on page | none | yes (command) | - | - | before |  |
| [CodeMirror 5](https://codemirror.net/5/) | none on page | none | yes (command) | - | - | before |  |
| [Monaco](https://microsoft.github.io/monaco-editor/playground.html) | none on page | none | yes (command) | - | - | before |  |
| [Trix](https://trix-editor.org/) | none on page | none | yes (command) | - | - | before |  |
| [Editor.js](https://editorjs.io/) | none on page | none | not tested, no box found | - | - | before | the page shows no live editor to this browser, only pictures |
| [Froala](https://froala.com/wysiwyg-editor/) | none on page | none | yes (command) | - | - | before |  |
| [Summernote](https://summernote.org/) | none on page | none | yes (command) | - | - | before |  |
| [Jodit](https://xdsoft.net/jodit/) | yes | none | yes (button) | yes | yes | after |  |
| [Milkdown](https://milkdown.dev/playground) | none on page | none | yes (command) | - | - | before | shows the same document in two panes, so the text is visible in both |
| [BlockNote](https://www.blocknotejs.org/demo) | none on page | none | yes (command) | - | - | after | the space before the text is kept |
| [Plate](https://platejs.org/blocks/playground) | none on page | none | yes (command), but the spaces around it are lost | - | - | after | the demo shows headings twice |
| [Novel](https://novel.sh/) | none on page | none | no box | - | - | before | the site itself crashed: "Application error" |
| [Ace](https://ace.c9.io/) | none on page | none | yes (command) | - | - | after | the space before the text is kept |
| [StackEdit](https://stackedit.io/app) | none on page | none | yes (command) | - | - | before |  |
| [Dillinger](https://dillinger.io/) | none on page | none | yes (command) | - | - | before |  |
| [Trumbowyg](https://alex-d.github.io/Trumbowyg/) | none on page | none | yes (command) | - | - | before |  |
| [Wikipedia sandbox (VisualEditor)](https://en.wikipedia.org/wiki/Wikipedia:Sandbox?veaction=edit) | none on page | none | no box: the user is told before talking | - | - | after | the caret was on a template. A normal paragraph was not tested |
| [TypeScript playground](https://www.typescriptlang.org/play/) | none on page | none | yes (command) | - | - | before |  |
| [Google Meet](https://meet.google.com/) | no dictation button | none visible | not tested | - | - | before | landing page; a hidden search assistant has a real "Use microphone" button |
| [Jitsi Meet](https://meet.jit.si/) | no dictation button | none | not tested | - | - | before |  |
| [Whereby](https://whereby.com/) | no dictation button | none | not tested | - | - | before |  |
| [MiroTalk](https://p2p.mirotalk.com/newcall) | no dictation button | none | not tested | - | - | before |  |
| [VDO.Ninja](https://vdo.ninja/) | no dictation button | 2 hidden buttons | not tested | - | - | before |  |
| [Online Voice Recorder](https://online-voice-recorder.com/) | no dictation button | none that can start (3 Google ad links match, no box) | not tested | - | - | before |  |
| [Vocaroo](https://vocaroo.com/) | no dictation button | none | not tested | - | - | before |  |
| [SpeakPipe recorder](https://www.speakpipe.com/voice-recorder) | no dictation button | none | not tested | - | - | before |  |
| [WebRTC record sample](https://webrtc.github.io/samples/src/content/getusermedia/record/) | no dictation button | none | not tested | - | - | before |  |
| [MicTests](https://mictests.com/) | no dictation button | none | not tested | - | - | after |  |
| [OnlineMicTest](https://www.onlinemictest.com/) | no dictation button | none | not tested | - | - | before |  |
| [Webcam Mic Test](https://webcammictest.com/check-mic.html) | no dictation button | none that can start (10 Google ad links match, no box) | not tested | - | - | before |  |
| [Shazam](https://www.shazam.com/) | no dictation button | none | not tested | - | - | before |  |
| [AHA Music](https://www.aha-music.com/identify-songs-music-recognition-online) | no dictation button | none | not tested | - | - | before | "Record Now" left alone |
| [Midomi](https://www.midomi.com/) | no dictation button | none | not tested | - | - | before | now redirects to the SoundHound page |
| [SoundCloud](https://soundcloud.com/discover) | no dictation button | none | not tested | - | - | before |  |
| [Apple Podcasts](https://podcasts.apple.com/us/browse) | no dictation button | none | not tested | - | - | before |  |
| [Spotify](https://open.spotify.com/) | no dictation button | none | not tested | - | - | before |  |
| [Shure microphones](https://www.shure.com/en-US/products/microphones) | no dictation button | none | not tested | - | - | before |  |
| [Sweetwater microphones](https://www.sweetwater.com/shop/studio-recording/microphones/) | not tested | - | not tested | - | - | before | blocked |
| [Thomann microphones](https://www.thomannmusic.com/microphones.html) | no dictation button | none | not tested | - | - | before |  |
| [Font Awesome mic icon](https://fontawesome.com/icons/microphone) | no dictation button | none that can start (1 matches, no box) | not tested | - | - | before |  |
| [Lucide mic icon](https://lucide.dev/icons/mic) | no dictation button | none that can start (no text box close by) | not tested | - | - | after |  |
| [Bootstrap mic icon](https://icons.getbootstrap.com/icons/mic/) | no dictation button | **4 example buttons** next to example text boxes | not tested | - | - | after |  |
| [Google Fonts icons](https://fonts.google.com/icons?icon.query=mic) | no dictation button | none that can start (3 matches, too tall) | not tested | - | - | before |  |
| [Emojipedia microphone](https://emojipedia.org/microphone) | no dictation button | **the emoji itself**, which can be clicked and is close to the search box | not tested | - | - | after |  |
| [TTSMP3](https://ttsmp3.com/) | no dictation button | none | not tested | - | - | before |  |
| [ElevenLabs](https://elevenlabs.io/) | no dictation button | none | not tested | - | - | after |  |

### Cannot be fixed

- Chrome Web Speech demo, Superwhisper web, DeepAI voice, AI Elements: the page has no text box for the result, so the site keeps its button.
- ChatGPT, Mistral Le Chat, DeepSeek, Arena, JioMart, Reverso, Sweetwater: blocked the automated browser. Untested, not failed.
- Yandex, Yandex Translate, Voice Notebook, Justdial: did not load. Untested.
- Copilot and the composer of HuggingChat need a sign-in. Untested.
- Bootstrap Icons and Emojipedia show microphones that look exactly like dictation buttons, close to a text box.
