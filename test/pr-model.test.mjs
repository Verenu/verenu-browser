// Runs the script inside .github/workflows/pr-model.yml as GitHub would, against a server that stands in for GitHub.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { test } from 'node:test';

const workflow = readFileSync(new URL('../.github/workflows/pr-model.yml', import.meta.url), 'utf8');
const script = workflow.slice(workflow.indexOf('run: |\n') + 7).replace(/^ {10}/gm, '');

/** What it asks GitHub to do. @param {string} body @param {string} [state] @param {string} [closedBy] */
async function run(body, state = 'open', closedBy = '') {
  /** @type {string[]} */
  const done = [];
  const server = createServer(async (request, response) => {
    let sent = '';
    for await (const part of request) sent += part;
    if (request.method !== 'GET') done.push(`${request.url} ${JSON.parse(sent).state ?? 'comment'}`);
    response.end(JSON.stringify({ closed_by: { login: closedBy } }));
  });
  await new Promise((ready) => server.listen(0, '127.0.0.1', () => ready(null)));
  const { port } = /** @type {import('node:net').AddressInfo} */ (server.address());
  const env = { BODY: body, STATE: state, NUMBER: '7', REPOSITORY: 'o/r', API: `http://127.0.0.1:${port}`, TOKEN: 'x' };
  await new Promise((resolve, reject) => execFile(process.execPath, ['-e', script], { env }, (error) => (error ? reject(error) : resolve(null))));
  server.close();
  return done;
}
const closed = ['/repos/o/r/pulls/7 closed', '/repos/o/r/issues/7/comments comment'];

test('leaves a pull request open that names a model', async () => {
  for (const body of ['Model used: Claude Opus 5.6 in Claude Code', 'Fix.\r\n\r\n**Model used:** o3\r\n', '## Model Used\n\n- Claude (`claude-opus-5-6`)\n\n## Next', 'Models used: Meta Llama and Nova']) {
    assert.deepEqual(await run(body), [], body);
  }
});

test('closes one that names none', async () => {
  const template = readFileSync(new URL('../.github/pull_request_template.md', import.meta.url), 'utf8');
  for (const body of ['', template, 'Fixed a typo.', 'Model used: None - human-authored', 'Model used: N/A', 'Model used: I wrote it', 'Model used: AI', '## Model used\n\n## Risks', '<!-- Model used: Claude -->']) {
    assert.deepEqual(await run(body), closed, body);
  }
});

test('opens it again when the model is added, but not one that a person closed', async () => {
  assert.deepEqual(await run('Model used: o3', 'closed', 'github-actions[bot]'), ['/repos/o/r/pulls/7 open']);
  assert.deepEqual(await run('Model used: o3', 'closed', 'someone'), []);
  assert.deepEqual(await run('', 'closed', 'github-actions[bot]'), []);
});

test('never checks out or runs anything from the pull request', () => {
  assert.doesNotMatch(workflow, /uses:|git |head\.(sha|ref)/);
  // Text from the pull request only gets in as an environment variable.
  assert.doesNotMatch(script, /\$\{\{/);
});
