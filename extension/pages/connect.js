import { $, PROBLEMS, request } from './request.js';

/** @param {string} title @param {string} message @param {boolean} again */
function finish(title, message, again) {
  $('compare').hidden = true;
  $('title').textContent = title;
  $('message').textContent = message;
  $('again').hidden = !again;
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
    else if (status in PROBLEMS && status !== 'busy' && status !== 'not_ready') finish('Not connected', PROBLEMS[status], true);
    else finish('Connected', 'You can close this window.', false);
  } catch (error) {
    finish('Not connected', PROBLEMS[/** @type {Error} */ (error).message] ?? 'Verenu does not answer.', true);
  }
}

$('again').addEventListener('click', () => location.reload());
await run();
