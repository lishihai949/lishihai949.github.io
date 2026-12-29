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
    $('speedState').textContent = '测速中';
    $('speedStage').textContent = '准备测量延迟';
    $('speedNote').textContent = '正在使用真实网络流量，请暂停其他大型下载。测速期间请不要切换 VPN 或网络。';
  }
  function onProgress(data) {
    const value = data || {};
    if (finite(value.latencyMs) && value.latencyMs >= 0) $('speedLatency').textContent = Math.round(value.latencyMs).toString();
    if (finite(value.mbps)) updateGauge(value.mbps);
    if (value.stage === 'latency') $('speedStage').textContent = '正在测量延迟';
    if (value.stage === 'download') {
      $('speedStage').textContent = '⬇️ 下载测速' + (finite(value.bytes) ? ' · ' + (value.bytes / 1000000).toFixed(1) + ' MB' : '');
      if (finite(value.mbps)) $('downloadSpeed').textContent = formatSpeed(value.mbps);
    }
    if (value.stage === 'upload') {
      $('speedStage').textContent = '⬆️ 上传测速';
      if (finite(value.mbps)) $('uploadSpeed').textContent = formatSpeed(value.mbps);
    }
  }
  function onResult(data) {
    const result = data || {};
    const download = finite(result.downloadMbps) ? result.downloadMbps : NaN;
    const upload = finite(result.uploadMbps) ? result.uploadMbps : NaN;
    const latency = finite(result.latencyMs) ? result.latencyMs : NaN;
    $('downloadSpeed').textContent = finite(download) && download >= 0 ? formatSpeed(download) : '失败';
    $('uploadSpeed').textContent = finite(upload) && upload >= 0 ? formatSpeed(upload) : '失败';
    $('speedLatency').textContent = finite(latency) && latency >= 0 ? Math.round(latency).toString() : '—';
    updateGauge(result.ok && finite(download) ? download : 0);
    if (result.ok) {
      $('speedState').textContent = result.partial ? '⚠️ 部分完成' : '✅ 测速完成';
      $('speedStage').textContent = result.partial ? '部分项目未成功' : '本次下载速度';
    } else {
      $('speedState').textContent = '😞 测速失败';
      $('speedStage').textContent = '未取得有效下载速度';
    }
    const pieces = [];
    if (finite(result.bytesDownloaded)) pieces.push('下载 ' + (result.bytesDownloaded / 1000000).toFixed(1) + ' MB');
    if (finite(result.bytesUploaded)) pieces.push('上传 ' + (result.bytesUploaded / 1000000).toFixed(1) + ' MB');
    if (result.error) pieces.push(String(result.error));
    pieces.push('结果为当前链路的单次估算值，不等于运营商签约带宽。');
    $('speedNote').textContent = pieces.join(' · ');
    setRunning(false);
  }

  async function request(url, options, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, Object.assign({ cache: 'no-store', credentials: 'omit', signal: controller.signal }, options || {}));
    } finally {
      clearTimeout(timer);
    }
  }
  async function measureLatency() {
    const values = [];
    for (let i = 0; i < 3; i++) {
      const started = performance.now();
      try {
        const response = await request(SPEED_BASE + '/__down?bytes=0&_=' + Date.now() + '-' + i, {}, 12000);
        if (!response.ok) throw new Error('HTTP ' + response.status);
        await response.arrayBuffer();
        values.push(performance.now() - started);
        onProgress({ stage: 'latency', latencyMs: values[values.length - 1] });
      } catch (_) { /* A later valid sample can still be used. */ }
    }
    if (!values.length) return null;
    values.sort((a, b) => a - b);
    return values[Math.floor(values.length / 2)];
  }
  async function measureDownload() {
    const started = performance.now();
    const response = await request(SPEED_BASE + '/__down?bytes=' + DOWNLOAD_BYTES + '&_=' + Date.now(), {}, 120000);
    if (!response.ok) throw new Error('下载端点 HTTP ' + response.status);
    let received = 0;
    if (response.body && response.body.getReader) {
      const reader = response.body.getReader();
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        received += chunk.value.byteLength;
        const now = performance.now();
        if (now - lastPaint >= 120) {
          lastPaint = now;
          onProgress({ stage: 'download', bytes: received, mbps: received * 8 / Math.max(now - started, 1) / 1000 });
        }
      }
    } else {
      const buffer = await response.arrayBuffer();
      received = buffer.byteLength;
    }
    const expected = Number(response.headers.get('Content-Length') || 0);
    if (!received || (expected > 0 && received < expected)) throw new Error('下载数据不完整');
    const elapsedMs = Math.max(performance.now() - started, 1);
    const mbps = received * 8 / elapsedMs / 1000;
    onProgress({ stage: 'download', bytes: received, mbps });
    return { mbps, bytes: received, elapsedMs };
  }
  async function measureUpload() {
    onProgress({ stage: 'upload' });
    const payload = new Blob([new Uint8Array(UPLOAD_BYTES)]);
    const started = performance.now();
    const response = await request(SPEED_BASE + '/__up', { method: 'POST', body: payload }, 60000);
    if (!response.ok) throw new Error('上传端点 HTTP ' + response.status);
    await response.text();
    const elapsedMs = Math.max(performance.now() - started, 1);
    const mbps = UPLOAD_BYTES * 8 / elapsedMs / 1000;
    onProgress({ stage: 'upload', bytes: UPLOAD_BYTES, mbps });
    return { mbps, bytes: UPLOAD_BYTES, elapsedMs };
  }
  async function runBrowserSpeedTest() {
    const errors = [];
    let latency = null, download = null, upload = null;
    try { latency = await measureLatency(); } catch (_) { errors.push('延迟未测得'); }
    if (latency === null && !errors.includes('延迟未测得')) errors.push('延迟未测得');
    try { download = await measureDownload(); } catch (error) { errors.push('下载：' + String(error.message || error)); }
    try { upload = await measureUpload(); } catch (error) { errors.push('上传：' + String(error.message || error)); }
    onResult({
      ok: !!download,
      partial: !!download && (!upload || latency === null),
      downloadMbps: download ? download.mbps : null,
      uploadMbps: upload ? upload.mbps : null,
      latencyMs: latency,
      bytesDownloaded: download ? download.bytes : 0,
      bytesUploaded: upload ? upload.bytes : 0,
      error: errors.join('；')
    });
  }
  function start() {
    if (running) return;
    if ($('scanButton').disabled || $('deepScanButton').disabled) return speedToast('请先等待网络检测完成');
    reset();
    setRunning(true);
    if (window.Android && typeof window.Android.startSpeedTest === 'function') {
      try { window.Android.startSpeedTest(); }
      catch (error) { onResult({ ok: false, error: '无法启动原生测速：' + String(error.message || error) }); }
    } else {
      runBrowserSpeedTest().catch(error => onResult({ ok: false, error: String(error.message || error) }));
    }
  }
  function parseCallback(value, callback) {
    try { callback(typeof value === 'string' ? JSON.parse(value) : value); }
    catch (error) { onResult({ ok: false, error: '测速结果解析失败：' + String(error.message || error) }); }
  }

  window.HaigeSpeedUI = { start, onProgress, onResult, isRunning: () => running };
  window.onSpeedProgress = value => parseCallback(value, onProgress);
  window.onSpeedResult = value => parseCallback(value, onResult);
  $('speedButton').addEventListener('click', start);
  updateGauge(0);
})();
