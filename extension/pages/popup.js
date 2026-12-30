import { roundCorners } from './corners.js';
import { $, PROBLEMS, request } from './request.js';

const ALL_SITES = { origins: ['https://*/*', 'http://*/*'] };
const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
const page = tab?.url && /^https?:/.test(tab.url) ? new URL(tab.url) : null;
// Match patterns cover every port of a host.
const pageOrigins = page && { origins: [`${page.protocol}//${page.hostname}/*`] };

const { keys } = globalThis.verenu;
/** With the letter that is on this keyboard. @param {Shortcut} shortcut */
async function nameOf(shortcut) {
  const layout = await /** @type {any} */ (navigator).keyboard?.getLayoutMap().catch(() => null);
  return keys.label(shortcut, layout?.get(shortcut.code));
}

/**
 * The browser's own question comes from a window of ours. From this popup it
 * would open under the popup, or, in Ardia, now and then in a window out of sight.
 * @param {{origins: string[]}} permission @param {string} origin empty for all sites
 * @returns {Promise<boolean>} false: the window takes it from here
 */
async function isAllowed(permission, origin) {
  if (await chrome.permissions.contains(permission)) return true;
  await chrome.windows.create({ url: `pages/allow.html?${new URLSearchParams({ origin })}`, type: 'popup', width: 480, height: 400 });
  window.close();
  return false;
}

async function showStatus() {
  const status = await request('status');
  const connected = !['none', 'denied', 'pending', 'not_connected', 'not_installed'].includes(status);
  /** @type {Record<string, string>} */
  const texts = {
    ready: 'Connected', none: 'Not connected', not_connected: 'Not connected', denied: 'Not connected', pending: 'Waiting for your approval in Verenu',
  };
  $('status').textContent = texts[status] ?? PROBLEMS[status] ?? 'Verenu does not answer.';
  $('status').className = status === 'ready' ? 'good' : 'mute';
  $('connect').hidden = connected;
  $('disconnect').hidden = !connected;
  $('dictate').disabled = status !== 'ready';
}

async function showSites() {
  const { sites, all, mic, micOff, shortcut } = await request('sites');
  $('all').checked = all;
  $('ask').checked = !all;
  $('mic').checked = mic;
  $('shortcut').textContent = shortcut ? await nameOf(shortcut) : 'No shortcut';
  if (page && pageOrigins) {
    $('site-section').hidden = false;
    $('host').textContent = page.host;
    $('site').checked = all ? sites[page.origin] !== 'off' : sites[page.origin] === 'on' && await chrome.permissions.contains(pageOrigins);
    $('mic-here').checked = mic && $('site').checked && !micOff.includes(page.origin);
    $('mic-here').disabled = !mic || !$('site').checked;
  }
  $('list-section').hidden = !Object.keys(sites).length;
  $('list').replaceChildren(...Object.keys(sites).sort().map((key) => {
    const name = Object.assign(document.createElement('span'), { textContent: key.replaceAll('https://', '') });
    if (sites[key] === 'off') name.append(' (off)');
    const remove = Object.assign(document.createElement('button'), { textContent: 'Remove', ariaLabel: `Remove ${key}` });
    remove.addEventListener('click', async () => {
      await request('decide', { key, decision: null });
      if (!all) await release(key.split(' ')[0]);
      await showSites();
    });
    const item = Object.assign(document.createElement('li'), { className: 'row' });
    item.append(name, remove);
    return item;
  }));
}

/** Gives a site's own permission back to Chrome. @param {string} origin */
const release = (origin) => {
  const { protocol, hostname } = new URL(origin);
  return chrome.permissions.remove({ origins: [`${protocol}//${hostname}/*`] }).catch(() => {});
};

$('connect').addEventListener('click', async () => {
  // A window, because this popup closes when Verenu's dialog takes the focus.
  await chrome.windows.create({ url: 'pages/connect.html', type: 'popup', width: 440, height: 340 });
  window.close();
});
$('disconnect').addEventListener('click', async () => {
  await request('disconnect');
  await showStatus();
});
$('dictate').addEventListener('click', async () => {
  await request('dictate', { tabId: tab?.id });
  window.close();
});
$('site').addEventListener('change', async () => {
  if (!page || !pageOrigins) return;
  if ($('site').checked) {
    if (await isAllowed(pageOrigins, page.origin)) await request('decide', { key: page.origin, decision: 'on' });
  } else {
    await request('decide', { key: page.origin, decision: 'off' });
    if (!$('all').checked) await release(page.origin);
  }
  await showSites();
});
$('all').addEventListener('change', async () => {
  if (await isAllowed(ALL_SITES, '')) await request('change', { change: { all: true } });
  await showSites();
});
$('ask').addEventListener('change', async () => {
  await request('change', { change: { all: false } });
  await chrome.permissions.remove(ALL_SITES).catch(() => {});
  await showSites();
});
$('mic').addEventListener('change', async () => {
  await request('change', { change: { mic: $('mic').checked } });
  await showSites();
});
$('mic-here').addEventListener('change', async () => {
  await request('mic', { origin: page?.origin, on: $('mic-here').checked });
  await showSites();
});

/** Ends the wait for new keys, if there is one. @type {AbortController | null} */
let recording = null;
/** @param {string} text */
const help = (text) => {
  $('shortcut-help').textContent = text;
  $('shortcut-help').hidden = !text;
};
$('shortcut').addEventListener('click', () => {
  if (recording) return;
  recording = new AbortController();
  $('shortcut').textContent = 'Press the new keys';
  help('Backspace turns the shortcut off. Escape keeps the old one.');
  const stop = async () => {
    recording?.abort();
    recording = null;
    help('');
    await showSites();
  };
  $('shortcut').addEventListener('blur', stop, { signal: recording.signal });
  addEventListener('keydown', async (event) => {
    if (event.key === 'Tab') return;
    event.preventDefault();
    event.stopPropagation();
    if (event.repeat || /^(Control|Alt|Shift|Meta|OS)/.test(event.code)) return;
    const plain = !event.ctrlKey && !event.altKey && !event.metaKey && !event.shiftKey;
    if (plain && event.key === 'Escape') return stop();
    if (plain && event.key === 'Backspace') await request('change', { change: { shortcut: null } });
    else if (keys.isAllowed(event)) await request('change', { change: { shortcut: keys.from(event) } });
    else return help('Use two of Ctrl, Alt, Shift and Super with another key, or a function key.');
    await stop();
  }, { capture: true, signal: recording.signal });
});

await Promise.all([showStatus(), showSites()]);
if (tab?.id && $('site').checked) await roundCorners(tab.id);
