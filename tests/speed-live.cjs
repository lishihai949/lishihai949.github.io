// Real-network smoke test. Running this file consumes about 21 MB and does not mock speed results.
const fs = require('fs');
const path = require('path');
const http = require('http');
let playwright;
try { playwright = require('playwright'); }
catch (_) { playwright = require('/opt/vm/preinstall/npm-global/lib/node_modules/playwright'); }
const { chromium } = playwright;
const chromiumPath = process.env.CHROMIUM_PATH || (fs.existsSync('/usr/local/bin/chromium') ? '/usr/local/bin/chromium' : undefined);

(async () => {
  const root = path.resolve(__dirname, '..');
  const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
  const server = http.createServer((req, res) => {
    const pathname = new URL(req.url, 'http://localhost').pathname;
    const file = path.join(root, pathname === '/' ? 'index.html' : pathname.replace(/^\//, ''));
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
    res.end(fs.readFileSync(file));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}`);
  await page.click('#speedButton');
  await page.waitForFunction(() => /测速完成|部分完成|测速失败/.test(document.getElementById('speedState').textContent), null, { timeout: 150000 });
  const result = await page.evaluate(() => ({
    state: document.getElementById('speedState').textContent,
    downloadMbps: document.getElementById('downloadSpeed').textContent,
    uploadMbps: document.getElementById('uploadSpeed').textContent,
    latencyMs: document.getElementById('speedLatency').textContent,
    note: document.getElementById('speedNote').textContent,
    needle: document.getElementById('speedNeedle').style.transform
  }));
  await browser.close();
  await new Promise(resolve => server.close(resolve));
  if (errors.length) throw new Error(errors.join(' | '));
  if (result.state.includes('测速失败')) throw new Error(JSON.stringify(result));
  console.log('APPLE_SPEED_LIVE_OK ' + JSON.stringify(result));
})().catch(error => { console.error(error); process.exit(1); });
