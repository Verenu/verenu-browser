// Which sites may use Verenu, and where the content scripts run.

const ALL_SITES = ['https://*/*', 'http://*/*'];
const SCRIPTS = ['rules', 'detect', 'boxes', 'insert', 'indicator', 'main'].map((name) => `content/${name}.js`);

/**
 * The key a decision is stored under. A frame from another origin is its own
 * site, and only inside the page it was approved in.
 * Uses what the browser says about the sender, never what the page says.
 * @param {chrome.runtime.MessageSender} sender
 * @returns {{key: string, origin: string, top: string} | null}
 */
export function siteOf(sender) {
  const origin = sender.origin ?? '';
  const top = sender.tab?.url ? new URL(sender.tab.url).origin : '';
  // An opaque origin is "null"; without a top origin we cannot say who is asking.
  if (sender.id !== chrome.runtime.id || !/^https?:/.test(origin) || !/^https?:/.test(top)) return null;
  return { origin, top, key: origin === top ? origin : `${origin} in ${top}` };
}

/** @returns {Promise<Record<string, 'on' | 'off'>>} */
export async function sites() {
  const { sites } = await chrome.storage.local.get({ sites: {} });
  return /** @type {Record<string, 'on' | 'off'>} */ (sites);
}

/** @param {{key: string, top: string}} site @returns {Promise<'on' | 'off' | 'ask'>} */
export async function decisionFor({ key, top }) {
  const known = await sites();
  return known[top] === 'off' ? 'off' : known[key] ?? 'ask';
}

/** @param {string} key @param {'on' | 'off' | null} decision null forgets the site */
export async function decide(key, decision) {
  const known = await sites();
  if (decision) known[key] = decision;
  else delete known[key];
  await chrome.storage.local.set({ sites: known });
}

/** Match patterns the user granted. */
async function granted() {
  return (await chrome.permissions.getAll()).origins ?? [];
}

export const isAllSites = async () => chrome.permissions.contains({ origins: ALL_SITES });

let syncing = Promise.resolve();
/** Makes the registered content scripts match the granted origins. */
export const syncScripts = () => (syncing = syncing.catch(() => {}).then(register));

async function register() {
  const matches = await granted();
  const [current] = await chrome.scripting.getRegisteredContentScripts();
  if (current) await chrome.scripting.unregisterContentScripts();
  if (!matches.length) return;
  await chrome.scripting.registerContentScripts([{
    id: 'verenu', js: SCRIPTS, matches, allFrames: true, matchOriginAsFallback: true, runAt: 'document_start',
  }]);
}

/** Puts the scripts in a tab that is already open. Running them twice is harmless. @param {number} tabId */
export async function inject(tabId) {
  await chrome.scripting.executeScript({ target: { tabId, allFrames: true }, files: SCRIPTS, injectImmediately: true }).catch(() => {});
}

/** After a permission change or an update, open tabs have no working script. */
export async function injectOpenTabs() {
  const url = await granted();
  if (!url.length) return;
  for (const tab of await chrome.tabs.query({ url })) if (tab.id) await inject(tab.id);
}
