# Test results

Written by `npm run results`. 367 of 367 checks passed, in Chromium with a fake Verenu host.

## Text boxes

Each row is a page with the real library. "Text once in model" reads the editor's own state, not the page. "Caret" types a
character afterwards and looks where it goes. "Undo" presses Ctrl+Z until the old text is back, at most four times. "Site button"
turns Verenu off and checks that the site gets every event of the click. "n/a" means that the box has one line, or that the page
replaces the box and with it the undo history.

| Box | button found | text once in model | site saw nothing | caret after text | undo | lines, emoji, RTL | 4,000 characters | site button works without Verenu |
|---|---|---|---|---|---|---|---|---|
| textarea | pass | pass | pass | pass | pass | pass | pass | pass |
| input type=text | pass | pass | pass | pass | pass | n/a | n/a | pass |
| input type=search | pass | pass | pass | pass | pass | n/a | n/a | pass |
| input type=url | pass | pass | pass | pass | pass | n/a | n/a | pass |
| input type=tel | pass | pass | pass | pass | pass | n/a | n/a | pass |
| input type=email | pass | pass | pass | pass | pass | n/a | n/a | pass |
| input type=number | pass | pass | pass | pass | pass | n/a | n/a | pass |
| contenteditable | pass | pass | pass | pass | pass | pass | pass | pass |
| contenteditable=plaintext-only | pass | pass | pass | pass | pass | pass | pass | pass |
| Lexical | pass | pass | pass | pass | pass | pass | pass | pass |
| ProseMirror (Enter sends) | pass | pass | pass | pass | pass | pass | pass | pass |
| TipTap (Enter sends) | pass | pass | pass | pass | pass | pass | pass | pass |
| Slate | pass | pass | pass | pass | pass | pass | pass | pass |
| Quill | pass | pass | pass | pass | pass | pass | pass | pass |
| Draft.js | pass | pass | pass | pass | pass | pass | pass | pass |
| CKEditor 5 | pass | pass | pass | pass | pass | pass | pass | pass |
| TinyMCE (iframe) | pass | pass | pass | pass | pass | pass | pass | pass |
| CodeMirror 5 | pass | pass | pass | pass | pass | pass | pass | pass |
| CodeMirror 6 | pass | pass | pass | pass | pass | pass | pass | pass |
| Monaco (EditContext) | pass | pass | pass | pass | pass | pass | pass | pass |
| Monaco (textarea) | pass | pass | pass | pass | pass | pass | pass | pass |
| Trix | pass | pass | pass | pass | pass | pass | pass | pass |
| React controlled textarea | pass | pass | pass | pass | pass | pass | pass | pass |
| React, renders every 50 ms | pass | pass | pass | pass | pass | pass | pass | pass |
| Vue textarea | pass | pass | pass | pass | pass | pass | pass | pass |
| Svelte bound textarea | pass | pass | pass | pass | pass | pass | pass | pass |
| Angular reactive form | pass | pass | pass | pass | pass | pass | pass | pass |
| open shadow DOM, two levels | pass | pass | pass | pass | pass | pass | pass | pass |
| closed shadow DOM, two levels | pass | pass | pass | pass | pass | pass | pass | pass |
| contenteditable in closed shadow DOM | pass | pass | pass | pass | pass | pass | pass | pass |
| same-origin iframe | pass | pass | pass | pass | pass | pass | pass | pass |
| srcdoc iframe | pass | pass | pass | pass | pass | pass | pass | pass |
| about:blank iframe | pass | pass | pass | pass | pass | pass | pass | pass |
| button in iframe, box outside | pass | pass | pass | pass | pass | pass | pass | pass |
| designMode iframe | pass | pass | pass | pass | pass | pass | pass | pass |
| 10,000 nodes, composer replaced every 50 ms | pass | pass | pass | pass | n/a | pass | pass | pass |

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

## Site keeps its own dictation

| Case | Result |
|---|---|
| Verenu not running | pass |
| Verenu busy | pass |
| Verenu not set up | pass |
| token revoked in Verenu | pass |
| never connected | pass |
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
| Stop and Cancel in the pill | pass |
| navigating away cancels | pass |
| closing the tab cancels | pass |
| stopped from Verenu, the text still lands | pass |
| cancelled from Verenu | pass |
| host crashes while recording | pass |
| Verenu quits while recording | pass |
| access revoked while recording | pass |
| nothing heard | pass |
| slow result shows that Verenu is writing | pass |
| after an update, open pages work again, and only once | pass |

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
| keyboard command in a page without a button | pass |
| keyboard command without a text box | pass |

## Permission

| Case | Result |
|---|---|
| first use asks in our own window, then remembers | pass |
| "Do not allow" gives the click back and is remembered | pass |
| closing the question gives the click back and decides nothing | pass |
| a frame from another origin does not inherit the page's permission | pass |
| a frame without an origin is left alone | pass |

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

## Our own windows

| Case | Result |
|---|---|
| connect shows the code and waits for Verenu | pass |
| connect, denied | pass |
| connect, Verenu not running | pass |
| popup: this site, the list and disconnecting | pass |
