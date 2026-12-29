(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const arr = value => Array.isArray(value) ? value : [];
  const HTTP_TIMEOUT = 8000;
  let lastReport = null;
  let scanning = false;
  let toastTimer = null;

  function esc(value) {
    if (value === null || value === undefined || value === '') return '—';
    return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function text(value, fallback = '—') {
    return value === null || value === undefined || value === '' ? fallback : String(value);
  }
  function joinParts(parts) { return parts.filter(v => v !== null && v !== undefined && v !== '').join(' · ') || '—'; }
  function noticeClass(status) { return status === 'good' ? 'good' : status === 'warn' ? 'warn' : status === 'unknown' ? 'unknown' : ''; }
  function statusEmoji(status) { return status === 'good' ? '✅' : status === 'warn' ? '⚠️' : status === 'unknown' ? '❔' : 'ℹ️'; }
  function flag(value, empty = '未读取') { return value === true ? '是' : value === false ? '否' : empty; }
  function networkType(value) {
    const map = { hosting: '机房 / 托管', isp: '运营商网络', business: '企业网络', education: '教育网络', government: '政府网络', inactive: '未活跃网络' };
    return map[String(value || '').toLowerCase()] || text(value, '未知');
  }
  function sourceState(source) { return source && source.ok ? '<span class="pill green">✓ 已返回</span>' : '<span class="pill orange">! 未返回</span>'; }
  function toast(message) {
    const node = $('toast');
    node.textContent = message;
    node.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => node.classList.remove('show'), 2400);
  }
  function setScanning(active) {
    $('scanButton').disabled = active;
    $('scanButton').textContent = active ? '检测中… 🛰️' : '开始检测 ✨';
    $('progress').classList.toggle('hidden', !active);
  }
  function progress(message) { $('progressText').textContent = message; }
  function errorText(error) {
    if (!error) return '未知错误';
    if (error.name === 'AbortError') return '请求超时';
    if (error instanceof TypeError) return '网络不可达、浏览器 CORS 限制或请求被拦截（浏览器未提供更细原因）';
    return String(error.message || error).replace(/[\r\n]+/g, ' ').slice(0, 180);
  }
  function hostOf(url) { try { return new URL(url).hostname; } catch (_) { return '接口'; } }
  function round1(value) { return Math.round(value * 10) / 10; }

  async function requestText(url, timeout = HTTP_TIMEOUT) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      const response = await fetch(url, {
        cache: 'no-store',
        signal: controller.signal,
        headers: { 'Accept': 'application/dns-json, application/json, text/plain, */*' }
      });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return await response.text();
    } finally {
      clearTimeout(timer);
    }
  }
  async function requestJson(url, timeout = HTTP_TIMEOUT) {
    const body = await requestText(url, timeout);
    return JSON.parse(body);
  }

  function isIpv4(value) {
    if (!/^(?:\d{1,3}\.){3}\d{1,3}$/.test(value || '')) return false;
    return value.split('.').every(part => Number(part) >= 0 && Number(part) <= 255);
  }
  function isIpv6(value) { return /^[0-9a-f:.%]+$/i.test(value || '') && value.includes(':'); }

  async function detectPublicIps() {
    const out = { ipv4: null, ipv6: null, errors: [] };
    const v4urls = ['https://api64.ipify.org/', 'https://api.ipify.org/', 'https://ipv4.icanhazip.com/'];
    for (const url of v4urls) {
      try {
        const candidate = (await requestText(url)).trim();
        if (isIpv4(candidate)) { out.ipv4 = candidate; break; }
        throw new Error('响应不是 IPv4');
      } catch (error) { out.errors.push('IPv4 ' + hostOf(url) + ': ' + errorText(error)); }
    }
    const v6urls = ['https://api6.ipify.org/', 'https://api64.ipify.org/', 'https://ipv6.icanhazip.com/'];
    for (const url of v6urls) {
      try {
        const candidate = (await requestText(url)).trim();
        if (isIpv6(candidate)) { out.ipv6 = candidate; break; }
        throw new Error('响应不是 IPv6');
      } catch (error) { out.errors.push('IPv6 ' + hostOf(url) + ': ' + errorText(error)); }
    }
    return out;
  }

  async function queryIpapi(ip, apiKey) {
    const out = {};
    try {
      const key = apiKey ? '&key=' + encodeURIComponent(apiKey) : '';
      const data = await requestJson('https://api.ipapi.is/?q=' + encodeURIComponent(ip) + key);
      out.ok = true;
      out.hostname = data.hostname || null;
      out.isBogon = typeof data.is_bogon === 'boolean' ? data.is_bogon : null;
      out.company = typeof data.company === 'object' && data.company ? (data.company.name || data.company.org || '') : (data.company || '');
      out.asn = typeof data.asn === 'object' && data.asn ? joinParts([data.asn.asn ? 'AS' + data.asn.asn : '', data.asn.org || data.asn.descr || '']) : (data.asn || '');
      out.city = data.city || data.location?.city || '';
      out.region = data.region || data.location?.region || '';
      out.country = data.country || data.location?.country || '';
      out.full = ['is_datacenter', 'is_vpn', 'is_proxy', 'is_tor', 'is_abuser'].some(name => Object.prototype.hasOwnProperty.call(data, name));
      out.isDatacenter = typeof data.is_datacenter === 'boolean' ? data.is_datacenter : null;
      out.isVpn = typeof data.is_vpn === 'boolean' ? data.is_vpn : null;
      out.isProxy = typeof data.is_proxy === 'boolean' ? data.is_proxy : null;
      out.isTor = typeof data.is_tor === 'boolean' ? data.is_tor : null;
      out.isAbuser = typeof data.is_abuser === 'boolean' ? data.is_abuser : null;
      out.abuserScore = data.abuser_score ?? null;
    } catch (error) { out.ok = false; out.error = errorText(error); }
    return out;
  }

  async function queryIpwhois(ip) {
    const out = {};
    try {
      const data = await requestJson('https://ipwho.is/' + encodeURIComponent(ip));
      if (!data.success) throw new Error(data.message || '查询失败');
      const connection = data.connection || {};
      out.ok = true;
      out.ipType = data.type || '';
      out.city = data.city || '';
      out.region = data.region || '';
      out.country = data.country || '';
      out.asn = connection.asn ?? null;
      out.org = connection.org || '';
      out.isp = connection.isp || '';
      out.domain = connection.domain || '';
      out.networkType = connection.type || 'unknown';
      out.rir = connection.rir || '';
    } catch (error) { out.ok = false; out.error = errorText(error); }
    return out;
  }

  async function lookupPublicIps(publicIps, apiKey) {
    const out = {};
    const ips = [publicIps.ipv4, publicIps.ipv6].filter(ip => ip && (isIpv4(ip) || isIpv6(ip)));
    if (!ips.length) return { error: '未获得可查询的公网 IP' };
    await Promise.all(ips.map(async ip => {
      const [ipapi, ipwhois] = await Promise.all([queryIpapi(ip, apiKey), queryIpwhois(ip)]);
      out[ip] = { ip, ipapi, ipwhois };
    }));
    return out;
  }

  async function queryEdnsResolver(sample) {
    const started = performance.now();
    try {
      const nonce = globalThis.crypto?.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(16).slice(2);
      const body = await requestText('https://edns.ip-api.com/json?_=' + nonce);
      let ip = null;
      let geo = '';
      try {
        const data = JSON.parse(body);
        if (data.dns) { ip = data.dns.ip || null; geo = data.dns.geo || ''; }
      } catch (_) { /* Plain-text fallback below. */ }
      if (!ip) {
        const match = body.match(/((?:\d{1,3}\.){3}\d{1,3})\s*\(([^)]+)\)/);
        if (match) { ip = match[1]; geo = match[2]; }
      }
      if (!ip) throw new Error('未识别 DNS 出口响应');
      return { sample, ok: true, ip, geo, elapsedMs: Math.round(performance.now() - started) };
    } catch (error) {
      return { sample, ok: false, error: errorText(error), elapsedMs: Math.round(performance.now() - started) };
    }
  }

  function matchesExpected(expected, geo) {
    if (expected === 'alidns') return /alibaba|aliyun|阿里/i.test(geo);
    if (expected === 'dnspod') return /dnspod|tencent|腾讯/i.test(geo);
    if (expected === 'cloudflare') return /cloudflare/i.test(geo);
    if (expected === 'google') return /google/i.test(geo);
    if (expected === 'adguard') return /adguard/i.test(geo);
    return false;
  }

  function assessDns(expected, resolvers) {
    if (expected === 'auto') {
      return { expected, status: 'info', message: '未指定预期 DNS。请核对实际出口是否属于你的网络、VPN 或加密 DNS；运营商或路由器 DNS 本身不等于泄露。' };
    }
    if (!resolvers.length) return { expected, status: 'unknown', message: '没有取得 DNS 出口，无法判断是否泄露' };
    let matches = 0, mismatches = 0, unknown = 0;
    resolvers.forEach(resolver => {
      const geo = String(resolver.geo || '').toLowerCase();
      if (matchesExpected(expected, geo)) matches++;
      else if (!geo || geo.includes('internet network information center') || geo.includes('cnnic')) unknown++;
      else mismatches++;
    });
    if (matches === resolvers.length) return { expected, status: 'good', message: '本次 DNS 出口归属均与预期服务商一致；这不等于证明所有应用永不分流' };
    if (matches > 0) return { expected, status: 'warn', message: 'DNS 出口归属不完全一致，可能存在回退、负载均衡或部分解析走其他通道' };
    if (unknown > 0 && mismatches === 0) return { expected, status: 'unknown', message: 'DNS 出口归属信息过于笼统，无法确认服务商，不作泄露断言' };
    return { expected, status: 'warn', message: 'DNS 出口归属与预期不一致，可能未生效、回退或走了其他解析通道；需结合配置复核' };
  }

  async function detectDnsResolvers(expected) {
    const samples = await Promise.all([1, 2, 3].map(queryEdnsResolver));
    const seen = new Map();
    samples.filter(sample => sample.ok).forEach(sample => seen.set(sample.ip, sample.geo || ''));
    const resolvers = Array.from(seen, ([ip, geo]) => ({ ip, geo }));
    return {
      samples,
      resolvers,
      assessment: assessDns(expected, resolvers),
      method: '随机子域 HTTPS 重定向由系统实际解析，EDNS 服务返回其所见递归 DNS 出口；3 次样本用于观察出口漂移'
    };
  }

  function suspiciousAnswer(ip) {
    const value = String(ip || '').toLowerCase();
    if (['0.0.0.0', '255.255.255.255', '::', '::1'].includes(value)) return true;
    if (/^(127\.|10\.|192\.168\.|169\.254\.|fc|fd|fe80:)/.test(value)) return true;
    if (value.startsWith('172.')) {
      const second = Number(value.split('.')[1]);
      return second >= 16 && second <= 31;
    }
    return false;
  }

  async function queryDohProvider(name, url) {
    const started = performance.now();
    try {
      const data = await requestJson(url);
      const answers = Array.isArray(data.Answer) ? data.Answer : [];
      const ips = answers.filter(answer => answer.type === 1).map(answer => answer.data);
      return {
        name, ok: true, elapsedMs: Math.round(performance.now() - started),
        status: Number.isInteger(data.Status) ? data.Status : -1,
        answerCount: ips.length, ips,
        suspicious: data.Status === 3 || ips.some(suspiciousAnswer)
      };
    } catch (error) {
      return { name, ok: false, elapsedMs: Math.round(performance.now() - started), error: errorText(error) };
    }
  }

  async function runDohChecks() {
    const providers = [
      ['阿里 DNS', 'https://dns.alidns.com/resolve?name=example.com&type=1'],
      ['腾讯 DNSPod', 'https://doh.pub/resolve?name=example.com&type=1'],
      ['360 DNS', 'https://doh.360.cn/resolve?name=example.com&type=1'],
      ['Cloudflare', 'https://cloudflare-dns.com/dns-query?name=example.com&type=1'],
      ['Google', 'https://dns.google/resolve?name=example.com&type=1']
    ];
    const results = await Promise.all(providers.map(([name, url]) => queryDohProvider(name, url)));
    let first = null;
    let common = null;
    let allEqual = true;
    let suspicious = false;
    let successful = 0;
    results.forEach(item => {
      if (!item.ok || item.status !== 0) return;
      successful++;
      const ips = new Set(item.ips);
      if (!first) first = new Set(ips);
      else if (first.size !== ips.size || !Array.from(first).every(ip => ips.has(ip))) allEqual = false;
      if (!common) common = new Set(ips);
      else common = new Set(Array.from(common).filter(ip => ips.has(ip)));
      if (item.suspicious) suspicious = true;
    });
    let comparison;
    if (successful < 2) comparison = { status: 'unknown', message: '成功返回且浏览器可读取的 DoH 节点不足 2 个，无法有效交叉比对' };
    else if (suspicious) comparison = { status: 'warn', message: '存在 NXDOMAIN 或私网/保留地址等异常响应，建议换节点并复核过滤或劫持可能' };
    else if (!allEqual) comparison = { status: 'info', message: '答案不完全一致；CDN、线路调度和 EDNS Client Subnet 都可能造成差异，不直接判为劫持' };
    else comparison = { status: 'good', message: '成功节点返回一致，本次比对未发现异常；这只是单次测试' };
    comparison.successfulProviders = successful;
    comparison.allEqual = allEqual;
    comparison.commonIps = common ? Array.from(common) : [];
    return { results, comparison };
  }

  async function measureHttpsQuality() {
    const attempts = [];
    const successful = [];
    for (let i = 0; i < 5; i++) {
      const started = performance.now();
      try {
        const data = await requestJson('https://dns.alidns.com/resolve?name=example.com&type=1&_=' + performance.now());
        if (data.Status !== 0) throw new Error('DNS Status=' + data.Status);
        const elapsed = Math.round(performance.now() - started);
        successful.push(elapsed);
        attempts.push({ ok: true, elapsedMs: elapsed });
      } catch (error) {
        attempts.push({ ok: false, error: errorText(error) });
      }
      if (i < 4) await new Promise(resolve => setTimeout(resolve, 150));
    }
    const out = {
      attempts, target: '阿里 DoH / example.com A', successCount: successful.length,
      totalCount: 5, lossPercent: (5 - successful.length) * 20
    };
    if (!successful.length) {
      out.status = 'unknown';
      out.message = '5 次 HTTPS 请求均未成功，无法计算延迟与抖动';
      return out;
    }
    let jitter = 0;
    for (let i = 1; i < successful.length; i++) jitter += Math.abs(successful[i] - successful[i - 1]);
    jitter = successful.length > 1 ? jitter / (successful.length - 1) : 0;
    const sorted = [...successful].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    const median = sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
    out.minMs = sorted[0];
    out.maxMs = sorted[sorted.length - 1];
    out.medianMs = round1(median);
    out.averageMs = round1(successful.reduce((sum, value) => sum + value, 0) / successful.length);
    out.jitterMs = round1(jitter);
    out.status = 'measured';
    out.message = '这里测量的是 HTTPS + DoH 应用层往返，不是 ICMP Ping，也不代表所有网站速度';
    return out;
  }

  function systemInfo() {
    const connection = navigator.connection || navigator.webkitConnection || {};
    return {
      platform: 'Apple Web / PWA',
      online: navigator.onLine,
      effectiveType: connection.effectiveType || null,
      downlinkMbps: typeof connection.downlink === 'number' ? connection.downlink : null,
      rttMs: typeof connection.rtt === 'number' ? connection.rtt : null,
      dnsServers: [],
      vpnActive: null,
      privateDnsActive: null,
      limitations: ['网页不可读取系统 DNS', '网页不可读取 Private DNS', '网页不可检测 VPN Transport', '网页不可主动发送 UDP']
    };
  }

  async function runScan() {
    if (scanning) return;
    scanning = true;
    setScanning(true);
    const expected = $('expected').value;
    const apiKey = $('apiKey').value.trim();
    const report = {
      schemaVersion: 1, appVersion: '1.0.0-apple', generatedAtMs: Date.now(),
      expectedDns: expected, system: systemInfo()
    };
    try {
      progress('检测公网 IPv4 / IPv6 出口…');
      report.publicIps = await detectPublicIps();
      progress('查询 IP 归属、网络类型与风险字段…');
      report.ipQuality = await lookupPublicIps(report.publicIps, apiKey);
      progress('通过随机子域进行 3 次 DNS 出口检测…');
      report.dnsLeak = await detectDnsResolvers(expected);
      progress('测速并比对 5 个公共 DoH 节点…');
      report.doh = await runDohChecks();
      progress('进行 5 次 HTTPS 请求，计算延迟与抖动…');
      report.httpsQuality = await measureHttpsQuality();
      report.ok = true;
    } catch (error) {
      report.ok = false;
      report.fatalError = errorText(error);
    }
    lastReport = report;
    render(report);
    setScanning(false);
    scanning = false;
  }

  function render(report) {
    $('empty').classList.add('hidden');
    $('results').classList.remove('hidden');
    const pub = report.publicIps || {};
    const dns = report.dnsLeak || {};
    const quality = report.httpsQuality || {};
    $('mIp').textContent = text(pub.ipv4, '未取得');
    $('mNetwork').textContent = report.system?.online === false ? '浏览器报告离线' : 'Apple Web / PWA';
    const risks = [];
    Object.values(report.ipQuality || {}).forEach(item => {
      if (item && item.ip && item.ipapi?.abuserScore !== null && item.ipapi?.abuserScore !== undefined) risks.push(item.ipapi.abuserScore);
    });
    $('mRisk').textContent = risks.length ? risks.join(' / ') : '未返回';
    const resolvers = arr(dns.resolvers);
    $('mDns').textContent = resolvers.length ? resolvers.length + ' 个出口' : '未取得';
    $('mDnsSub').textContent = dns.assessment?.message || '等待检测';
    $('mLatency').textContent = quality.medianMs !== undefined ? quality.medianMs + ' ms' : '—';
    $('mJitter').textContent = quality.jitterMs !== undefined ? '抖动 ' + quality.jitterMs + ' ms' : '未取得';
    renderPublic(pub, report.fatalError);
    renderIpQuality(report.ipQuality || {});
    renderDns(dns, report.system || {});
    renderDoh(report.doh || {});
    renderQuality(quality);
    $('rawReport').textContent = JSON.stringify(report, null, 2);
  }

  function renderPublic(pub, fatalError) {
    let html = '';
    if (fatalError) html += '<div class="notice warn">⚠️ ' + esc(fatalError) + '</div>';
    html += '<div class="ip-item"><div class="ip-name">🌐 IPv4　' + esc(pub.ipv4 || '未取得') + '</div><div class="kv"><div class="k">IPv6</div><div class="v">' + esc(pub.ipv6 || '未取得；可能是网络未启用 IPv6 或查询服务不可达') + '</div></div></div>';
    if (arr(pub.errors).length) html += '<details><summary>🧩 查看 IP 查询失败原因</summary><pre>' + esc(arr(pub.errors).join('\n')) + '</pre></details>';
    $('publicIps').innerHTML = html;
  }

  function renderIpQuality(groups) {
    const items = Object.values(groups).filter(item => item && item.ip);
    if (!items.length) {
      $('ipQuality').innerHTML = '<div class="notice unknown">❔ 没有取得可分析的公网 IP 数据。' + esc(groups.error || '') + '</div>';
      return;
    }
    $('ipQuality').innerHTML = items.map(item => {
      const ia = item.ipapi || {};
      const iw = item.ipwhois || {};
      const type = ia.isDatacenter === true ? '机房 / 托管' : networkType(iw.networkType);
      const location = joinParts([iw.city || ia.city, iw.region || ia.region, iw.country || ia.country]);
      const score = ia.abuserScore !== null && ia.abuserScore !== undefined ? ia.abuserScore : '未返回（无 Key 或接口未提供）';
      return '<div class="ip-item"><div class="ip-name">🌍 ' + esc(item.ip) + '</div>' +
        '<div class="pills"><span class="tag blue">' + esc(type) + '</span><span class="tag">VPN：' + esc(flag(ia.isVpn)) + '</span><span class="tag">Proxy：' + esc(flag(ia.isProxy)) + '</span><span class="tag">Tor：' + esc(flag(ia.isTor)) + '</span><span class="tag">Abuser：' + esc(flag(ia.isAbuser)) + '</span><span class="tag">Bogon：' + esc(flag(ia.isBogon, '未知')) + '</span></div>' +
        '<div class="kv"><div class="k">粗略位置</div><div class="v">' + esc(location) + '</div><div class="k">ASN</div><div class="v">' + esc(ia.asn || iw.asn) + '</div><div class="k">运营商 / 组织</div><div class="v">' + esc(iw.isp || ia.company) + '</div><div class="k">网络类型依据</div><div class="v">ipwho.is：' + esc(iw.networkType) + '；ipapi.is 机房标记：' + esc(flag(ia.isDatacenter)) + '</div><div class="k">风险原始值</div><div class="v">ipapi.is abuser_score：' + esc(score) + '</div></div>' +
        '<div class="pills"><span>ipwho.is ' + sourceState(iw) + '</span><span>ipapi.is ' + sourceState(ia) + '</span><span class="pill">' + (ia.full ? '完整风险字段' : '匿名字段') + '</span></div>' +
        '<details><summary>🔬 原始字段与接口错误</summary><pre>' + esc(JSON.stringify(item, null, 2)) + '</pre></details></div>';
    }).join('');
  }

  function renderDns(dns, system) {
    const assessment = dns.assessment || {};
    const resolvers = arr(dns.resolvers);
    let html = '<div class="notice ' + noticeClass(assessment.status) + '">' + statusEmoji(assessment.status) + ' ' + esc(assessment.message || '未生成 DNS 判断') + '</div>';
    html += resolvers.length ? resolvers.map(item => '<div class="resolver"><div><div class="ip">🧭 ' + esc(item.ip) + '</div><div class="geo">' + esc(item.geo) + '</div></div><span class="pill blue">EDNS</span></div>').join('') : '<div class="notice unknown">❔ 未取得 EDNS 解析出口</div>';
    html += '<details><summary>🎲 查看 3 次随机子域样本</summary><pre>' + esc(JSON.stringify(arr(dns.samples), null, 2)) + '</pre><p class="footnote">' + esc(dns.method) + '</p></details>';
    $('dnsLeak').innerHTML = html;
    $('systemNetwork').innerHTML = '<div class="kv"><div class="k">浏览器在线状态</div><div class="v">' + esc(system.online === true ? '在线': system.online === false ? '离线' : '未知') + '</div><div class="k">网络信息 API</div><div class="v">' + esc(system.effectiveType ? joinParts([system.effectiveType, system.downlinkMbps + ' Mbps', system.rttMs + ' ms']) : '当前浏览器未提供') + '</div><div class="k">系统 DNS</div><div class="v">网页不可读取</div><div class="k">VPN Transport</div><div class="v">网页不可检测</div><div class="k">Private DNS</div><div class="v">网页不可读取</div></div>';
  }

  function renderDoh(doh) {
    const comparison = doh.comparison || {};
    $('dohComparison').innerHTML = '<div class="notice ' + noticeClass(comparison.status) + '">' + statusEmoji(comparison.status) + ' ' + esc(comparison.message) + '</div>';
    const results = arr(doh.results);
    $('dohResults').innerHTML = results.length ? results.map(item => '<div class="node"><div><div class="node-name">' + esc(item.ok ? '🟢' : '🔴') + ' ' + esc(item.name) + '</div><div class="meta">' + esc(item.ok ? 'Status ' + item.status + ' · ' + item.answerCount + ' 条 A 记录 · ' + arr(item.ips).join(', ') : item.error) + '</div></div><div class="node-time">' + esc(item.elapsedMs) + ' <small>ms</small></div></div>').join('') : '<div class="notice unknown">❔ 没有 DoH 检测结果</div>';
  }

  function renderQuality(quality) {
    $('httpsQuality').innerHTML = '<div class="stats"><div class="stat"><div class="num">' + esc(quality.medianMs) + '<small> ms</small></div><div class="cap">中位延迟</div></div><div class="stat"><div class="num">' + esc(quality.jitterMs) + '<small> ms</small></div><div class="cap">相邻请求抖动</div></div><div class="stat"><div class="num">' + esc(quality.successCount) + ' / ' + esc(quality.totalCount) + '</div><div class="cap">成功请求</div></div><div class="stat"><div class="num">' + esc(quality.lossPercent) + '<small> %</small></div><div class="cap">请求失败率</div></div></div><p class="footnote">' + esc(quality.message) + ' 目标：' + esc(quality.target) + '</p><details><summary>📈 查看 5 次测量样本</summary><pre>' + esc(JSON.stringify(arr(quality.attempts), null, 2)) + '</pre></details>';
  }

  function reportText() {
    if (!lastReport) return '';
    const report = lastReport;
    const pub = report.publicIps || {};
    const dns = report.dnsLeak || {};
    const quality = report.httpsQuality || {};
    const lines = ['🛰️ 海哥网络检测报告（Apple Web / PWA）', new Date(report.generatedAtMs).toLocaleString(), '', '公网 IPv4：' + text(pub.ipv4, '未取得'), '公网 IPv6：' + text(pub.ipv6, '未取得')];
    Object.values(report.ipQuality || {}).forEach(item => {
      if (!item || !item.ip) return;
      const ia = item.ipapi || {}, iw = item.ipwhois || {};
      lines.push('', 'IP：' + item.ip, '网络类型：' + networkType(iw.networkType), 'ASN：' + text(ia.asn || iw.asn), '组织：' + text(iw.isp || ia.company), 'VPN：' + flag(ia.isVpn) + '；Proxy：' + flag(ia.isProxy) + '；Tor：' + flag(ia.isTor), 'abuser_score：' + text(ia.abuserScore, '未返回'));
    });
    lines.push('', 'DNS 出口：');
    arr(dns.resolvers).forEach(item => lines.push('- ' + item.ip + ' | ' + text(item.geo)));
    if (dns.assessment) lines.push('DNS 判断：' + dns.assessment.message);
    lines.push('', 'DoH 节点：');
    arr(report.doh?.results).forEach(item => lines.push('- ' + item.name + '：' + (item.ok ? item.elapsedMs + ' ms，Status ' + item.status : '失败 ' + item.error)));
    lines.push('', 'HTTPS 中位延迟：' + text(quality.medianMs, '未取得') + ' ms', '抖动：' + text(quality.jitterMs, '未取得') + ' ms', '成功率：' + text(quality.successCount, '0') + ' / ' + text(quality.totalCount, '5'), '', '说明：IP 纯净度没有统一绝对标准；DNS/解析差异不自动等于泄露或劫持。Apple 网页不可读取系统 DNS、Private DNS 或 VPN Transport。');
    return lines.join('\n');
  }

  async function copyReport() {
    if (!lastReport) return toast('请先完成检测');
    const value = reportText();
    try {
      if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(value);
      else {
        const area = document.createElement('textarea');
        area.value = value;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        const ok = document.execCommand('copy');
        area.remove();
        if (!ok) throw new Error('copy failed');
      }
      toast('报告已复制 📋');
    } catch (_) { toast('复制失败，请展开 JSON 手动选择'); }
  }

  async function shareReport() {
    if (!lastReport) return toast('请先完成检测');
    const value = reportText();
    if (navigator.share) {
      try { await navigator.share({ title: '海哥网络检测报告', text: value }); }
      catch (error) { if (error.name !== 'AbortError') toast('系统分享未完成'); }
    } else {
      await copyReport();
      toast('当前浏览器不支持系统分享，已尝试复制');
    }
  }

  function downloadReport() {
    if (!lastReport) return toast('请先完成检测');
    const blob = new Blob([JSON.stringify(lastReport, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'haige-network-report-' + new Date().toISOString().replace(/[:.]/g, '-') + '.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    toast('已请求下载 JSON 💾');
  }

  async function queryDomain() {
    const domain = $('domain').value.trim().toLowerCase();
    const type = Number($('queryType').value) === 28 ? 28 : 1;
    if (!/^[a-z0-9](?:[a-z0-9._-]{0,251}[a-z0-9])?$/.test(domain)) return toast('请输入有效英文域名；中文域名请先转 Punycode');
    $('queryButton').disabled = true;
    $('queryResult').innerHTML = '<div class="query-result">🔎 正在查询…</div>';
    try {
      const started = performance.now();
      const data = await requestJson('https://dns.alidns.com/resolve?name=' + encodeURIComponent(domain) + '&type=' + type);
      const answers = Array.isArray(data.Answer) ? data.Answer : [];
      const values = answers.filter(answer => answer.type === type).map(answer => answer.data);
      $('queryResult').innerHTML = '<div class="query-result"><strong>✅ 查询完成</strong><div class="kv"><div class="k">域名</div><div class="v">' + esc(domain) + '</div><div class="k">状态</div><div class="v">Status ' + esc(data.Status) + ' · ' + Math.round(performance.now() - started) + ' ms</div><div class="k">答案</div><div class="v">' + esc(values.join('、') || '没有匹配记录') + '</div></div></div>';
    } catch (error) {
      $('queryResult').innerHTML = '<div class="query-result"><strong>⚠️ 查询失败</strong><p>' + esc(errorText(error)) + '</p></div>';
    } finally {
      $('queryButton').disabled = false;
    }
  }

  $('scanButton').addEventListener('click', runScan);
  $('copyButton').addEventListener('click', copyReport);
  $('shareButton').addEventListener('click', shareReport);
  $('downloadButton').addEventListener('click', downloadReport);
  $('queryButton').addEventListener('click', queryDomain);
  $('domain').addEventListener('keydown', event => { if (event.key === 'Enter') queryDomain(); });

  const installed = navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
  if (installed) $('pwaState').textContent = '✅ 正在从主屏幕独立运行。检测仍需联网，不会使用缓存冒充新结果。';
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
  }
})();
