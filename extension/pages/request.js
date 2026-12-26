/** Asks the service worker. @param {string} type @param {object} [params] @returns {Promise<any>} */
export async function request(type, params = {}) {
  const { value, error } = await chrome.runtime.sendMessage({ type, ...params });
  if (error) throw new Error(error);
  return value;
}

/** @param {string} id @returns {any} */
export const $ = (id) => document.getElementById(id);

/** @type {Record<string, string>} */
export const PROBLEMS = {
  not_installed: 'Chrome cannot find Verenu. Open Verenu and turn on Browser extension in Settings > Integrations.',
  not_running: 'Verenu is not running. Open it and try again.',
  busy: 'Verenu is recording.',
  not_ready: 'Verenu is not ready to dictate. Open Verenu to finish setup.',
  rate_limited: 'Too many tries. Wait a minute and try again.',
};
