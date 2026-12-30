import { $, request } from './request.js';

// Only the popup opens this page, with a site or with nothing for all sites.
const origin = new URLSearchParams(location.search).get('origin');
const site = origin ? new URL(origin) : null;
// Match patterns cover every port of a host.
const permission = { origins: site ? [`${site.protocol}//${site.hostname}/*`] : ['https://*/*', 'http://*/*'] };

$('title').textContent = site ? `Use Verenu on ${site.host}?` : 'Use Verenu on all sites?';
$('tradeoff').hidden = Boolean(site);

$('yes').addEventListener('click', async () => {
  $('message').textContent = '';
  if (!await chrome.permissions.request(permission).catch(() => false)) {
    $('message').textContent = 'Your browser did not allow it, so nothing changed.';
    return;
  }
  await (site ? request('decide', { key: site.origin, decision: 'on' }) : request('change', { change: { all: true } }));
  window.close();
});
$('no').addEventListener('click', () => window.close());
$('yes').focus();
