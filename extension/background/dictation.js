// One dictation: a content script's port on one side, Verenu on the other.
// The content script closing its port, for whatever reason, cancels it.
import { call, close, HostError } from './native.js';
import { forget, isRejected, token } from './connection.js';
import { decide, decisionFor, pause, siteOf } from './sites.js';

/** @type {Set<chrome.runtime.Port>} */
const running = new Set();
export const runningIn = (/** @type {number} */ tabId) => [...running].find((port) => port.sender?.tab?.id === tabId);

/** @param {chrome.runtime.Port} port */
export async function dictate(port) {
  let gone = false;
  let stopped = false;
  /** @type {{token: string, session: string} | null} */
  let session = null;
  const post = (/** @type {object} */ message) => gone || port.postMessage(message);
  const cancel = () => session && call('cancel', session).catch(() => {});
  const stop = () => session && call('stop', session).catch(() => {});
  port.onDisconnect.addListener(() => {
    gone = true;
    running.delete(port);
    cancel();
  });
  port.onMessage.addListener(() => {
    stopped = true;
    stop();
  });

  running.add(port);
  try {
    const site = siteOf(/** @type {chrome.runtime.MessageSender} */ (port.sender));
    if (!site) throw new HostError('declined');
    const secret = await token();
    let decision = await decisionFor(site);
    if (decision === 'ask') {
      post({ state: 'asking' });
      decision = await ask(site, port);
      if (decision === 'ask') await pause(site.top);
    }
    if (decision !== 'on') throw new HostError('declined');
    if (gone) return;

    const { host } = new URL(site.origin);
    // Verenu could not show the user who is recording.
    if (!/^[a-z0-9.-]{1,240}(:\d+)?$/.test(host)) throw new HostError('declined');
    const started = await call('start', { token: secret, site: host }).catch((error) => {
      // It may still start after we gave up. Dropping the host cancels it.
      if (error.code === 'timeout') close();
      throw error;
    });
    session = { token: secret, session: started.session };
    if (gone) return void cancel();
    post({ state: 'recording' });
    if (stopped) stop();

    let since = 0;
    while (!gone) {
      const status = await call('status', { ...session, since, wait_ms: 8000 }, 14_000);
      since = status.seq;
      if (status.state === 'done') return post({ state: 'done', text: status.text });
      if (status.state === 'failed' || status.state === 'cancelled') throw new HostError(status.code);
      if (status.state === 'processing') post({ state: 'processing' });
    }
  } catch (error) {
    let code = error instanceof HostError ? error.code : 'internal';
    if (isRejected(code) || code === 'revoked') {
      await forget();
      code = 'revoked';
    }
    if (session && ['not_running', 'not_found', 'not_installed', 'timeout'].includes(code)) code = 'lost';
    post({ state: 'failed', code });
  } finally {
    session = null;
    running.delete(port);
    if (!gone) port.disconnect();
  }
}

/** @type {{site: {key: string, origin: string, top: string}, settle: (decision: 'on' | 'off' | 'ask') => void} | null} */
let question = null;

/**
 * Asks the user in our own window, where the page can neither cover nor press
 * anything. Closing the window without answering decides nothing.
 * @param {{key: string, origin: string, top: string}} site @param {chrome.runtime.Port} port
 * @returns {Promise<'on' | 'off' | 'ask'>}
 */
async function ask(site, port) {
  if (question) return 'ask';
  /** @type {(windowId: number) => void} */
  let closed = () => {};
  /** @type {number | undefined} */
  let ours;
  try {
    return await new Promise((resolve, reject) => {
      question = { site, settle: resolve };
      port.onDisconnect.addListener(() => resolve('ask'));
      closed = (windowId) => windowId === ours && resolve('ask');
      chrome.windows.onRemoved.addListener(closed);
      chrome.windows.create({ url: 'pages/confirm.html', type: 'popup', width: 440, height: 300, focused: true })
        .then((window) => (ours = window?.id), reject);
    });
  } finally {
    question = null;
    chrome.windows.onRemoved.removeListener(closed);
    if (ours) chrome.windows.remove(ours).catch(() => {});
  }
}

/** The confirm window's side of `ask`. @param {chrome.runtime.Port} port */
export function answer(port) {
  if (!question) return port.disconnect();
  const { site, settle } = question;
  port.postMessage({ origin: site.origin, top: site.top });
  port.onMessage.addListener(async ({ decision }) => {
    // Pings without a decision only keep this worker awake.
    if (decision !== 'on' && decision !== 'off') return;
    await decide(site.key, decision);
    settle(decision);
  });
}
