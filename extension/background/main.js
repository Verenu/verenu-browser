import * as connection from './connection.js';
import { answer, dictate } from './dictation.js';
import * as sites from './sites.js';

/** Our own pages, as opposed to content scripts. @param {chrome.runtime.MessageSender | undefined} sender */
const isOurPage = (sender) => sender?.id === chrome.runtime.id && sender.origin === location.origin;

/** What a content script may ask. The answers hold no secrets: a page's process could read them. @type {Record<string, (sender: chrome.runtime.MessageSender, message: any) => Promise<unknown>>} */
const SCRIPT_REQUESTS = {
  /** What a click on the site's button should do now. `early`: the user is not at a button yet, so Verenu is not contacted. */
  mode: async (sender, { early }) => {
    const site = sites.siteOf(sender);
    const decision = site && await sites.isGranted(site) ? await sites.decisionFor(site) : 'off';
    if (!site || decision === 'off' || (decision === 'ask' && await sites.isPaused(site.top))) return { decision: 'off' };
    return early ? { decision } : { decision, state: await connection.readiness() };
  },
};

/** Requests from the popup and the connect window. @type {Record<string, (message: any) => Promise<unknown>>} */
const PAGE_REQUESTS = {
  status: async () => {
    const paired = await connection.pairing().catch((error) => error.code);
    return paired === 'connected' ? connection.readiness() : paired;
  },
  connect: () => connection.connect(),
  disconnect: () => connection.disconnect(),
  sites: async () => ({ sites: await sites.sites(), all: await sites.isAllSites() }),
  decide: ({ key, decision }) => sites.decide(key, decision),
  all: ({ on }) => sites.setAllSites(on),
};

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  const work = isOurPage(sender) ? PAGE_REQUESTS[message.type]?.(message) : sender.id === chrome.runtime.id ? SCRIPT_REQUESTS[message.type]?.(sender, message) : null;
  if (!work) return false;
  work.then((value) => reply({ value }), (error) => reply({ error: error.code ?? 'internal' }));
  return true;
});

chrome.runtime.onConnect.addListener((port) => {
  if (isOurPage(port.sender)) answer(port);
  else if (port.name === 'dictation' && port.sender?.id === chrome.runtime.id && port.sender.tab) dictate(port);
});

/** Open pages follow what the user changes at once. */
async function tellPages() {
  for (const { id } of await chrome.tabs.query({})) if (id) chrome.tabs.sendMessage(id, { type: 'changed' }).catch(() => {});
}
chrome.storage.local.onChanged.addListener((changes) => {
  if (changes.settings || changes.sites) tellPages();
});

const refresh = async () => {
  await sites.syncScripts();
  await sites.injectOpenTabs();
};
chrome.runtime.onInstalled.addListener(refresh);
// Turned off and on again, no event says so. The session storage is new then.
chrome.storage.session.get('started').then(async ({ started }) => {
  if (started) return;
  await chrome.storage.session.set({ started: true });
  await refresh();
});
chrome.permissions.onAdded.addListener(refresh);
chrome.permissions.onRemoved.addListener(async () => {
  await sites.syncScripts();
  await tellPages();
});
