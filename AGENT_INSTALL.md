# Install Verenu for Browsers for a user

These steps are for an AI agent that sets up the extension on its user's computer. Your user can follow them too.

You do the preparation and the checks. Your user does the steps marked **User**, because each one gives something access
to their browser or microphone. If you can control their screen and they ask you to, you may open the pages for them.
Leave the marked choices to them.

## Rules

- Do not edit the browser's profile, preferences or policies to install the extension.
- Do not add the ID to Verenu's files or write its native messaging file yourself. Verenu does that when the user adds the ID.
- Do not approve the connection, compare the code or allow a permission for the user.
- Do not close or restart the user's browser or Verenu without asking.
- Do not read cookies, history, passwords or page content. No step needs them.
- Never ask for an API key or a token. No step needs one.

## 1. Check the computer

1. Find out which system and which browser the user wants to use. It has to be a browser based on Chromium, version 119 or
   newer. Firefox and Safari do not work. If several fit, ask.
2. On Linux, check that the browser is not a Flatpak or Snap. Those cannot start Verenu. Tell the user and stop.
3. Check that [Verenu](https://github.com/Verenu/Verenu) is installed, set up and running. If it is missing, ask before you
   install it, and follow its [install guide](https://github.com/Verenu/Verenu/blob/master/docs/INSTALL.md).
4. **Settings > Integrations** in Verenu must have a **Browser apps** entry. Nightly 0.21.0-nightly.20261227.1 is known
   to have it. If it is missing, Verenu is too old: offer to update it.
5. Ask the user to open **Browser apps** in Verenu and read the list of browsers. If their browser says "not supported"
   or is not there, open it once and look again. If that does not help, update Verenu. Do not go on until it is listed.

## 2. Get the files

Clone the repository into a folder that stays, not a temporary one. The browser loads the extension from there every time
it starts. If a clone is already there, run `git pull --ff-only` in it instead.

```bash
git clone https://github.com/Verenu/verenu-browser.git
```

There is nothing to build and nothing to install with npm. Check that `extension/manifest.json` exists, and give the user
the full path of the `extension` folder. They need it in the next step.

## 3. Load the extension

**User:**

1. Open the browser's extensions page. `chrome://extensions` works in most browsers. Others use their own name in front of
   `://extensions`.
2. Turn on **Developer mode**.
3. Choose **Load unpacked** and pick the `extension` folder, not the folder above it.

The extension is now listed as "Verenu for Browsers". Its ID must be `dljgkicopabbnkkpdlfchhcoaafimjfc`. It is the same on
every computer. If it is different, stop: these are not the original files.

## 4. Connect it to Verenu

**User:**

1. In Verenu, open **Settings > Integrations > Browser apps**, add the ID above, and check that the browser now says "set up".
2. In the browser, open the extension and choose **Connect**. If there is no icon, look in the browser's
   extensions menu or behind the button at the end of the address bar.
3. Verenu asks about "Mic buttons in your browser" and shows a code. Compare it with the one in the browser window. Allow it only if both are the same.

## 5. Choose the sites

**User:** open a normal website, open the extension there, and choose one. Tell them the difference first and let them decide:

- **Turn on for** this site: Verenu works only on the sites they turn on.
- **All sites:** nothing asks again. A bad site could then disguise its button and get the text of what they say.

A small window opens. They choose **Continue**, then **Allow** in the browser's own question.

## 6. Check that it works

Ask the user to open a site that has a dictation button, click it, say a sentence and click it again. It works if Verenu's
pill appears and the text lands in the text box. Do not say that it works before they have seen this.

The extension adds no button of its own. On a site without a dictation button, they use Verenu's own hotkey.

## If something does not work

| What the user sees | What to do |
|---|---|
| "Add this extension to Verenu" | The ID is not in **Browser apps**, or the browser is not "set up" there. Repeat step 4, then choose **Try again**. |
| The browser is "not set up" in Verenu | Choose **Set up again** in **Browser apps**. |
| A message that Verenu is closed | Start Verenu, then click again. |
| The site's own dictation starts | Open the extension on that site and check that it is on. Not every button is recognized. |
| No question from the browser after **Continue** | Look for a window behind the browser. |

## Update

Run `git pull --ff-only` in the folder. **User:** press the reload button of the extension on the extensions page. Open tabs
do not need a refresh, and the connection and the choices stay.

## Remove

**User:** remove the extension on the extensions page, then remove "Mic buttons in your browser" and the ID under **Settings >
Integrations** in Verenu. After that you can delete the folder, if they agree.
