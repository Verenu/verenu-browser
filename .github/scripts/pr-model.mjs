// Closes a pull request that names no AI model, and opens it again once it does. Run by workflows/pr-model.yml.
// It cannot tell who wrote the code. It only holds people to saying which model did.
import { pathToFileURL } from 'node:url';

const MARK = '<!-- pr-model -->';
const BOT = 'github-actions[bot]';
const COMMENT = `${MARK}
Closed, because the description does not name the AI model that wrote the code.

This project only takes code written by AI agents. If an agent wrote this, edit the description and add a line like this one. The pull request then opens again by itself:

\`\`\`
Model used: Claude Opus 5.6 in Claude Code
\`\`\`

If you wrote the code by hand, please open an issue instead, or let your agent write it.`;

/** What the description gives as "Model used", on the same line or the next one. Empty if it names none. @param {string | null} body */
export function modelIn(body) {
  const lines = (body ?? '').replace(/<!--[\s\S]*?(-->|$)/g, '').split(/\r?\n/).filter((line) => line.trim());
  const clean = (/** @type {string} */ text) => text.replace(/^[\s>*_`:-]+|[\s*_`.]+$/g, '');
  for (const [i, line] of lines.entries()) {
    const found = /^[\s>#*_-]*models?[ \t]+used\b(.*)$/i.exec(line);
    if (!found) continue;
    const next = lines[i + 1] ?? '';
    const model = clean(found[1]) || (/^\s*#/.test(next) ? '' : clean(next));
    const isNone = /^(none|no|not|n\/?a|nothing|human|me|myself|i|by hand|hand|manual(ly)?|unknown|tbd|todo)\b/i.test(model);
    const isVague = /^(yes|(an? )?(ai|llm|agent|model)( agent| model)?)$/i.test(model);
    if (/\p{L}/u.test(model) && !isNone && !isVague) return model;
  }
  return '';
}

/**
 * Uses the pull request as it is now, not as it was when the event was sent.
 * @param {(method: string, path: string, body?: object) => Promise<any>} api @param {string | number} number
 */
export async function check(api, number) {
  const pull = await api('GET', `pulls/${number}`);
  if (pull.user.type === 'Bot' || pull.merged) return 'skipped';
  const model = modelIn(pull.body);
  if (pull.state === 'open') {
    if (model) return `names ${JSON.stringify(model)}`;
    const comments = await api('GET', `issues/${number}/comments?per_page=100`);
    if (!comments.some((/** @type {any} */ c) => c.user.login === BOT && c.body.includes(MARK))) await api('POST', `issues/${number}/comments`, { body: COMMENT });
    await api('PATCH', `pulls/${number}`, { state: 'closed' });
    return 'closed';
  }
  // One that a person closed stays closed.
  if (!model || (await api('GET', `issues/${number}`)).closed_by?.login !== BOT) return 'stays closed';
  await api('PATCH', `pulls/${number}`, { state: 'open' });
  return 'opened again';
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { GITHUB_API_URL, GITHUB_REPOSITORY, GITHUB_TOKEN, PR_NUMBER } = process.env;
  console.log(await check(async (method, path, body) => {
    const answer = await fetch(`${GITHUB_API_URL}/repos/${GITHUB_REPOSITORY}/${path}`, {
      method, body: body && JSON.stringify(body),
      headers: { accept: 'application/vnd.github+json', authorization: `Bearer ${GITHUB_TOKEN}`, 'x-github-api-version': '2022-11-28' },
    });
    if (!answer.ok) throw new Error(`${method} ${path}: ${answer.status} ${await answer.text()}`);
    return answer.json();
  }, PR_NUMBER ?? ''));
}
