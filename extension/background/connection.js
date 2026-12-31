// Pairing with Verenu, and whether it can dictate right now.
import { call, HostError } from './native.js';

/** What Verenu calls us. It refuses names that contain its own. */
const NAME = 'Mic buttons in your browser';

// Content scripts run next to web pages; keep the token out of their reach.
const locked = chrome.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });

/** @returns {Promise<{token?: string, paired?: boolean}>} */
async function stored() {
  await locked;
  return chrome.storage.local.get(['token', 'paired']);
}

/** The token, once the user has approved it in Verenu. */
export async function token() {
  const { token, paired } = await stored();
  if (!token || !paired) throw new HostError('not_connected');
  return token;
}

export const forget = () => chrome.storage.local.remove(['token', 'paired']);

/** Verenu no longer knows our token. @param {string} code */
export const isRejected = (code) => code === 'unauthorized' || code === 'permission_required';

/** Asks Verenu to show its approval dialog. The user compares the returned code. @returns {Promise<string>} */
export async function connect() {
  if ((await pairing()) === 'pending') {
    const { code } = await chrome.storage.session.get('code');
    if (typeof code === 'string') return code;
  }
  const token = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, '0')).join('');
  const { code } = await call('pair', { token, name: NAME });
  await chrome.storage.local.set({ token, paired: false });
  await chrome.storage.session.set({ code });
  return code;
}

export async function disconnect() {
  const { token } = await stored();
  await forget();
  if (token) await call('unpair', { token }).catch(() => {});
}

/** @returns {Promise<'connected' | 'pending' | 'denied' | 'none'>} */
export async function pairing() {
  const { token, paired } = await stored();
  if (!token) return 'none';
  if (paired) return 'connected';
  const { status } = await call('pair_status', { token });
  if (status === 'approved') {
    await chrome.storage.local.set({ paired: true });
    return 'connected';
  }
  if (status === 'pending') return 'pending';
  await forget();
  return 'denied';
}

/** Why Verenu cannot dictate now, or 'ready'. Never opens the microphone. */
export async function readiness() {
  try {
    const { ready, busy } = await call('ready', { token: await token() });
    return ready ? 'ready' : busy ? 'busy' : 'not_ready';
  } catch (error) {
    const { code } = /** @type {HostError} */ (error);
    if (isRejected(code)) await forget();
    return isRejected(code) ? 'not_connected' : code;
  }
}
