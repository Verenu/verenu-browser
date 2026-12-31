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

/**
 * A site that is off stays off, as a page and as a frame. What the user never
 * decided on is a question, or simply on once they chose "All sites".
 * @param {{key: string, origin: string, top: string}} site @returns {Promise<'on' | 'off' | 'ask'>}
 */
export async function decisionFor({ key, origin, top }) {
  const known = await sites();
  if (known[top] === 'off') return 'off';
  return known[key] ?? (known[origin] === 'off' ? 'off' : await isAllSites() ? 'on' : 'ask');
}

/** Scripts stay in open tabs after the user took the permission back. @param {{origin: string}} site */
export const isGranted = ({ origin }) => {
  const { protocol, hostname } = new URL(origin);
  return chrome.permissions.contains({ origins: [`${protocol}//${hostname}/*`] });
};

/** @param {string} key @param {'on' | 'off' | null} decision null forgets the site */
export async function decide(key, decision) {
  const known = await sites();
  if (decision) known[key] = decision;
  else delete known[key];
  await chrome.storage.local.set({ sites: known });
}

const PAUSE_MS = 60_000;
/** After the user closed the question, clicks on this page do not open it again for a while. @param {string} top */
export const pause = (top) => chrome.storage.session.set({ [`paused ${top}`]: Date.now() + PAUSE_MS });
/** @param {string} top */
export async function isPaused(top) {
  const key = `paused ${top}`;
  return Number((await chrome.storage.session.get(key))[key] ?? 0) > Date.now();
}

/** Match patterns the user granted. */
async function granted() {
  return (await chrome.permissions.getAll()).origins ?? [];
}

/** The user chose "All sites", and the browser still allows it. */
export async function isAllSites() {
  const { settings } = await chrome.storage.local.get('settings');
  return Boolean(/** @type {any} */ (settings)?.all) && chrome.permissions.contains({ origins: ALL_SITES });
}
/** @param {boolean} all */
export const setAllSites = (all) => chrome.storage.local.set({ settings: { all } });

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
async function inject(tabId) {
  await chrome.scripting.executeScript({ target: { tabId, allFrames: true }, files: SCRIPTS, injectImmediately: true }).catch(() => {});
}

/** After an install, an update or a permission change, open tabs have no working script. A tab that sleeps gets it when it loads, and would keep the others waiting. */
export async function injectOpenTabs() {
  const url = await granted();
  if (!url.length) return;
  const tabs = await chrome.tabs.query({ url, discarded: false });
  await Promise.all(tabs.map((tab) => tab.id && inject(tab.id)));
}
