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
