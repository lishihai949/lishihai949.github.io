(function () {
  'use strict';

  const input = document.getElementById('localProfileInput');
  const result = document.getElementById('localProfileResult');
  if (!input || !result) return;

  const MAX_BYTES = 2 * 1024 * 1024;
  let currentReport = null;
  let operation = 0;

  function esc(value) {
    return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function elements(node) { return Array.from(node ? node.children || [] : []); }
  function toast(message) {
    const node = document.getElementById('toast');
    if (!node) return;
    node.textContent = message;
    node.classList.add('show');
    setTimeout(() => node.classList.remove('show'), 2400);
  }
  function formatBytes(bytes) {
    if (bytes < 1024) return bytes + ' B';
    return (bytes / 1024).toFixed(bytes < 10240 ? 1 : 0) + ' KB';
  }

  function parseNode(node) {
    if (!node) return null;
    switch (node.localName) {
      case 'dict': {
        const out = {};
        const items = elements(node);
        for (let i = 0; i < items.length; i += 2) {
          if (items[i].localName !== 'key' || !items[i + 1]) throw new Error('plist 字典的 key/value 结构不完整');
          out[items[i].textContent] = parseNode(items[i + 1]);
        }
        return out;
      }
      case 'array': return elements(node).map(parseNode);
      case 'string':
      case 'key':
      case 'data':
      case 'date': return node.textContent || '';
      case 'integer': return Number.parseInt(node.textContent, 10);
      case 'real': return Number.parseFloat(node.textContent);
      case 'true': return true;
      case 'false': return false;
      default: throw new Error('暂不支持的 plist 节点：' + node.localName);
    }
  }

  function parsePlist(text) {
    if (/<!ENTITY/i.test(text)) throw new Error('文件包含 XML 实体声明，已停止解析');
    const cleaned = text.replace(/<!DOCTYPE[^>]*>/i, '');
    const doc = new DOMParser().parseFromString(cleaned, 'application/xml');
    if (doc.querySelector('parsererror')) throw new Error('不是可读取的 XML plist，或文件已经损坏');
    const root = doc.documentElement;
    if (!root || root.localName !== 'plist') throw new Error('根节点不是 Apple plist');
    const dict = elements(root).find(node => node.localName === 'dict');
    if (!dict) throw new Error('plist 中缺少根字典');
    const value = parseNode(dict);
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('plist 根内容不是字典');
    return value;
  }

  function ipKind(value) {
    const ip = String(value || '').trim();
    if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(ip) && ip.split('.').every(part => Number(part) >= 0 && Number(part) <= 255)) return 4;
    if (!ip.includes(':') || !/^[0-9a-f:]+$/i.test(ip)) return 0;
    try {
      const parsed = new URL('http://[' + ip + ']/');
      return parsed.hostname.includes(':') ? 6 : 0;
    } catch (_) { return 0; }
  }

  function analyze(file, plist) {
    const payloads = Array.isArray(plist.PayloadContent) ? plist.PayloadContent : [];
    const dnsPayloads = payloads.filter(item => item && item.PayloadType === 'com.apple.dnsSettings.managed');
    const otherPayloads = payloads.filter(item => !item || item.PayloadType !== 'com.apple.dnsSettings.managed');
    const findings = [];
    const add = (level, text) => findings.push({ level, text });

    if (!dnsPayloads.length) add('bad', '没有找到 com.apple.dnsSettings.managed，不能当作 DNS 描述文件安装。');
    if (dnsPayloads.length > 1) add('warn', '包含多个 DNS payload；本站只逐项展示，不推断系统最终选择。');
    if (otherPayloads.length) add('warn', '还包含 ' + otherPayloads.length + ' 个非 DNS 配置项，可能修改 DNS 以外的设置，请核实来源。');
    if (plist.PayloadType !== 'Configuration') add('warn', '根 PayloadType 不是 Configuration。');
    if (plist.PayloadRemovalDisallowed === true) add('bad', '根配置声明 PayloadRemovalDisallowed=true，可能限制手动移除。');

    const entries = dnsPayloads.map((payload, index) => {
      const settings = payload.DNSSettings && typeof payload.DNSSettings === 'object' ? payload.DNSSettings : {};
      const protocol = String(settings.DNSProtocol || '未填写');
      const serverUrl = String(settings.ServerURL || '未填写');
      const addresses = Array.isArray(settings.ServerAddresses) ? settings.ServerAddresses.map(String) : [];
      const invalid = addresses.filter(ip => !ipKind(ip));
      const v4 = addresses.filter(ip => ipKind(ip) === 4).length;
      const v6 = addresses.filter(ip => ipKind(ip) === 6).length;
      const supplemental = Array.isArray(settings.SupplementalMatchDomains) ? settings.SupplementalMatchDomains.map(String) : [];
      const prefix = dnsPayloads.length > 1 ? '第 ' + (index + 1) + ' 个 DNS payload：' : '';

      if (protocol !== 'HTTPS') add('warn', prefix + '协议为 ' + protocol + '，不是本站所指的 DoH（HTTPS）。');
      if (!settings.ServerURL) add('bad', prefix + '缺少 ServerURL。');
      else {
        try {
          const parsed = new URL(serverUrl);
          if (parsed.protocol !== 'https:') add('bad', prefix + 'ServerURL 不是 HTTPS 地址。');
        } catch (_) { add('bad', prefix + 'ServerURL 不是有效 URL。'); }
      }
      if (!addresses.length) add('warn', prefix + '没有列出固定 ServerAddresses；不据此判断系统是否可用。');
      if (invalid.length) add('bad', prefix + '存在无法识别的 IP 地址：' + invalid.join('、'));
      if (settings.AllowFailover === true) add('warn', prefix + 'AllowFailover=true，特定失败场景可能回退到系统默认 DNS。');
      else if (settings.AllowFailover === false) add('good', prefix + 'AllowFailover=false，禁止主动失败回退；节点不可达时可能断网。');
      else add('warn', prefix + '未明确填写 AllowFailover，本站不猜测系统默认行为。');
      if (supplemental.length) add('warn', prefix + '设置了 SupplementalMatchDomains，只匹配指定域名，不是全局 DNS。');
      if (payload.PayloadRemovalDisallowed === true) add('bad', prefix + 'DNS payload 声明禁止移除。');

      return {
        name: payload.PayloadDisplayName || 'DNS payload ' + (index + 1),
        protocol, serverUrl, addresses, v4, v6, supplemental,
        failover: settings.AllowFailover === true ? '允许回退' : settings.AllowFailover === false ? '禁止回退' : '未明确',
        stack: v4 && v6 ? 'IPv4＋IPv6' : v4 ? '仅列出 IPv4' : v6 ? '仅列出 IPv6' : '未列出固定 IP'
      };
    });

    const rank = { good: 0, unknown: 1, warn: 2, bad: 3 };
    const status = findings.reduce((current, item) => rank[item.level] > rank[current] ? item.level : current, 'good');
    return {
      fileName: file.name, size: file.size,
      displayName: plist.PayloadDisplayName || '未填写',
      identifier: plist.PayloadIdentifier || '未填写',
      version: plist.PayloadVersion ?? '未填写',
      payloadCount: payloads.length, otherPayloads: otherPayloads.map(item => item && item.PayloadType ? String(item.PayloadType) : '未知类型'),
      entries, findings, status
    };
  }

  function reportText(report) {
    const lines = ['海哥 DNS · 本地描述文件检查', '文件：' + report.fileName, '名称：' + report.displayName, '标识：' + report.identifier];
    report.entries.forEach((entry, index) => {
      lines.push('', 'DNS ' + (index + 1) + '：' + entry.name, '协议：' + entry.protocol, 'ServerURL：' + entry.serverUrl, '地址：' + (entry.addresses.join('、') || '未列出'), '双栈：' + entry.stack, '回退：' + entry.failover);
    });
    lines.push('', '检查提示：');
    report.findings.forEach(item => lines.push('- ' + item.text));
    lines.push('', '边界：只验证文件结构与明确字段，不验证签名、服务商可信度或节点实际可用性。');
    return lines.join('\n');
  }

  function render(report) {
    const title = report.status === 'good' ? '结构检查通过' : report.status === 'warn' ? '可以读取，但有注意项' : '发现明确问题';
    const entries = report.entries.map(entry => '<section class="local-dns-entry"><h4>' + esc(entry.name) + '</h4><div class="kv">' +
      '<div class="k">协议</div><div class="v">' + esc(entry.protocol === 'HTTPS' ? 'HTTPS（DoH）' : entry.protocol) + '</div>' +
      '<div class="k">ServerURL</div><div class="v">' + esc(entry.serverUrl) + '</div>' +
      '<div class="k">地址 / 双栈</div><div class="v">' + esc(entry.addresses.join(' · ') || '未列出') + '<br>' + esc(entry.stack) + '</div>' +
      '<div class="k">失败回退</div><div class="v">' + esc(entry.failover) + '</div>' +
      '<div class="k">限定域名</div><div class="v">' + esc(entry.supplemental.join('、') || '未设置（全局 DNS）') + '</div></div></section>').join('');
    const findings = report.findings.length ? report.findings.map(item => '<div class="notice ' + esc(item.level) + '">' + esc(item.text) + '</div>').join('') : '<div class="notice good">未发现本站检查项中的明确风险。</div>';
    result.innerHTML = '<div class="notice ' + esc(report.status) + '"><strong>' + title + '</strong><br>只检查结构与字段，不代表节点可用、服务商可信或签名已验证。</div>' +
      '<div class="kv"><div class="k">文件</div><div class="v">' + esc(report.fileName) + ' · ' + esc(formatBytes(report.size)) + '</div><div class="k">显示名称</div><div class="v">' + esc(report.displayName) + '</div><div class="k">标识</div><div class="v">' + esc(report.identifier) + '</div><div class="k">Payload</div><div class="v">共 ' + esc(report.payloadCount) + ' 个；DNS ' + esc(report.entries.length) + ' 个</div></div>' +
      entries + '<h4 class="local-findings-title">检查提示</h4>' + findings +
      '<div class="actions local-actions"><button class="secondary" type="button" data-action="copy">📋 复制摘要</button><button class="secondary" type="button" data-action="clear">清除</button></div>';
  }

  async function inspect() {
    const file = input.files && input.files[0];
    if (!file) return;
    const token = ++operation;
    currentReport = null;
    if (!file.name.toLowerCase().endsWith('.mobileconfig')) {
      result.innerHTML = '<div class="notice bad">请选择 .mobileconfig 文件。本站不会上传或安装它。</div>';
      return;
    }
    if (file.size > MAX_BYTES) {
      result.innerHTML = '<div class="notice bad">文件超过 2 MB，已停止读取。常见 DNS 描述文件通常很小，请先确认来源。</div>';
      return;
    }
    result.innerHTML = '<div class="notice unknown">正在当前浏览器内读取，不会上传…</div>';
    try {
      const text = await file.text();
      const plist = parsePlist(text);
      if (token !== operation) return;
      currentReport = analyze(file, plist);
      render(currentReport);
    } catch (error) {
      if (token !== operation) return;
      result.innerHTML = '<div class="notice bad"><strong>读取失败</strong><br>' + esc(error.message || error) + '</div><div class="actions local-actions"><button class="secondary" type="button" data-action="clear">清除</button></div>';
    }
  }

  result.addEventListener('click', async event => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    if (button.dataset.action === 'clear') {
      operation++;
      currentReport = null;
      input.value = '';
      result.innerHTML = '<div class="notice unknown">尚未选择文件。读取后仅显示结构检查结果，不会自动安装。</div>';
      return;
    }
    if (button.dataset.action === 'copy' && currentReport) {
      const value = reportText(currentReport);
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
        toast('检查摘要已复制 📋');
      } catch (_) { toast('复制失败，请手动选择检查结果'); }
    }
  });
  input.addEventListener('change', inspect);
})();
