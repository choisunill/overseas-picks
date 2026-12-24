// Drives an installed Chrome over the DevTools protocol, so tests and captures need no package.
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const bin = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => p && existsSync(p));
export async function open() {
  if (!bin) throw new Error('Chrome not found. Set CHROME to its path.');
  const dir = await mkdtemp(join(tmpdir(), 'foreign-'));
  const proc = spawn(bin, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--hide-scrollbars', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const port = await new Promise((ok, no) => { let s = ''; proc.stderr.on('data', d => { const m = /127\.0\.0\.1:(\d+)/.exec(s += d); if (m) ok(m[1]); }); proc.on('exit', () => no(new Error('Chrome closed'))); });
  const tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page');
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise(ok => { ws.onopen = ok; });
  let id = 0; const wait = new Map(), errors = [], events = [];
  ws.onmessage = m => {
    const d = JSON.parse(m.data);
    if (d.id) { const w = wait.get(d.id); wait.delete(d.id); d.error ? w.no(new Error(d.error.message)) : w.ok(d.result); }
    else if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text);
    else if (d.method === 'Page.loadEventFired') events.splice(0).forEach(f => f());
  };
  const send = (method, params = {}) => new Promise((ok, no) => { wait.set(++id, { ok, no }); ws.send(JSON.stringify({ id, method, params })); });
  await send('Page.enable'); await send('Runtime.enable');
  const run = async code => {
    const r = await send('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true, userGesture: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  return {
    run, errors,
    size: (width, height, scale = 2) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: width < 700 }),
    async go(url) { const loaded = new Promise(ok => events.push(ok)); await send('Page.navigate', { url }); await loaded; await run('document.fonts.ready.then(()=>1)'); },
    async shot(full = false) { return Buffer.from((await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: full, ...(full ? { clip: { x: 0, y: 0, ...(await run('({width:innerWidth,height:document.documentElement.scrollHeight})')), scale: 1 } } : {}) })).data, 'base64'); },
    async close() { const gone = new Promise(ok => proc.once('exit', ok)); await send('Browser.close').catch(() => {}); ws.close(); await gone; await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {}); },
  };
}
