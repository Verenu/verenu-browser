// Ardia rounds the frame of a popup. Up to 0.2.53, on Wayland, it does not cut the page in it, so square corners stick
// out over the website (Ardia's pull request 17000). A popup cannot be see-through there. So we round it ourselves,
// and give each corner the color of the website behind it. A fixed Ardia cuts these corners off.
const RADIUS = 12;
/** Between the popup and the right edge of the website. */
const MARGIN = 9;

/** Runs in the website: what is behind the corners, from the top left one, by rows. @param {number} width @param {number} height @param {number} margin */
function behind(width, height, margin) {
  const right = innerWidth - margin;
  const dark = getComputedStyle(document.documentElement).colorScheme.includes('dark') && matchMedia('(prefers-color-scheme: dark)').matches;
  const at = (/** @type {number} */ x, /** @type {number} */ y) => document.elementsFromPoint(x, y)
    .map((el) => getComputedStyle(el).backgroundColor).find((color) => !/^rgba\(|\//.test(color)) ?? (dark ? '#121212' : '#fff');
  return [at(right - width, 1), at(right, 1), at(right - width, height), at(right, height)];
}

/** Only on a website that we may run on anyway. @param {number} tabId */
export async function roundCorners(tabId) {
  const zoom = await chrome.tabs.getZoom(tabId);
  const paint = async () => {
    const size = [innerWidth, document.body.offsetHeight, MARGIN].map((length) => length / zoom);
    const [run] = await chrome.scripting.executeScript({ target: { tabId }, func: behind, args: /** @type {[number, number, number]} */ (size) });
    const [a, b, c, d] = /** @type {string[]} */ (run.result);
    const row = (/** @type {string} */ left, /** @type {string} */ right, /** @type {string} */ place) => `linear-gradient(90deg, ${left} 50%, ${right} 0) ${place} / 100% 50% no-repeat`;
    document.documentElement.style.background = `${row(a, b, 'top')}, ${row(c, d, 'bottom')}`;
    document.body.style.borderRadius = `${RADIUS}px`;
  };
  // Again when it gets shorter or taller. A website that does not let us keeps square corners.
  new ResizeObserver(() => paint().catch(() => {})).observe(document.body);
}
