'use strict';
const { spawn } = require('node:child_process');
const net = require('node:net');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aitdin-bench-'));
let child;

function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      server.close(() => resolve(port));
    });
  });
}
function percentile(values, fraction) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * fraction))] || 0;
}
async function main() {
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  child = spawn(process.execPath, [path.join(root, 'server.js')], {
    cwd: root,
    env: { ...process.env, HOST: '127.0.0.1', PORT: String(port), NODE_ENV: 'development', AITDIN_DATA_DIR: tempDir },
    stdio: 'ignore'
  });
  let ready = false;
  for (let i = 0; i < 80; i++) {
    try { const r = await fetch(`${base}/api/health`); if (r.ok) { ready = true; break; } } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  if (!ready) throw new Error('Benchmark server did not start.');
  const login = await fetch(`${base}/api/auth/login`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ handle: 'aya.notes', password: 'AitdinDemo2027!' })
  });
  if (!login.ok) throw new Error('Benchmark login failed.');
  const cookie = login.headers.get('set-cookie').split(';')[0];

  async function measure(label, url, headers = {}, concurrency = 8) {
    const results = [];
    const worker = async () => {
      for (let i=0;i<20;i++) {
        const started = performance.now();
        const response = await fetch(url, { headers });
        await response.arrayBuffer();
        if (!response.ok) throw new Error(`${label}: HTTP ${response.status}`);
        results.push(performance.now() - started);
      }
    };
    await Promise.all(Array.from({ length: concurrency }, () => worker()));
    const mean = results.reduce((a, b) => a + b, 0) / results.length;
    process.stdout.write(`${label.padEnd(18)} p50 ${percentile(results,.50).toFixed(2)} ms | p95 ${percentile(results,.95).toFixed(2)} ms | avg ${mean.toFixed(2)} ms | n=${results.length}, c=${concurrency}\n`);
  }

  process.stdout.write('Aitdin local benchmark — same machine, 8 parallel workers, 20 requests each.\n');
  await measure('Health API', `${base}/api/health`);
  await measure('Bootstrap API', `${base}/api/bootstrap`, { Cookie: cookie });
  await measure('App JS (gzip)', `${base}/app.js`, { 'Accept-Encoding': 'gzip' });
  await measure('Styles (gzip)', `${base}/styles.css`, { 'Accept-Encoding': 'gzip' });
}

main().catch(error => { process.stderr.write(`${error.stack || error}\n`); process.exitCode = 1; }).finally(() => {
  if (child && !child.killed) child.kill();
  fs.rmSync(tempDir, { recursive: true, force: true });
});
