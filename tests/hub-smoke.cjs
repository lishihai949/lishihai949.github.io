const fs = require('fs');
const path = require('path');
const http = require('http');
let playwright;
try { playwright = require('playwright'); }
catch (_) { playwright = require('/opt/vm/preinstall/npm-global/lib/node_modules/playwright'); }
const { chromium } = playwright;
const chromiumPath = process.env.CHROMIUM_PATH || (fs.existsSync('/usr/local/bin/chromium') ? '/usr/local/bin/chromium' : undefined);
const expected = [
  'alidns-balanced.mobileconfig', 'alidns-strict.mobileconfig', 'dnspod.mobileconfig',
  'cloudflare-unfiltered.mobileconfig', 'hong-kong.mobileconfig', 'tokyo-japan.mobileconfig',
  'los-angeles-us.mobileconfig', 'onedns-pure.mobileconfig', 'adguard-unfiltered.mobileconfig'
];

(async () => {
  const root = path.resolve(__dirname, '..');
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const file = path.resolve(root, pathname === '/' ? 'index.html' : '.' + pathname);
    if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403); res.end(); return; }
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    const ext = path.extname(file);
    const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.mobileconfig': 'application/octet-stream', '.md': 'text/plain; charset=utf-8' };
    res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream' });
    res.end(fs.readFileSync(file));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const origin = `http://127.0.0.1:${server.address().port}`;

  await page.goto(origin + '/#install');
  await page.waitForSelector('#profilesView:not(.hidden)');
  if (!(await page.locator('#detectView').evaluate(node => node.classList.contains('hidden')))) throw new Error('Detection view must be hidden on install hash');
  if (await page.locator('.profile-card').count() !== 9) throw new Error('Expected exactly 9 profile cards');
  if (!(await page.textContent('#profileGroups')).includes('历史归档')) throw new Error('Historical profiles are not separated');

  const links = await page.locator('.profile-card > a.install-button').evaluateAll(nodes => nodes.map(node => ({ href: node.getAttribute('href'), download: node.hasAttribute('download') })));
  const actual = links.map(item => path.basename(item.href)).sort();
  if (JSON.stringify(actual) !== JSON.stringify([...expected].sort())) throw new Error('Profile links do not match the 9 expected files');
  if (links.some(item => item.download)) throw new Error('Profile links must not force Files-app download');

  for (const name of expected) {
    const response = await page.request.get(origin + '/profiles/' + name);
    if (response.status() !== 200) throw new Error(name + ' HTTP ' + response.status());
    const body = await response.text();
    if (!body.includes('com.apple.dnsSettings.managed') || !body.includes('<plist')) throw new Error(name + ' is not a DNS plist');
  }

  const importRequests = [];
  const importListener = request => importRequests.push(request.url());
  page.on('request', importListener);
  await page.setInputFiles('#localProfileInput', path.join(root, 'profiles/alidns-balanced.mobileconfig'));
  await page.waitForFunction(() => document.getElementById('localProfileResult').textContent.includes('HTTPS（DoH）'));
  const inspection = await page.textContent('#localProfileResult');
  for (const value of ['阿里', 'IPv4＋IPv6', '允许回退', 'dns.alidns.com']) {
    if (!inspection.includes(value)) throw new Error('Local profile inspection missing: ' + value);
  }
  if (importRequests.length) throw new Error('Local profile import unexpectedly made network requests: ' + importRequests.join(', '));
  page.off('request', importListener);

  await page.setInputFiles('#localProfileInput', { name: 'broken.mobileconfig', mimeType: 'text/xml', buffer: Buffer.from('<plist><dict><key>broken</key></dict></plist>') });
  await page.waitForSelector('#localProfileResult .notice.bad');
  await page.click('#localProfileResult button[data-action="clear"]');
  if (!(await page.textContent('#localProfileResult')).includes('尚未选择文件')) throw new Error('Local profile clear did not reset');

  await page.click('#detectTab');
  await page.waitForSelector('#detectView:not(.hidden)');
  if (!(await page.locator('#profilesView').evaluate(node => node.classList.contains('hidden')))) throw new Error('Install view did not hide');
  await page.click('#profilesTab');
  await page.waitForSelector('#profilesView:not(.hidden)');

  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 844 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (overflow > 1) throw new Error(`Install view horizontal overflow at ${width}px: ${overflow}px`);
  }
  if (errors.length) throw new Error('JavaScript errors: ' + errors.join(' | '));
  await browser.close();
  await new Promise(resolve => server.close(resolve));
  console.log('HUB_SMOKE_OK: install/detect tabs, 9 profile downloads, archive separation, Safari-friendly links, responsive widths 320/390/768');
})().catch(error => { console.error(error); process.exit(1); });
