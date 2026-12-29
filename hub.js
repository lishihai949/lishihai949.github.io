(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  function profileCard(profile, archived) {
    const tags = profile.tags.map(tag => '<span class="tag blue">' + esc(tag) + '</span>').join('');
    const addresses = profile.addresses.map(esc).join('<br>');
    return '<article class="profile-card' + (archived ? ' archived' : '') + '">' +
      '<div class="profile-head"><div class="profile-icon">' + esc(profile.icon) + '</div><div class="profile-heading"><h3>' + esc(profile.title) + '</h3><div class="profile-provider">' + esc(profile.provider) + '</div></div></div>' +
      '<div class="pills">' + tags + '</div>' +
      '<p class="profile-description">' + esc(profile.description) + '</p>' +
      '<div class="profile-mode"><strong>回退策略：</strong>' + esc(profile.mode) + '</div>' +
      '<a class="install-button" href="' + esc(profile.file) + '">Safari 下载</a>' +
      '<details class="profile-tech"><summary>技术详情与验证状态</summary><div class="tech-body">' +
      '<div class="tech-label">DoH URL</div><div class="tech-value">' + esc(profile.url) + '</div>' +
      '<div class="tech-label">ServerAddresses</div><div class="tech-value">' + addresses + '</div>' +
      '<p class="profile-test ' + esc(profile.testClass) + '">' + esc(profile.test) + '</p>' +
      '<div class="source-links"><a href="' + esc(profile.official) + '" target="_blank" rel="noopener noreferrer">官方来源 ↗</a></div>' +
      '</div></details></article>';
  }

  function renderProfiles() {
    const target = $('profileGroups');
    if (!target || !Array.isArray(window.HAIGE_PROFILE_GROUPS)) return;
    target.innerHTML = window.HAIGE_PROFILE_GROUPS.map(group =>
      '<section class="profile-group"><h2 class="profile-group-title">' + esc(group.title) + '</h2><p class="profile-group-sub">' + esc(group.subtitle) + '</p><div class="profile-grid">' +
      group.profiles.map(profile => profileCard(profile, !!group.archived)).join('') + '</div></section>'
    ).join('');
  }

  function activate(name, updateHash) {
    const install = name === 'install';
    $('detectView').classList.toggle('hidden', install);
    $('profilesView').classList.toggle('hidden', !install);
    $('detectTab').classList.toggle('active', !install);
    $('profilesTab').classList.toggle('active', install);
    $('detectTab').setAttribute('aria-selected', String(!install));
    $('profilesTab').setAttribute('aria-selected', String(install));
    document.title = install ? 'DoH 安装 · 海哥 DNS 工具箱' : '网络检测 · 海哥 DNS 工具箱';
    if (updateHash) {
      try { history.replaceState(null, '', install ? '#install' : '#detect'); } catch (_) { /* file:// 或受限 WebView 下忽略 */ }
    }
  }

  renderProfiles();
  $('detectTab').addEventListener('click', () => activate('detect', true));
  $('profilesTab').addEventListener('click', () => activate('install', true));
  window.addEventListener('hashchange', () => activate(location.hash === '#install' ? 'install' : 'detect', false));
  activate(location.hash === '#install' ? 'install' : 'detect', false);
})();
