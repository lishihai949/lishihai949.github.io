const fs = require('fs');
const path = require('path');
let playwright;
try { playwright = require('playwright'); }
catch (_) { playwright = require('/opt/vm/preinstall/npm-global/lib/node_modules/playwright'); }
const { chromium } = playwright;
const chromiumPath = process.env.CHROMIUM_PATH || (fs.existsSync('/usr/local/bin/chromium') ? '/usr/local/bin/chromium' : undefined);

(async () => {
  const root = path.resolve(__dirname, '..');
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true, args: ['--no-sandbox'] });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    window.__copied = '';
    window.__shared = '';
    window.__requested = [];
    const json = data => new Response(JSON.stringify(data), { status: 200, headers: { 'Content-Type': 'application/json' } });
    const text = data => new Response(data, { status: 200, headers: { 'Content-Type': 'text/plain' } });
    window.fetch = async url => {
      url = String(url);
      window.__requested.push(url);
      if (url.includes('api64.ipify.org')) return text('192.0.2.10');
      if (url.includes('api6.ipify.org')) return text('2001:db8::10');
      if (url.includes('api.ipapi.is')) return json({
        ip: '192.0.2.10', is_bogon: false, company: 'Example Network', asn: 'AS64500 Example Network',
        city: 'Example City', region: 'Example Region', country: 'Example Country',
        is_datacenter: true, is_vpn: false, is_proxy: false, is_tor: false, is_abuser: false,
        abuser_score: '0.0000 (Low)'
      });
      if (url.includes('ipwho.is')) return json({
        success: true, type: 'IPv4', city: 'Example City', region: 'Example Region', country: 'Example Country',
        connection: { asn: 64500, org: 'Example Network', isp: 'Example Network', type: 'hosting', rir: 'apnic' }
      });
      if (url.includes('edns.ip-api.com')) return json({ dns: { ip: '192.0.2.53', geo: 'China - Hangzhou Alibaba Advertising Co.,Ltd.' } });
      if (/alidns|doh\.pub|doh\.360|cloudflare-dns|dns\.google/.test(url)) return json({ Status: 0, Answer: [{ type: 1, data: '192.0.2.1', TTL: 60 }] });
      return new Response('not found', { status: 404 });
    };
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async value => { window.__copied = value; } } });
    Object.defineProperty(navigator, 'share', { configurable: true, value: async value => { window.__shared = value.text; } });
  });

  await page.goto('file://' + path.join(root, 'index.html'));
  await page.selectOption('#expected', 'alidns');
  await page.click('.key-box > summary');
  await page.fill('#apiKey', 'secret-test-key');
  await page.click('#scanButton');
  await page.waitForSelector('#results:not(.hidden)', { timeout: 15000 });
  await page.waitForFunction(() => document.getElementById('ipQuality').textContent.includes('0.0000 (Low)'));
  const raw = await page.textContent('#rawReport');
  if (raw.includes('secret-test-key')) throw new Error('API key leaked into report');
  if (!raw.includes('abuserScore')) throw new Error('Enhanced risk result missing');
  const doh = await page.textContent('#dohResults');
  for (const provider of ['阿里 DNS', '腾讯 DNSPod', '360 DNS', 'Cloudflare', 'Google']) {
    if (!doh.includes(provider)) throw new Error('Missing provider: ' + provider);
  }
  const dns = await page.textContent('#dnsLeak');
  if (!dns.includes('与预期服务商一致')) throw new Error('DNS expected-provider assessment failed');
  await page.click('#copyButton');
  await page.waitForFunction(() => window.__copied.includes('海哥网络检测报告'));
  await page.click('#shareButton');
  await page.waitForFunction(() => window.__shared.includes('abuser_score'));
  const downloadEvent = page.waitForEvent('download');
  await page.click('#downloadButton');
  const download = await downloadEvent;
  if (!download.suggestedFilename().endsWith('.json')) throw new Error('JSON download failed');
  await page.fill('#domain', 'example.com');
  await page.click('#queryButton');
  await page.waitForFunction(() => document.getElementById('queryResult').textContent.includes('192.0.2.1'));
  await page.evaluate(() => {
    document.querySelector('.key-box').open = false;
    if (document.activeElement) document.activeElement.blur();
    document.getElementById('toast').classList.remove('show');
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(120);
  await page.screenshot({ path: path.join(root, 'docs/app-preview.png'), fullPage: false });

  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 844 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (overflow > 1) throw new Error(`Horizontal overflow at ${width}px: ${overflow}px`);
  }
  if (errors.length) throw new Error('JavaScript errors: ' + errors.join(' | '));
  await browser.close();
  console.log('APPLE_UI_SMOKE_OK: scan, enhanced risk, DNS assessment, 5 DoH providers, copy/share/download, domain query, key non-disclosure, responsive widths, no JS errors');
})().catch(error => { console.error(error); process.exit(1); });
