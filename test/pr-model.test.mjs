import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { check, modelIn } from '../.github/scripts/pr-model.mjs';

test('finds the model', () => {
  for (const [body, model] of [
    ['Model used: Claude Opus 5.6 in Claude Code', 'Claude Opus 5.6 in Claude Code'],
    ['Fix.\r\n\r\n**Model used:** o3\r\n', 'o3'],
    ['## Model Used\n\n- Anthropic Claude Opus 5.6 (`claude-opus-5-6`)\n\n## Next', 'Anthropic Claude Opus 5.6 (`claude-opus-5-6`)'],
    ['Models used: Meta Llama and Nova', 'Meta Llama and Nova'],
  ]) assert.equal(modelIn(body), model);
});

test('finds no model', () => {
  const template = readFileSync(new URL('../.github/pull_request_template.md', import.meta.url), 'utf8');
  for (const body of [null, '', template, 'Fixed a typo.', 'Model used:', 'Model used: none', 'Model used: None - human-authored', 'Model used: N/A', 'Model used: I wrote it', 'Model used: AI',
    '## Model used\n\n## Risks', '<!-- Model used: Claude -->']) {
    assert.equal(modelIn(body), '', String(body));
  }
});

/** @param {object} pull @param {{comments?: object[], closedBy?: string}} [more] */
async function run(pull, { comments = [], closedBy } = {}) {
  /** @type {string[]} */
  const done = [];
  const result = await check(async (method, path, body) => {
    if (method !== 'GET') done.push(`${method} ${path} ${/** @type {any} */ (body).state ?? 'comment'}`);
    if (path.startsWith('pulls/')) return { state: 'open', merged: false, user: { type: 'User' }, body: '', ...pull };
    return path.includes('comments') ? comments : { closed_by: closedBy ? { login: closedBy } : null };
  }, 7);
  return [result, ...done];
}
const bot = 'github-actions[bot]';
const body = 'Model used: Claude Opus 5.6';

test('closes, comments once, and opens again', async () => {
  assert.deepEqual(await run({}), ['closed', 'POST issues/7/comments comment', 'PATCH pulls/7 closed']);
  assert.deepEqual(await run({}, { comments: [{ user: { login: bot }, body: '<!-- pr-model --> x' }] }), ['closed', 'PATCH pulls/7 closed']);
  assert.deepEqual(await run({ body }), ['names "Claude Opus 5.6"']);
  assert.deepEqual(await run({ state: 'closed', body }, { closedBy: bot }), ['opened again', 'PATCH pulls/7 open']);
});

test('leaves the others alone', async () => {
  assert.deepEqual(await run({ state: 'closed', body }, { closedBy: 'someone' }), ['stays closed']);
  assert.deepEqual(await run({ state: 'closed' }, { closedBy: bot }), ['stays closed']);
  assert.deepEqual(await run({ state: 'closed', merged: true, body }), ['skipped']);
  assert.deepEqual(await run({ user: { type: 'Bot' } }), ['skipped']);
});
