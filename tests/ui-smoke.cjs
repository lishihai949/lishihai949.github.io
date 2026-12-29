const fs = require('fs');
const path = require('path');
const http = require('http');
let playwright;
try { playwright = require('playwright'); }
catch (_) { playwright = require('/opt/vm/preinstall/npm-global/lib/node_modules/playwright'); }
const { chromium } = playwright;
const chromiumPath = process.env.CHROMIUM_PATH || (fs.existsSync('/usr/local/bin/chromium') ? '/usr/local/bin/chromium' : undefined);
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

(async () => {
  const root = path.resolve(__dirname, '..');
  const server = http.createServer((req, res) => {
    const pathname = new URL(req.url, 'http://localhost').pathname;
    const file = path.join(root, pathname === '/' ? 'index.html' : pathname.replace(/^\//, ''));
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });
    res.end(fs.readFileSync(file));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true, args: ['--no-sandbox'] });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, colorScheme: 'light', permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  let dnsMode = 'good';
  let speedFail = false;
  let ednsCounter = 0;

  await page.route('**/*', async route => {
    const url = route.request().url();
    const parsed = new URL(url);
    const headers = { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (parsed.hostname === 'api64.ipify.org' || parsed.hostname === 'api.ipify.org' || parsed.hostname === 'ipv4.icanhazip.com') return route.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'text/plain' }, body: '192.0.2.10' });
    if (parsed.hostname === 'api6.ipify.org' || parsed.hostname === 'ipv6.icanhazip.com') return route.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'text/plain' }, body: '2001:db8::10' });
    if (parsed.hostname === 'edns.ip-api.com') {
      const samples = dnsMode === 'mixed'
        ? [{ ip: '1.1.1.1', geo: 'Cloudflare Inc' }, { ip: '8.8.8.8', geo: 'Google LLC' }]
        : dnsMode === 'unknown'
          ? [{ ip: '192.0.2.30', geo: '' }, { ip: '192.0.2.31', geo: '' }]
          : [{ ip: '1.1.1.1', geo: 'Cloudflare Inc' }, { ip: '1.0.0.1', geo: 'Cloudflare Inc' }];
      const sample = samples[ednsCounter++ % samples.length];
      return route.fulfill({ status: 200, headers, body: JSON.stringify({ dns: sample }) });
    }
    if (parsed.hostname === 'api.ipapi.is') return route.fulfill({ status: 200, headers, body: JSON.stringify({ company: { name: 'Example Network' }, asn: { asn: 64500, org: 'Example Network' }, is_datacenter: false, is_vpn: false, is_proxy: false, is_tor: false, is_abuser: false, abuser_score: '0 - Very Low', is_bogon: false }) });
    if (parsed.hostname === 'ipwho.is') return route.fulfill({ status: 200, headers, body: JSON.stringify({ success: true, type: 'IPv4', connection: { asn: 64500, org: 'Example Network', isp: 'Example Network', type: 'isp' } }) });
    if (['dns.alidns.com', 'doh.pub', 'doh.360.cn', 'cloudflare-dns.com', 'dns.google'].includes(parsed.hostname)) {
      const type = Number(parsed.searchParams.get('type') || 1);
      return route.fulfill({ status: 200, headers, body: JSON.stringify({ Status: 0, Answer: [{ type, data: type === 28 ? '2001:db8::20' : '192.0.2.20' }] }) });
    }
    if (parsed.hostname === 'speed.cloudflare.com' && parsed.pathname === '/__down') {
      const requested = Number(parsed.searchParams.get('bytes') || 0);
      if (speedFail && requested > 0) return route.fulfill({ status: 503, headers, body: JSON.stringify({ error: 'mock speed failure' }) });
      const body = requested === 0 ? Buffer.alloc(0) : Buffer.alloc(200000, 1);
      return route.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/octet-stream', 'Content-Length': String(body.length) }, body });
    }
    if (parsed.hostname === 'speed.cloudflare.com' && parsed.pathname === '/__up') return route.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'text/plain' }, body: '' });
    return route.continue();
  });

  const origin = `http://127.0.0.1:${server.address().port}`;
  await page.goto(origin);
  if (await page.locator('#expected').count()) throw new Error('Expected-DNS selector still exists');
  await page.click('#scanButton');
  await page.waitForSelector('#results:not(.hidden)');
  await page.waitForSelector('#verdict.good');
  await page.waitForFunction(() => JSON.parse(document.getElementById('rawReport').textContent).scanMode === 'quick');
  if ((await page.textContent('#overallTitle')) !== '未发现 DNS 泄露迹象') throw new Error('Missing top green verdict');
  const summary = await page.textContent('#summary');
  for (const expected of ['未发现', '无法确认', '192.0.2.10', '2001:db8::10', 'Cloudflare', '未检测']) {
    if (!summary.includes(expected)) throw new Error('Missing quick summary value: ' + expected);
  }
  if (await page.locator('#dohCard').isVisible()) throw new Error('Quick mode must hide DoH checks');
  if (await page.locator('#ipQualityCard').isVisible()) throw new Error('Quick mode must hide IP risk details');
  if (await page.locator('#rawReport').isVisible()) throw new Error('Raw JSON should be collapsed');
  const order = await page.evaluate(() => document.getElementById('verdict').compareDocumentPosition(document.getElementById('results')) & Node.DOCUMENT_POSITION_FOLLOWING);
  if (!order) throw new Error('Results are not near the top');
  await page.click('#copyButton');
  await page.waitForFunction(() => document.getElementById('toast').textContent.includes('报告已复制'));

  await page.click('#deepScanButton');
  await page.waitForFunction(() => JSON.parse(document.getElementById('rawReport').textContent).scanMode === 'deep');
  await page.waitForFunction(() => !document.getElementById('dohCard').classList.contains('hidden'));
  const doh = await page.textContent('#dohResults');
  for (const provider of ['阿里 DNS', '腾讯 DNSPod', '360 DNS', 'Cloudflare', 'Google']) {
    if (!doh.includes(provider)) throw new Error('Missing deep provider: ' + provider);
  }
  if (!(await page.textContent('#ipQuality')).includes('192.0.2.10')) throw new Error('Deep IP risk data missing');

  await page.click('#advancedCard > summary');
  await page.click('#queryDetails > summary');
  await page.fill('#domain', 'example.com');
  await page.click('#queryButton');
  await page.waitForFunction(() => document.getElementById('queryResult').textContent.includes('192.0.2.20'));
  await page.selectOption('#queryType', '28');
  await page.click('#queryButton');
  await page.waitForFunction(() => document.getElementById('queryResult').textContent.includes('2001:db8::20'));
  await page.click('#advancedCard > summary');

  dnsMode = 'mixed';
  await page.click('#scanButton');
  await page.waitForSelector('#verdict.bad');
  if (!(await page.textContent('#overallTitle')).includes('疑似 DNS 泄露')) throw new Error('Mixed DNS did not turn red');
  dnsMode = 'unknown';
  await page.click('#scanButton');
  await page.waitForSelector('#verdict.unknown');
  if ((await page.textContent('#dnsValue')) !== '无法确认') throw new Error('Unknown DNS should not be guessed');
  dnsMode = 'good';
  await page.click('#scanButton');
  await page.waitForSelector('#verdict.good');

  await page.emulateMedia({ colorScheme: 'dark' });
  await page.waitForFunction(() => getComputedStyle(document.body).backgroundColor === 'rgb(0, 0, 0)');
  await page.evaluate(() => { document.getElementById('toast').classList.remove('show'); window.scrollTo(0, 0); });
  await page.screenshot({ path: path.join(root, 'docs/app-preview-dark.png'), fullPage: false });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.waitForFunction(() => getComputedStyle(document.body).backgroundColor === 'rgb(245, 245, 247)');
  await page.screenshot({ path: path.join(root, 'docs/app-preview.png'), fullPage: false });

  await page.click('#speedButton');
  await page.waitForFunction(() => document.getElementById('speedState').textContent.includes('测速完成'));
  for (const id of ['downloadSpeed', 'uploadSpeed', 'speedLatency']) {
    const value = await page.textContent('#' + id);
    if (!value || value === '—' || value === '失败') throw new Error('Speed result missing: ' + id);
  }
  const needle = await page.locator('#speedNeedle').evaluate(node => ({ transform: node.style.transform, transition: getComputedStyle(node).transitionProperty }));
  if (!needle.transform || needle.transform.includes('-90')) throw new Error('Speed needle did not move');
  if (!needle.transition.includes('transform')) throw new Error('Speed needle animation is missing');

  speedFail = true;
  await page.click('#speedButton');
  await page.waitForFunction(() => document.getElementById('speedState').textContent.includes('测速失败'));
  if ((await page.textContent('#downloadSpeed')) !== '失败') throw new Error('Failed download must not show a fake speed');
  if ((await page.textContent('#speedValue')) !== '0') throw new Error('Failed test gauge must reset to zero');
  speedFail = false;
  await page.click('#speedButton');
  await page.waitForFunction(() => document.getElementById('speedState').textContent.includes('测速完成'));
  await page.locator('#speedCard').screenshot({ path: path.join(root, 'docs/speed-preview.png') });

  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 844 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (overflow > 1) throw new Error(`Horizontal overflow at ${width}px: ${overflow}px`);
  }
  if (errors.length) throw new Error('JavaScript errors: ' + errors.join(' | '));
  await browser.close();
  await new Promise(resolve => server.close(resolve));
  console.log('APPLE_UI_SMOKE_OK: quick/deep separation, auto DNS green/red/unknown, browser speed success/failure, animated gauge, copy, domain query, system light/dark, responsive widths 320/390/768');
})().catch(error => { console.error(error); process.exit(1); });
