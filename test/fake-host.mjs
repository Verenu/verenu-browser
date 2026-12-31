// A stand-in for Verenu's native messaging host. It speaks the same protocol
// but has no microphone: what it does comes from control.json next to the
// script Chrome started, and every request is written to log.jsonl there.
import { appendFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.env.FAKE_HOST_DIR;
const DEFAULTS = {
  running: true, // false: Verenu is not running
  pairing: 'approved', // what pair_status answers: approved, pending, denied_or_expired
  known: true, // false: the token was revoked
  ready: true, // false: not_configured
  busy: false,
  readyDelay: 0,
  startDelay: 0,
  startError: '', // error code for `start`
  text: 'Hello from Verenu.',
  processing: 80, // milliseconds between stop and the result
  result: '', // a `failed` code instead of text
  during: '', // while recording: crash, quit, revoked, user_stop, user_cancel
};
const control = () => ({ ...DEFAULTS, ...JSON.parse(readFileSync(join(dir, 'control.json'), 'utf8')) });

const send = (message) => {
  const body = Buffer.from(JSON.stringify(message));
  const head = Buffer.alloc(4);
  head.writeUInt32LE(body.length);
  process.stdout.write(Buffer.concat([head, body]));
};
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const fail = (code) => {
  throw Object.assign(new Error(code), { code });
};

let session = null;
const set = (state, extra = {}) => {
  if (!session || ['done', 'failed', 'cancelled'].includes(session.state)) return;
  session = { ...session, state, seq: session.seq + 1, ...extra };
};
const view = () => {
  const { id, state, seq, text, code } = session;
  return { version: 1, session: id, state, seq, ...(state === 'recording' && { level: 0.4 }), ...(text !== undefined && { text }), ...(code && { code }) };
};
const finish = async () => {
  set('processing');
  await sleep(control().processing);
  const { result, text } = control();
  if (result) set('failed', { code: result });
  else set('done', { text });
};

const ops = {
  hello: () => ({ protocol: 1, running: control().running }),
  pair: ({ name }) => {
    if (typeof name !== 'string' || !name || /verenu/i.test(name)) fail('invalid');
    return { code: 'A1B2C3D4E5F6', expires_in_seconds: 120 };
  },
  pair_status: () => ({ status: control().pairing }),
  unpair: () => ({ revoked: true }),
  ready: async () => {
    const { ready, busy, readyDelay } = control();
    await sleep(readyDelay);
    return ready && !busy ? { version: 1, ready: true, busy: false } : { ready: false, busy, ...(ready ? {} : { reason: 'not_configured' }) };
  },
  start: async ({ site }) => {
    const c = control();
    if (site !== undefined && !/^[a-z0-9.-]+(:\d+)?$/.test(site)) fail('invalid');
    await sleep(c.startDelay);
    if (c.busy) fail('busy');
    if (c.startError) fail(c.startError);
    session = { id: crypto.randomUUID(), state: 'recording', seq: 1 };
    if (c.during === 'crash') setTimeout(() => process.exit(1), 300);
    if (c.during === 'revoked') setTimeout(() => set('cancelled', { code: 'revoked' }), 300);
    if (c.during === 'user_cancel') setTimeout(() => set('cancelled', { code: 'cancelled_by_user' }), 300);
    if (c.during === 'user_stop') setTimeout(finish, 300);
    if (c.during === 'quit') setTimeout(() => (session.quit = true), 300);
    return { version: 1, session: session.id, state: 'recording', max_seconds: 600 };
  },
  status: async ({ session: id, since = 0, wait_ms = 0 }) => {
    for (let waited = 0; ; waited += 10) {
      if (session?.id !== id) fail('not_found');
      if (session.quit) fail('not_running');
      if (session.seq > since || waited >= wait_ms) return view();
      await sleep(10);
    }
  },
  stop: ({ session: id }) => {
    if (session?.id !== id) fail('not_found');
    if (session.state === 'recording') finish();
    return view();
  },
  cancel: ({ session: id }) => {
    if (session?.id !== id) fail('not_found');
    set('cancelled', { code: 'cancelled_by_app' });
    return view();
  },
};

async function handle({ id, op, token, ...params }) {
  appendFileSync(join(dir, 'log.jsonl'), `${JSON.stringify({ op, hasToken: /^[0-9a-f]{64}$/.test(token ?? ''), ...params })}\n`);
  try {
    if (!Object.hasOwn(ops, op)) fail('unknown_op');
    if (op !== 'hello') {
      if (!/^[0-9a-f]{64}$/.test(token ?? '')) fail('invalid');
      if (!control().running) fail('not_running');
      if (!control().known && !op.startsWith('pair')) fail('unauthorized');
    }
    send({ id, ok: true, result: await ops[op](params) });
  } catch (error) {
    send({ id, ok: false, error: { code: error.code ?? 'internal', message: 'Fake host error.' } });
  }
}

if (process.argv[2] !== 'chrome-extension://dljgkicopabbnkkpdlfchhcoaafimjfc/') process.exit(2);
let input = Buffer.alloc(0);
process.stdin.on('data', (chunk) => {
  input = Buffer.concat([input, chunk]);
  while (input.length >= 4 && input.length >= 4 + input.readUInt32LE(0)) {
    const size = input.readUInt32LE(0);
    handle(JSON.parse(input.subarray(4, 4 + size).toString()));
    input = input.subarray(4 + size);
  }
});
process.stdin.on('end', () => {
  if (session && ['recording', 'processing'].includes(session.state)) appendFileSync(join(dir, 'log.jsonl'), '{"op":"closed_while_active"}\n');
  process.exit(0);
});
