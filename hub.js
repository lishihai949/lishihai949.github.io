(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const groups = window.HAIGE_PROFILE_GROUPS || [];
  const recommended = groups[0] && groups[0].items[0];

  function esc(value) {
    return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function profileCard(profile) {
    const tags = profile.tags.map(tag => `<span class="tag">${esc(tag)}</span>`).join('');
    return `<article class="card profile-card ${esc(profile.status)}">
      <div class="profile-head"><span class="profile-emoji">${esc(profile.emoji)}</span><div class="profile-title"><h3>${esc(profile.name)}</h3><span class="profile-badge ${esc(profile.status)}">${esc(profile.badge)}</span></div></div>
      <p class="profile-summary">${esc(profile.summary)}</p>
      <div class="pills">${tags}</div>
      <details><summary>🔐 端点、地址与验证边界</summary><div class="kv"><div class="k">DoH URL</div><div class="v">${esc(profile.url)}</div><div class="k">服务器地址</div><div class="v">${esc(profile.addresses)}</div></div><p class="footnote">${esc(profile.verification)}</p></details>
      <a class="primary install-button" href="${esc(profile.file)}">⬇️ Safari 下载描述文件</a>
    </article>`;
  }

  $('recommendedProfile').innerHTML = recommended ? `<div class="section-label">🏠 东莞日常首选</div>${profileCard(recommended)}` : '';
  $('profileGroups').innerHTML = groups.map(group => `<section class="profile-group"><div class="group-heading"><h2>${esc(group.icon)} ${esc(group.title)}</h2><p>${esc(group.subtitle)}</p></div>${group.items.map(profileCard).join('')}</section>`).join('');

  function switchView(view, updateHash = true) {
    const install = view === 'install';
    $('detectView').classList.toggle('hidden', install);
    $('profilesView').classList.toggle('hidden', !install);
    $('detectTab').classList.toggle('active', !install);
    $('profilesTab').classList.toggle('active', install);
    $('detectTab').setAttribute('aria-selected', String(!install));
    $('profilesTab').setAttribute('aria-selected', String(install));
    if (updateHash) history.replaceState(null, '', install ? '#install' : '#detect');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  $('detectTab').addEventListener('click', () => switchView('detect'));
  $('profilesTab').addEventListener('click', () => switchView('install'));
  document.querySelectorAll('.install-jump').forEach(button => button.addEventListener('click', () => switchView('install')));
  window.addEventListener('hashchange', () => switchView(location.hash === '#install' ? 'install' : 'detect', false));
  switchView(location.hash === '#install' ? 'install' : 'detect', false);
})();
