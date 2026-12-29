(function () {
  'use strict';

  const DOWNLOAD_BYTES = 20000000;
  const UPLOAD_BYTES = 1000000;
  const SPEED_BASE = 'https://speed.cloudflare.com';
  const $ = id => document.getElementById(id);
  let running = false;
  let lastPaint = 0;

  function finite(value) { return typeof value === 'number' && Number.isFinite(value); }
  function formatSpeed(value) {
    if (!finite(value) || value < 0) return '—';
    if (value === 0) return '0';
    if (value < 10) return value.toFixed(2);
    if (value < 100) return value.toFixed(1);
    return Math.round(value).toString();
  }
  function speedToast(message) {
    const node = $('toast');
    if (!node) return;
    node.textContent = message;
    node.classList.add('show');
    setTimeout(() => node.classList.remove('show'), 2400);
  }
  function updateGauge(value) {
    const speed = finite(value) && value > 0 ? value : 0;
    const fraction = Math.min(Math.sqrt(speed / 1000), 1);
    $('speedNeedle').style.transform = 'rotate(' + (-90 + fraction * 180) + 'deg)';
    $('speedArc').setAttribute('stroke-dasharray', (fraction * 100).toFixed(2) + ' 100');
    $('speedValue').textContent = formatSpeed(speed);
    $('speedMax').textContent = '1000';
  }
  function setRunning(active) {
    running = active;
    $('speedButton').disabled = active;
    $('speedButton').textContent = active ? '⏳ 正在测速…' : '🚀 开始测速';
    $('scanButton').disabled = active;
    $('deepScanButton').disabled = active;
  }
  function reset() {
    lastPaint = 0;
    updateGauge(0);
    $('downloadSpeed').textContent = '—';
    $('uploadSpeed').textContent = '—';
    $('speedLatency').textContent = '—';
    $('speedRaw').textContent = '尚未测速';
    $('speedState').textContent = '按需测速';
    $('speedPhase').textContent = '点一下，测当前网络';
  }
  function paintDownload(bytes, started) {
    const now = performance.now();
    if (now - lastPaint < 100) return;
    lastPaint = now;
    const elapsed = Math.max((now - started) / 1000, .001);
    const mbps = bytes * 8 / elapsed / 1000000;
    if (finite(mbps)) {
      updateGauge(mbps);
      $('downloadSpeed').textContent = formatSpeed(mbps);
      $('speedPhase').textContent = '正在接收测速数据…';
    }
  }
  async function measureLatency() {
    const values = [];
    const errors = [];
    for (let i = 0; i < 3; i++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 10000);
      const started = performance.now();
      try {
        const response = await fetch(SPEED_BASE + '/__down?bytes=0&_=' + started, { cache: 'no-store', signal: controller.signal });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        await response.arrayBuffer();
        values.push(Math.round(performance.now() - started));
      } catch (error) { errors.push(error.name === 'AbortError' ? '请求超时' : '请求失败'); }
      finally { clearTimeout(timer); }
    }
    values.sort((a, b) => a - b);
    return { medianMs: values.length ? values[Math.floor(values.length / 2)] : null, samplesMs: values, errors };
  }
  async function measureDownload() {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    const started = performance.now();
    let bytes = 0;
    try {
      const response = await fetch(SPEED_BASE + '/__down?bytes=' + DOWNLOAD_BYTES + '&_=' + started, { cache: 'no-store', signal: controller.signal });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const total = Number(response.headers.get('Content-Length')) || DOWNLOAD_BYTES;
      if (response.body && response.body.getReader) {
        const reader = response.body.getReader();
        while (true) {
          const chunk = await reader.read();
          if (chunk.done) break;
          bytes += chunk.value.byteLength;
          paintDownload(bytes, started);
        }
      } else {
        const buffer = await response.arrayBuffer();
        bytes = buffer.byteLength;
      }
      const seconds = (performance.now() - started) / 1000;
      if (!bytes || !finite(seconds) || seconds <= 0) throw new Error('未收到有效测速数据');
      return { ok: true, bytes, totalBytes: total, seconds, mbps: bytes * 8 / seconds / 1000000 };
    } catch (error) {
      return { ok: false, bytes, seconds: (performance.now() - started) / 1000, error: error.name === 'AbortError' ? '下载测速超时' : '下载测速失败：' + (error.message || '网络或 CORS 错误') };
    } finally { clearTimeout(timer); }
  }
  async function measureUpload() {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    const started = performance.now();
    try {
      const response = await fetch(SPEED_BASE + '/__up', { method: 'POST', body: new Uint8Array(UPLOAD_BYTES), cache: 'no-store', signal: controller.signal });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      await response.text();
      const seconds = (performance.now() - started) / 1000;
      if (!finite(seconds) || seconds <= 0) throw new Error('计时无效');
      return { ok: true, bytes: UPLOAD_BYTES, seconds, mbps: UPLOAD_BYTES * 8 / seconds / 1000000 };
    } catch (error) {
      return { ok: false, seconds: (performance.now() - started) / 1000, error: error.name === 'AbortError' ? '上传测速超时' : '上传测速失败：' + (error.message || '网络或 CORS 错误') };
    } finally { clearTimeout(timer); }
  }
  async function run() {
    if (running) return;
    if ($('scanButton').disabled || $('deepScanButton').disabled) return speedToast('请先等待 DNS 检测完成');
    setRunning(true);
    $('speedState').textContent = '正在测速';
    $('downloadSpeed').textContent = '—';
    $('uploadSpeed').textContent = '—';
    $('speedLatency').textContent = '—';
    updateGauge(0);
    const report = { generatedAtMs: Date.now(), endpoint: 'Cloudflare Speed / HTTPS', requestedDownloadBytes: DOWNLOAD_BYTES, requestedUploadBytes: UPLOAD_BYTES };
    try {
      $('speedPhase').textContent = '① 测量 HTTPS 往返（3 次）…';
      report.latency = await measureLatency();
      $('speedLatency').textContent = report.latency.medianMs === null ? '失败' : report.latency.medianMs;
      $('speedPhase').textContent = '② 下载 20 MB 测速数据…';
      report.download = await measureDownload();
      if (report.download.ok) {
        updateGauge(report.download.mbps);
        $('downloadSpeed').textContent = formatSpeed(report.download.mbps);
      } else {
        updateGauge(0);
        $('downloadSpeed').textContent = '失败';
      }
      $('speedPhase').textContent = '③ 上传 1 MB 测速数据…';
      report.upload = await measureUpload();
      $('uploadSpeed').textContent = report.upload.ok ? formatSpeed(report.upload.mbps) : '失败';
      report.ok = report.download.ok && report.upload.ok;
      report.limitations = ['HTTP 应用层吞吐量，不等于宽带签约速率或 ICMP Ping', '浏览器上传不开放原生进度事件', '测速端点不是 DNS 出口证明'];
      $('speedRaw').textContent = JSON.stringify(report, null, 2);
      $('speedState').textContent = report.ok ? '✅ 测速完成' : '⚠️ 测速失败 / 部分完成';
      $('speedPhase').textContent = report.ok ? '本次测速完成，可再测一次对照' : '请更换网络后重试；失败项不填假数据';
      if (report.ok) speedToast('测速完成 🚀');
      else speedToast('部分测速未成功，已如实标注');
    } finally { setRunning(false); }
  }
  window.HaigeSpeedUI = { isRunning: () => running };
  reset();
  $('speedButton').addEventListener('click', run);
})();
