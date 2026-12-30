# Verenu for Chrome

Dictate on websites with [Verenu](https://github.com/Verenu/Verenu) on your own computer.

- **A site with its own dictation button:** click that button. Verenu does the dictation instead of the site.
- **A text box without one:** click the small Verenu microphone beside the box you are typing in.
- **Anywhere:** press `Ctrl+Alt+D` in a text box.

Click or press the same thing again to stop, and the text goes into the box. Press Escape to cancel. You can also hold
a site's button or our microphone while you speak, and let go to stop. Verenu's own pill shows the recording, with cancel
and finish.

If Verenu is closed, not connected or busy, a short message says so. The site's own button then does what the
site made it do.

## Install in Ardia

1. You need a Verenu version with dictation for other apps. Open Ardia once before you connect, so that Verenu
   can find its profile.
2. Open `ardia://extensions`, turn on **Developer mode**, choose **Load unpacked** and pick the `extension`
   folder of this repository. There is nothing to build. Keep the folder: Ardia loads the extension from it.
3. Open the extension. In Ardia it is behind the site controls button at the right end of the address bar.
   Choose **Connect** and copy the ID that it shows.
4. In Verenu, open **Settings > Integrations > Browser apps** and add the ID. It stays the same when you update or
   move the extension, so you do this once.
5. Back in the browser, choose **Try again**. Verenu shows a code. Allow it if it is the same as the one in the
   browser window.
6. Open a website, open the extension again, and choose **All sites**, or turn on only this site. A small window
   opens. Choose **Continue**, then **Allow** in the browser's own question.

If Verenu does not list Ardia yet, step 4 still works when Verenu also finds Google Chrome: Ardia reads the
file that Verenu writes for Chrome. You do not need to restart Ardia.

In Chrome, Chromium, Brave, Edge and Vivaldi the steps are the same, but the page is `chrome://extensions` and the
icon is in the toolbar.

Tabs that are already open work without a refresh. After you update the files with `git pull`, press the reload button
of the extension on `ardia://extensions`.

## Choices in the popup

| Choice | What it does |
|---|---|
| **Turn on for** this site | Uses Verenu on this site. Off always wins, also with **All sites**. |
| **Microphone in its text boxes** | Hides our microphone on this site only. |
| **Ask on each site** | The default. You turn on each site yourself. |
| **All sites** | The browser asks once for every site. After that nothing asks again, so a bad site could disguise its button and get the text of what you say. |
| **Microphone in text boxes that have none** | Hides our microphone everywhere. |
| **Start and stop with** | Changes the shortcut or turns it off. It needs two of Ctrl, Alt, Shift and Super with another key, or a function key. |

Our microphone only appears in the box you are in, and only in fields for running text: not in fields for
passwords, codes, cards, email addresses, numbers or other single things. It stays away if the site has a
dictation button for that box, or if there is no free place beside it. The shortcut works there too.

**Dictate into the text box** in the popup works on a site that you did not turn on. It asks you first.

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
- A page cannot start a recording without your click or key press. It has to be the shortcut, our own microphone, or
  what looks like a dictation button, on a site you allowed. A site you allowed can still disguise its button, so
  only allow sites you trust.
- With **Ask on each site**, an embedded frame from another site needs its own permission, for each page it is
  embedded in. With **All sites**, frames may use Verenu too. A site that is off is off as a frame as well.
- Our microphone must have been in its place for a moment, and the page must not have faded or moved it. The page
  cannot read it or see the click.
- The site gets the text you dictate there, like text you type. It arrives in the text box, always as plain text.
- The access token stays in the extension's service worker. Content scripts and pages cannot read it.
- The page must not have moved the button under the pointer, moved the focus to it, or made it see-through
  over another button.
- On a site where Verenu is on, the popup looks up the background color behind its corners. It reads nothing else there.
- Text never goes into a box the user cannot see, such as one in a closed drawer. If the box is gone when the
  text arrives, a message offers **Copy text**.
- Verenu shows its recording pill, with the site's name, for as long as it records. No page and no setting can hide it,
  and without it Verenu does not record. A site whose name Verenu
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
  A button named "Press and hold to record", as in Claude Duet, only counts by its exact name (`HOLD`) and beside a text
  box. "Record" by itself never does.
- `content/boxes.js` picks the text box and finds it again if the page replaces it.
- `content/insert.js` inserts the text and checks that it arrived. Rich editors get a paste event, because
  `insertText` breaks some of them. Plain fields get `insertText`, which keeps undo.
- `content/fields.js` says which fields are for running text. `content/mic.js` finds a free place beside the box for
  our own microphone. It has Verenu's icon and colors.
- `content/keys.js` compares and names shortcuts. The page gets none of the keys of ours. We listen in the page
  because Ardia on Linux does not pass an extension's own shortcuts on.
- `content/main.js` decides about a click at once, from a state that is refreshed while the pointer is on
  a button. From the first event on, the site sees either the whole click or none of it. If Verenu cannot
  start after all, the site gets the click again.
  A press that lasts a quarter of a second starts at once. If it lasted half a second, letting go stops.
- `pages/allow.js` asks for the browser's permission from a window of its own. Asked from the popup, the question
  opens under the popup, and in Ardia sometimes in a hidden window that nobody can answer.
- `pages/corners.js` rounds the popup. Ardia up to 0.2.53 leaves its corners square on Wayland. A popup cannot be
  see-through there, so its corners get the color of the website behind them.
- `background/sites.js` holds the choices per site, `background/settings.js` the others. `background/native.js`
  opens the connection when it is needed and closes it after 30 seconds. Closing it makes Verenu cancel whatever
  we started.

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
- A chat site whose button for voice messages is named exactly "Press and hold to record" gets Verenu too. Turn that site
  off in the popup to get its button back.
- With the keyboard, the button works after you moved to it with Tab or an arrow key, not when the page put
  the focus there.
- A site you allowed could paint a picture over its own button so that you do not know what you click. Verenu's
  pill still shows that it records.
- Text that a site cannot take, for example more than a field's maximum length, is offered with a
  **Copy text** button.
- Plate drops the spaces around the text, so it can run into the word next to it.
- If you close the question about a site without an answer, clicks there go to the site for a minute.
- Going back from **All sites** also takes back the permission for single sites. The browser does that; turn them on
  again in the popup.
- In Ardia up to 0.2.53 on Wayland, the popup's corners stay square on pages where Verenu is off or cannot run.
- A frame from another site only works with **All sites**, or if you turned on that site as well.
- The shortcut and our microphone work on pages the extension may run in. Browser pages, such as settings and
  extension stores, are not among them.
