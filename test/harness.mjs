// Starts Chromium with the extension and the fake host, in a profile of its own.
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { compile } from 'svelte/compiler';

const HERE = import.meta.dirname;
const EXTENSION_ID = 'dljgkicopabbnkkpdlfchhcoaafimjfc';
export const RESULTS = join(HERE, '../test-results');
export const EXTENSION_URL = `chrome-extension://${EXTENSION_ID}`;
export const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

/** Polls until `check` returns something truthy. */
export async function until(check, what, timeout = 5000) {
  const end = Date.now() + timeout;
  for (;;) {
    const value = await check();
    if (value) return value;
    if (Date.now() > end) throw new Error(`Timed out waiting for ${what}`);
    await sleep(25);
  }
}

/**
 * Chrome's permission question is browser UI that a script cannot answer, so
 * the test copy gets its host permissions at install. Everything else is the
 * extension as shipped.
 * @param {{grant?: string[], sites?: Record<string, 'on' | 'off'>, connected?: boolean, args?: string[]}} [options]
 */
export async function launch({ grant = ['https://*/*', 'http://*/*'], sites = {}, connected = true, args = [], ...rest } = {}) {
  mkdirSync(RESULTS, { recursive: true });
  const dir = mkdtempSync(join(RESULTS, 'profile-'));
  const profile = join(dir, 'profile');
  const extension = join(dir, 'extension');
  cpSync(join(HERE, '../extension'), extension, { recursive: true });
  const manifest = JSON.parse(readFileSync(join(extension, 'manifest.json'), 'utf8'));
  writeFileSync(join(extension, 'manifest.json'), JSON.stringify({ ...manifest, host_permissions: grant }));

  const host = join(dir, 'host.sh');
  writeFileSync(host, `#!/bin/sh\nFAKE_HOST_DIR='${dir}' exec '${process.execPath}' '${join(HERE, 'fake-host.mjs')}' "$@"\n`);
  chmodSync(host, 0o755);
  mkdirSync(join(profile, 'NativeMessagingHosts'), { recursive: true });
  const hostManifest = join(profile, 'NativeMessagingHosts/com.verenu.dictation.json');
  writeFileSync(hostManifest, JSON.stringify({
    name: 'com.verenu.dictation', description: 'Fake Verenu', path: host, type: 'stdio', allowed_origins: [`${EXTENSION_URL}/`],
  }));
  const control = (settings = {}) => {
    // In one step, because the host may be reading it.
    writeFileSync(join(dir, 'control.tmp'), JSON.stringify(settings));
    renameSync(join(dir, 'control.tmp'), join(dir, 'control.json'));
  };
  control();

  const context = await chromium.launchPersistentContext(profile, {
    channel: 'chromium', headless: true, viewport: { width: 1100, height: 800 }, hasTouch: true,
    args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`, ...args], ...rest,
  });
  const worker = async () => context.serviceWorkers()[0] ?? context.waitForEvent('serviceworker');
  // null removes a value.
  const store = async (values) => (await worker()).evaluate(async (all) => {
    await chrome.storage.local.set(all);
    await chrome.storage.local.remove(Object.keys(all).filter((key) => all[key] === null));
  }, values);
  await until(async () => (await worker()).evaluate(async () => (await chrome.scripting?.getRegisteredContentScripts())?.length > 0 || !(await chrome.permissions.getAll()).origins?.length), 'content scripts');
  /** Connected and with the sites given above, whatever earlier tests did. */
  const reset = async () => {
    control();
    await (await worker()).evaluate(() => chrome.storage.session.clear());
    await store({ sites, settings: null, ...(connected ? { token: 'ab'.repeat(32), paired: true } : { token: null, paired: null }) });
  };
  await reset();

  const log = () => (existsSync(join(dir, 'log.jsonl')) ? readFileSync(join(dir, 'log.jsonl'), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
  return {
    context, control, store, reset, worker, log, hostManifest,
    stored: async (key) => (await worker()).evaluate(async (k) => (await chrome.storage.local.get(k))[k] ?? null, key),
    ops: () => log().map((entry) => entry.op),
    clearLog: () => rmSync(join(dir, 'log.jsonl'), { force: true }),
    /** Runs a function next to our content scripts, in every frame of a tab. */
    async inContentScript(page, func, ...params) {
      const tabId = await tabOf(await worker(), page);
      // A string, because the worker's CSP does not let us build a function there.
      return (await worker()).evaluate(`chrome.scripting.executeScript({
        target: { tabId: ${tabId}, allFrames: true }, args: ${JSON.stringify(params)}, func: ${func},
      }).then((run) => run.map((r) => ({ frame: r.frameId, value: r.result })))`);
    },
    /** What the keyboard command does. Scripts cannot press browser shortcuts. */
    async command(page) {
      const sw = await worker();
      await sw.evaluate((id) => chrome.commands.onCommand.dispatch('dictate', { id }), await tabOf(sw, page));
    },
    /** The toolbar popup as it looks over `page`. Headless Chromium has no toolbar, so it opens in a tab and is told which tab is active. */
    async popup(page) {
      const id = await tabOf(await worker(), page);
      const popup = await context.newPage();
      await popup.setViewportSize({ width: 340, height: 480 });
      await popup.addInitScript((tabId) => {
        if (globalThis.chrome?.tabs) chrome.tabs.query = async () => [await chrome.tabs.get(tabId)];
      }, id);
      await popup.goto(`${EXTENSION_URL}/pages/popup.html`);
      return popup;
    },
    async close() {
      await context.close();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

async function tabOf(worker, page) {
  const url = page.url();
  return worker.evaluate(async (u) => (await chrome.tabs.query({})).find((t) => t.url === u)?.id, url);
}

const svelte = {
  name: 'svelte',
  setup: (esbuild) => esbuild.onLoad({ filter: /\.svelte$/ }, ({ path }) => ({ contents: compile(readFileSync(path, 'utf8'), { filename: path }).js.code })),
};

/** Serves test/pages. `/name` is a page made of name.html or name.js. */
export async function serve() {
  const cache = new Map();
  const bundle = async (name) => {
    const { outputFiles } = await build({
      entryPoints: [join(HERE, 'pages', name)], bundle: true, write: false, format: 'esm', outdir: '/out', logLevel: 'error', minify: true,
      loader: { '.ttf': 'dataurl', '.svg': 'dataurl', '.woff': 'dataurl', '.woff2': 'dataurl' }, plugins: [svelte], conditions: ['svelte', 'browser'],
      define: { 'process.env.NODE_ENV': '"production"', global: 'globalThis' },
    });
    return Object.fromEntries(outputFiles.map((f) => [f.path.endsWith('.css') ? 'css' : 'js', f.text]));
  };
  const server = createServer(async (request, response) => {
    const { pathname } = new URL(request.url, 'http://x');
    const [, name, kind] = /^\/([\w-]+)(?:\.(js|css))?$/.exec(pathname) ?? [];
    const reply = (type, body) => response.writeHead(200, { 'content-type': `${type}; charset=utf-8`, 'access-control-allow-origin': '*' }).end(body);
    try {
      const html = join(HERE, 'pages', `${name}.html`);
      if (name && !kind && existsSync(html)) return reply('text/html', readFileSync(html));
      if (!name || !existsSync(join(HERE, 'pages', `${name}.js`))) return response.writeHead(404).end();
      if (!kind) {
        return reply('text/html', `<!doctype html><meta charset="utf-8"><title>${name}</title><link rel="stylesheet" href="/${name}.css">
          <style>body{font:16px sans-serif;margin:160px 40px}.composer{border:1px solid #999;padding:8px;width:640px}[contenteditable],textarea{min-height:60px;width:600px}</style>
          <body><script type="module" src="/${name}.js"></script>`);
      }
      if (!cache.has(name)) cache.set(name, bundle(`${name}.js`));
      return reply(kind === 'css' ? 'text/css' : 'text/javascript', (await cache.get(name))[kind] ?? '');
    } catch (error) {
      response.writeHead(500).end(String(error));
      console.error(error);
    }
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const { port } = /** @type {import('node:net').AddressInfo} */ (server.address());
  // Two names for one server, so tests have two origins.
  return { url: `http://localhost:${port}`, other: `http://127.0.0.1:${port}`, close: () => server.close() };
}
