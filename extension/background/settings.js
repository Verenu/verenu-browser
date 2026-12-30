// What the user set in the popup, apart from the choices per site.

/**
 * @typedef {object} Settings
 * @property {boolean} all "All sites": do not ask per site. Only counts while the browser grants all sites too.
 * @property {boolean} mic show our own microphone in text boxes that have none
 * @property {string[]} micOff sites, by origin, where it stays away
 * @property {Shortcut | null} shortcut
 */
/** @type {Settings} */
const DEFAULTS = { all: false, mic: true, micOff: [], shortcut: { code: 'KeyD', ctrl: true, alt: true, shift: false, meta: false } };

/** @returns {Promise<Settings>} */
export async function settings() {
  const { settings } = await chrome.storage.local.get('settings');
  return { ...DEFAULTS, .../** @type {Partial<Settings>} */ (settings) };
}

/** @param {Partial<Settings>} change */
export async function change(change) {
  await chrome.storage.local.set({ settings: { ...await settings(), ...change } });
}

/** @param {string} origin @param {boolean} on */
export async function setMicOn(origin, on) {
  const { micOff } = await settings();
  await change({ micOff: [...micOff.filter((o) => o !== origin), ...(on ? [] : [origin])] });
}
