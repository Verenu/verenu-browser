# Verenu for Chrome

Many sites have their own dictation button. This extension makes that button use
[Verenu](https://github.com/Verenu/Verenu) on your computer instead: click it, speak, click it
again, and the text goes into the site's text box. Press Escape to cancel.

If Verenu is not running, not connected or busy, the button does what the site made it do.

## Install

1. You need a Verenu version with dictation for other apps.
2. Open `chrome://extensions`, turn on Developer mode, choose **Load unpacked** and pick the
   `extension` folder of this repository. There is nothing to build. Keep the folder: Chrome loads the
   extension from it.
3. Click the Verenu icon in the toolbar, then **Connect**. The window shows the extension's ID. Copy it,
   and in Verenu add it under **Settings > Integrations > Browser apps**.
4. Choose **Try again**. Verenu shows a code. Approve if it is the same as the one in the Chrome window.
5. On a site with a dictation button, open the popup and choose **Turn on for this site**. You can
   also turn it on for all sites. Then you are asked once per site, in a window of the extension,
   before the first recording there.

For a page without a dictation button, click in a text box and use **Dictate into the text box** in the
popup, or give the command a shortcut at `chrome://extensions/shortcuts`. It has none by default.

## Permissions

| Permission | Why |
|---|---|
| `nativeMessaging` | To talk to Verenu. It is the only way out of the extension. |
| `storage` | To remember the connection and the sites you chose. |
| `scripting` | To run on the sites you turned on, and on no others. |
| `activeTab` | To see which site you are on when you open the popup, and to dictate there on request without a lasting permission. |
| `https://*/*`, `http://*/*` (optional) | Not asked at install. Chrome asks when you turn on a site, or all sites. |

The extension does not run in Incognito, so it never remembers a site from there.

## Privacy and security

- There is no analytics, no remote code and no network request. For the extension's own pages and its service
  worker, the content security policy also blocks them.
- A page cannot start a recording without your click or key press. It has to be on what looks like a dictation
  button, and on a site you allowed. A site you allowed can still disguise its button, so only allow sites you
  trust. An embedded frame from another site needs its own permission, for each
  page it is embedded in.
- The site gets the text you dictate there, like text you type. It arrives in the text box, always as plain text.
- The access token stays in the extension's service worker. Content scripts and pages cannot read it.
- The page must not have moved the button under the pointer, moved the focus to it, or made it see-through
  over another button. If it hides or removes our recording pill, the recording is cancelled.
- Text never goes into a box the user cannot see, such as one in a closed drawer. If the box is gone when the
  text arrives, the pill offers **Copy text**.
- Verenu shows its recording pill, with the site's name, for as long as it records. A site whose name Verenu
  cannot show, such as one with an underscore or a bare IPv6 address, keeps its own dictation.

## How it works

```
page          content/main.js        background/main.js        Verenu
button click --> is it ours? ---------> dictation.js ---------> native messaging host
text box <------ insert.js <----------- text                    com.verenu.dictation
```

- `content/rules.js` is the list of words, ids and drawings that make a dictation button, and what must
  be left alone: mute buttons, voice messages, live conversation, music recognition. Add exceptions for a
  site to `SITES` at its end. `detect.js` applies the rules.
- `content/boxes.js` picks the text box and finds it again if the page replaces it.
- `content/insert.js` inserts the text and checks that it arrived. Rich editors get a paste event, because
  `insertText` breaks some of them. Plain fields get `insertText`, which keeps undo.
- `content/main.js` decides about a click at once, from a state that is refreshed while the pointer is on
  a button. From the first event on, the site sees either the whole click or none of it. If Verenu cannot
  start after all, the site gets the click again.
- `background/sites.js` holds the choices per site. `background/native.js` opens the connection when it is
  needed and closes it after 30 seconds. Closing it makes Verenu cancel whatever we started.

## Development

There are no runtime dependencies. The code is plain JavaScript with types in JSDoc.

```bash
npm install
npm run typecheck        # needs tsc-rs; `npx -p typescript tsc -p .` does the same
npm test                 # unit tests, then all browser tests, with a fake Verenu
npm run results          # browser tests, and writes docs/RESULTS.md and docs/results.json
node test/run.mjs Quill  # only the checks that match
npm run survey -- https://example.com   # try public sites
```

The tests need Playwright's Chromium: `npx playwright-core install chromium`. They use a new profile in
`test-results/` and never touch your own browser. `test/fake-host.mjs` stands in for Verenu. Its first
lines list what it can be told to do. `test/survey.mjs` finds the buttons and boxes on public pages,
dictates into one, and writes a JSON file and screenshots to `test-results/survey/`. It never signs in or
submits.

`test/public-sites.md` holds the results of the public site survey. `npm run results` copies it into
`docs/RESULTS.md`.

A new editor or widget needs a page in `test/pages`, a line in `test/patterns.mjs`, and a new results file.

## Known limits

- Chrome and Chromium installed through Flatpak or Snap cannot start Verenu's helper.
- Google Docs and other editors that draw their text on a canvas are not supported. If there is no real
  text box, the site keeps its button.
- The first tap on a touch screen, or a click made faster than Verenu can answer, can still reach the site's
  own dictation.
- When the click is given back to the site it is a scripted click. A site that insists on real clicks ignores
  it, and you have to click again.
- A button that only shows a microphone, without a word or id about dictation, is used only if there is a
  text box close to it. Pages about microphone icons can still have such buttons.
- With the keyboard, the button works after you moved to it with Tab or an arrow key, not when the page put
  the focus there.
- A site you allowed could paint a picture over its own button so that you do not know what you click. Verenu's
  pill still shows that it records.
- Text that a site cannot take, for example more than a field's maximum length, is offered with a
  **Copy text** button.
- Plate drops the spaces around the text, so it can run into the word next to it.
- If you close the question about a site without an answer, clicks there go to the site for a minute.
- Turning off all sites also takes back the permission for single sites. Chrome does that; turn them on again
  in the popup.
- A frame from another site only works if you turned on all sites, or that site as well.
