// One native messaging connection to Verenu, opened when needed and closed
// again when idle. Closing it makes Verenu cancel anything we started.

const HOST = 'com.verenu.dictation';
const IDLE_MS = 30_000;

export class HostError extends Error {
  /** @param {string} code */
  constructor(code) {
    super(code);
    this.code = code;
  }
}

/** @type {chrome.runtime.Port | null} */
let port = null;
let nextId = 1;
/** @type {ReturnType<typeof setTimeout> | undefined} */
let idle;
/** @type {Map<string, {resolve: (result: any) => void, reject: (error: HostError) => void, timer: ReturnType<typeof setTimeout>}>} */
const pending = new Map();

/** @param {string} id @param {(entry: any) => void} settle */
function take(id, settle) {
  const entry = pending.get(id);
  if (!entry) return;
  pending.delete(id);
  clearTimeout(entry.timer);
  settle(entry);
  if (!pending.size) idle = setTimeout(close, IDLE_MS);
}

/** @param {string} code */
function dropped(code) {
  port = null;
  clearTimeout(idle);
  for (const id of [...pending.keys()]) take(id, (entry) => entry.reject(new HostError(code)));
  clearTimeout(idle);
}

function open() {
  const opened = chrome.runtime.connectNative(HOST);
  let answered = false;
  opened.onMessage.addListener((message) => {
    answered = true;
    take(message.id, (entry) => (message.ok ? entry.resolve(message.result) : entry.reject(new HostError(message.error?.code ?? 'internal'))));
  });
  opened.onDisconnect.addListener(() => {
    void chrome.runtime.lastError;
    if (port === opened) dropped(answered ? 'lost' : 'not_installed');
  });
  return opened;
}

export function close() {
  port?.disconnect();
  dropped('lost');
}

/**
 * @param {string} op @param {Record<string, unknown>} [params] @param {number} [timeoutMs]
 * @returns {Promise<any>} rejects with a HostError
 */
export function call(op, params = {}, timeoutMs = 5000) {
  return new Promise((resolve, reject) => {
    clearTimeout(idle);
    port ??= open();
    const id = String(nextId++);
    const timer = setTimeout(() => take(id, (entry) => entry.reject(new HostError('timeout'))), timeoutMs);
    pending.set(id, { resolve, reject, timer });
    port.postMessage({ id, op, ...params });
  });
}
