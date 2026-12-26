import { $, PROBLEMS, request } from './request.js';

const ALL_SITES = { origins: ['https://*/*', 'http://*/*'] };
const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
const page = tab?.url && /^https?:/.test(tab.url) ? new URL(tab.url) : null;
// Match patterns cover every port of a host.
const pageOrigins = page && { origins: [`${page.protocol}//${page.hostname}/*`] };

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
  const { sites, all } = await request('sites');
  $('all').checked = all;
  if (page && pageOrigins) {
    $('site-section').hidden = false;
    $('host').textContent = page.host;
    $('site').checked = sites[page.origin] === 'on' && await chrome.permissions.contains(pageOrigins);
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
    // Chrome's question can close this popup. Then the service worker saves the choice.
    const wanted = request('want', { wanted: { key: page.origin, pattern: pageOrigins.origins[0] } });
    const granted = await chrome.permissions.request(pageOrigins);
    await wanted;
    await request('want', { wanted: null });
    if (granted) await request('decide', { key: page.origin, decision: 'on' });
  } else {
    await request('decide', { key: page.origin, decision: 'off' });
    if (!$('all').checked) await release(page.origin);
  }
  await showSites();
});
$('all').addEventListener('change', async () => {
  if ($('all').checked) await chrome.permissions.request(ALL_SITES);
  else await chrome.permissions.remove(ALL_SITES).catch(() => {});
  await showSites();
});

await Promise.all([showStatus(), showSites()]);
