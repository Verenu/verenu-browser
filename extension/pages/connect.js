import { $, PROBLEMS, request } from './request.js';

/** @param {string} title @param {string} message @param {boolean} again */
function finish(title, message, again) {
  $('compare').hidden = true;
  $('title').textContent = title;
  $('message').textContent = message;
  $('again').hidden = !again;
}

/** Chrome could not start Verenu, most often because the user has not added our ID there. */
function setUp() {
  finish('Add this extension to Verenu', '', true);
  $('app-id').textContent = chrome.runtime.id;
  $('setup').hidden = false;
}

/** @param {string} code */
function failed(code) {
  if (code === 'not_installed') setUp();
  else finish('Not connected', PROBLEMS[code] ?? 'Verenu does not answer.', true);
}

async function run() {
  try {
    const code = await request('connect');
    $('code').textContent = code;
    $('compare').hidden = false;
    $('message').textContent = 'Waiting for your answer in Verenu.';
    /** @type {string} */
    let status;
    do {
      await new Promise((done) => setTimeout(done, 1000));
      status = await request('status');
    } while (status === 'pending');
    if (status === 'denied') finish('Not connected', 'Verenu did not approve the request.', true);
    else if (status in PROBLEMS && status !== 'busy' && status !== 'not_ready') failed(status);
    else finish('Connected', 'You can close this window.', false);
  } catch (error) {
    failed(/** @type {Error} */ (error).message);
  }
}

$('copy').addEventListener('click', async () => {
  await navigator.clipboard.writeText(chrome.runtime.id);
  $('message').textContent = 'Copied.';
});
$('again').addEventListener('click', () => location.reload());
await run();
