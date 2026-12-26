import * as connection from './connection.js';
import { answer, dictate, runningIn } from './dictation.js';
import * as sites from './sites.js';

/** Our own pages, as opposed to content scripts. @param {chrome.runtime.MessageSender | undefined} sender */
const isOurPage = (sender) => sender?.id === chrome.runtime.id && sender.origin === location.origin;

/**
 * For a content script: what a click on the site's button should do now.
 * @param {chrome.runtime.MessageSender} sender @param {boolean} early no button is in sight yet
 */
async function mode(sender, early) {
  const site = sites.siteOf(sender);
  const decision = site ? await sites.decisionFor(site) : 'off';
  if (!site || decision === 'off' || (decision === 'ask' && (early || await sites.isPaused(site.top)))) return 'off';
  return (await connection.readiness()) === 'ready' ? decision : 'off';
}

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
  want: ({ wanted }) => sites.want(wanted),
  dictate: ({ tabId }) => dictateIn(tabId),
};

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  const work = isOurPage(sender) ? PAGE_REQUESTS[message.type]?.(message) : message.type === 'mode' ? mode(sender, message.early === true) : null;
  if (!work) return false;
  work.then((value) => reply({ value }), (error) => reply({ error: error.code ?? 'internal' }));
  return true;
});

chrome.runtime.onConnect.addListener((port) => {
  if (isOurPage(port.sender)) answer(port);
  else if (port.name === 'dictation' && port.sender?.id === chrome.runtime.id && port.sender.tab) dictate(port);
});

/** Starts in the focused text box, or stops if this tab is dictating. @param {number} tabId */
async function dictateIn(tabId) {
  const active = runningIn(tabId);
  if (!active) await sites.inject(tabId);
  const target = active ? { frameId: active.sender?.frameId } : {};
  await chrome.tabs.sendMessage(tabId, { type: 'dictate' }, target).catch(() => {});
}

chrome.commands.onCommand.addListener((command, tab) => {
  if (command === 'dictate' && tab?.id) dictateIn(tab.id);
});

const refresh = async () => {
  await sites.syncScripts();
  await sites.injectOpenTabs();
};
chrome.runtime.onInstalled.addListener(refresh);
chrome.permissions.onAdded.addListener(async ({ origins = [] }) => {
  await sites.onGranted(origins);
  await refresh();
});
chrome.permissions.onRemoved.addListener(sites.syncScripts);
