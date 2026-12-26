/* Aetherion Hub storefront — static, dependency-free, reads plugins/index.json + manifests + READMEs. */
(function () {
  'use strict';

  var RAW_BASE = 'https://raw.githubusercontent.com/Animesh-Varma/Aetherion-hub/master/';
  var REPO_URL = 'https://github.com/Animesh-Varma/Aetherion-hub';
  var SDK_PAGE = 'https://animesh-varma.github.io/Aetherion-SDK/';
  var ACTION_LABELS = {
    'notes.read': 'Read Notes',
    'notes.create': 'Create/replace Note',
    'notes.delete': 'Delete Note',
    'profile.read': 'View profiles',
    'media.read': 'See now playing'
  };

  var state = { plugins: [], query: '', filter: 'all', indexUpdated: '', error: null };

  function esc(value) {
    return window.AetherionMarkdown.escapeHtml(value);
  }

  function prettyAction(action) {
    return ACTION_LABELS[String(action).toLowerCase()] || String(action);
  }

  function scopeBadges(manifest) {
    var perms = manifest.permissions || {};
    var chips = [];
    (perms.actions || []).forEach(function (action) {
      chips.push('<span class="chip chip-action" title="' + esc(action) + '">' + esc(prettyAction(action)) + '</span>');
    });
    (perms.network_domains || []).forEach(function (domain) {
      chips.push('<span class="chip chip-network" title="Allowed HTTPS host">' + esc(domain) + '</span>');
    });
    if (perms.background_work) {
      var sync = manifest.background_sync_seconds || 0;
      chips.push('<span class="chip chip-background">' + (sync > 0 ? 'Background · base ' + esc(sync) + 's' : 'Background') + '</span>');
    } else {
      chips.push('<span class="chip chip-muted">Foreground only</span>');
    }
    if (perms.storage) chips.push('<span class="chip chip-storage">Local settings</span>');
    if ((perms.secrets || []).length) {
      chips.push('<span class="chip chip-warning">Secrets: ' + esc(perms.secrets.join(', ')) + '</span>');
    }
    if (perms.no_step) chips.push('<span class="chip chip-muted">No host preparation steps</span>');
    if (!chips.length) chips.push('<span class="chip chip-muted">No scopes requested</span>');
    return chips.join('');
  }

  function trustBadge(manifest) {
    if (manifest.hub_reviewed && manifest.source === 'hub') {
      return '<span class="badge badge-reviewed" title="Listed/curated in the Aetherion Hub manifest; not a security audit">Reviewed</span>';
    }
    if (manifest.source === 'included') {
      return '<span class="badge badge-included">Included</span>';
    }
    return '<span class="badge badge-unofficial">Unlisted</span>';
  }

  function matchesFilter(plugin) {
    var m = plugin.manifest;
    var q = state.query.trim().toLowerCase();
    if (q) {
      var hay = [m.title, m.publisher, m.description, m.id, m.module]
        .concat((m.permissions && m.permissions.network_domains) || [])
        .concat((m.permissions && m.permissions.actions) || [])
        .join(' ').toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    var perms = m.permissions || {};
    if (state.filter === 'background') return !!perms.background_work;
    if (state.filter === 'network') return ((perms.network_domains || []).length > 0);
    if (state.filter === 'no-network') return ((perms.network_domains || []).length === 0);
    return true;
  }

  function filtered() {
    return state.plugins.filter(matchesFilter);
  }

  function pluginCard(plugin) {
    var m = plugin.manifest;
    var initial = (m.title || '?').trim().charAt(0).toUpperCase();
    return '<a class="plugin-card" href="#/plugin/' + encodeURIComponent(m.id) + '" data-plugin="' + esc(m.id) + '">' +
      '<div class="card-head">' +
        '<span class="monogram" aria-hidden="true">' + esc(initial) + '</span>' +
        '<div class="card-title-wrap"><h3>' + esc(m.title) + '</h3>' +
          '<div class="card-meta"><span class="version">v' + esc(m.version) + '</span>' +
          (trustBadge(m)) +
          '<span class="publisher">by ' + esc(m.publisher || 'Unknown') + '</span></div>' +
        '</div>' +
      '</div>' +
      '<p class="card-description">' + esc(m.description || '') + '</p>' +
      '<div class="chips">' + scopeBadges(m) + '</div>' +
      '<div class="card-footer"><span>Install inside Aetherion</span><span class="arrow">View README →</span></div>' +
    '</a>';
  }

  function renderList() {
    var list = filtered();
    var grid = document.getElementById('plugin-grid');
    var count = document.getElementById('result-count');
    if (!grid) return;
    if (count) count.textContent = list.length + ' of ' + state.plugins.length + ' plugins';
    if (!list.length) {
      grid.className = 'plugin-grid is-empty';
      grid.innerHTML = '<div class="empty-state"><h3>No matching plugins</h3><p>Try a different search or filter.</p></div>';
      return;
    }
    grid.className = 'plugin-grid';
    grid.innerHTML = list.map(pluginCard).join('');
  }

  function renderHome() {
    var app = document.getElementById('app');
    app.innerHTML =
      '<section class="hero">' +
        '<div class="eyebrow">Aetherion plugin registry</div>' +
        '<h1>Plugins for Aetherion</h1>' +
        '<p class="lede">Curated plugins for the Aetherion Android host. Read the README, check the scopes, then install from inside the app — the browser storefront cannot install plugins directly.</p>' +
        '<div class="hero-actions">' +
          '<a class="button button-primary" href="#plugin-search">Browse plugins</a>' +
          '<a class="button" href="' + SDK_PAGE + '" target="_blank" rel="noopener noreferrer">SDK availability</a>' +
          '<a class="button" href="' + REPO_URL + '" target="_blank" rel="noopener noreferrer">GitHub repository</a>' +
        '</div>' +
        '<div class="stats">' +
          '<div class="stat"><span class="stat-value" id="stat-count">' + state.plugins.length + '</span><span class="stat-label">Available plugins</span></div>' +
          '<div class="stat"><span class="stat-value">Reviewed</span><span class="stat-label">Curated manifest + bundle hash, not a security audit</span></div>' +
          '<div class="stat"><span class="stat-value">Explicit</span><span class="stat-label">Install only after a 10-second warning in the app</span></div>' +
        '</div>' +
      '</section>' +
      '<section class="catalog" id="plugin-search">' +
        '<div class="toolbar">' +
          '<label class="search-wrap"><span class="sr-only">Search plugins</span>' +
            '<input id="search-input" type="search" placeholder="Search plugins, scopes, publishers…" autocomplete="off" value="' + esc(state.query) + '">' +
          '</label>' +
          '<label class="filter-wrap"><span class="sr-only">Filter plugins</span>' +
            '<select id="scope-filter">' +
              '<option value="all">All plugins</option>' +
              '<option value="background">Background sync</option>' +
              '<option value="network">Network access</option>' +
              '<option value="no-network">No network host</option>' +
            '</select></label>' +
          '<span class="result-count" id="result-count" aria-live="polite"></span>' +
        '</div>' +
        (state.indexUpdated ? '<p class="updated">Index updated ' + esc(state.indexUpdated) + '. Metadata sync in the app updates manifests and READMEs only — never plugin code.</p>' : '') +
        '<div class="plugin-grid" id="plugin-grid"></div>' +
      '</section>';

    var search = document.getElementById('search-input');
    var filter = document.getElementById('scope-filter');
    if (filter) filter.value = state.filter;
    search.addEventListener('input', function () {
      state.query = search.value;
      renderList();
    });
    filter.addEventListener('change', function () {
      state.filter = filter.value;
      renderList();
    });
    renderList();
  }

  function findPlugin(id) {
    return state.plugins.filter(function (plugin) { return plugin.manifest.id === id; })[0] || null;
  }

  function detailUrl(path) {
    return path.split('/').map(function (part) { return encodeURIComponent(part); }).join('/');
  }

  function renderDetail(id) {
    var plugin = findPlugin(id);
    var app = document.getElementById('app');
    if (!plugin) {
      app.innerHTML = '<section class="not-found"><a class="back-link" href="#/">← All plugins</a>' +
        '<h1>Plugin not found</h1><p>No plugin with the id <code>' + esc(id) + '</code> is listed in this Hub snapshot.</p></section>';
      return;
    }
    var m = plugin.manifest;
    var perms = m.permissions || {};
    var manifestRel = plugin.entry.manifest;
    var bundleRel = plugin.entry.bundle;
    var rawManifest = RAW_BASE + manifestRel.split('/').map(encodeURIComponent).join('/');
    var rawBundle = RAW_BASE + bundleRel.split('/').map(encodeURIComponent).join('/');
    var rendered = window.AetherionMarkdown.render(plugin.readme || '');

    app.innerHTML =
      '<nav class="breadcrumbs"><a href="#/">← All plugins</a><span>/</span><span>' + esc(m.title) + '</span></nav>' +
      '<div class="detail-layout">' +
        '<article class="detail-main">' +
          '<header class="detail-header">' +
            '<div class="detail-title-row">' +
              '<span class="monogram monogram-large" aria-hidden="true">' + esc((m.title || '?').charAt(0).toUpperCase()) + '</span>' +
              '<div><h1>' + esc(m.title) + '</h1>' +
                '<div class="card-meta"><span class="version">v' + esc(m.version) + '</span>' + trustBadge(m) +
                  '<span class="publisher">by ' + esc(m.publisher || 'Unknown') + '</span></div>' +
              '</div>' +
            '</div>' +
            '<p class="lede">' + esc(m.description || '') + '</p>' +
            '<div class="chips">' + scopeBadges(m) + '</div>' +
          '</header>' +
          '<section class="readme-section"><h2>README</h2>' +
            '<div class="markdown-body">' + (rendered || '<p>No README is included for this plugin.</p>') + '</div>' +
          '</section>' +
        '</article>' +
        '<aside class="detail-sidebar">' +
          '<section class="panel">' +
            '<h2>Install in Aetherion</h2>' +
            '<ol class="steps">' +
              '<li>Open Aetherion → <strong>Plugins</strong> → <strong>Hub</strong>.</li>' +
              '<li>Tap <strong>' + esc(m.title) + '</strong> and read its README and scopes.</li>' +
              '<li>Tap <strong>Install</strong> and wait through the <strong>10-second warning/consent</strong>.</li>' +
              '<li>Aetherion downloads the <code>.py</code> bundle, verifies the manifest SHA-256 and declared scopes, then installs it.</li>' +
            '</ol>' +
            '<p class="fine-print">This website has no direct install API. Plugin code is only downloaded by Aetherion after you explicitly start the install flow. <strong>Reviewed</strong> means listed/curated in the Hub — it is not a security audit; plugins run in-process and are not sandboxed.</p>' +
          '</section>' +
          '<section class="panel">' +
            '<h2>Metadata &amp; files</h2>' +
            '<dl class="meta-list">' +
              '<dt>Plugin ID</dt><dd><code>' + esc(m.id) + '</code></dd>' +
              '<dt>Module</dt><dd><code>' + esc(m.module) + '</code></dd>' +
              '<dt>Version</dt><dd><code>' + esc(m.version) + '</code></dd>' +
              '<dt>Publisher</dt><dd>' + esc(m.publisher || 'Unknown') + '</dd>' +
              '<dt>Bundle SHA-256</dt><dd><code class="hash">' + esc(m.hash) + '</code></dd>' +
              (m.background_sync_seconds > 0 ? '<dt>Background base</dt><dd>' + esc(m.background_sync_seconds) + 's (opt-in in app)</dd>' : '') +
            '</dl>' +
            '<div class="file-links">' +
              '<a href="' + esc(manifestRel) + '" target="_blank" rel="noopener noreferrer">manifest.json</a>' +
              '<a href="' + esc(rawManifest) + '" target="_blank" rel="noopener noreferrer">raw manifest</a>' +
              '<a href="' + esc(rawBundle) + '" target="_blank" rel="noopener noreferrer">raw ' + esc(m.id) + '.py bundle</a>' +
              '<a href="' + esc(bundleRel) + '" target="_blank" rel="noopener noreferrer">' + esc(m.id) + '.py</a>' +
            '</div>' +
          '</section>' +
          '<section class="panel">' +
            '<h2>Requested scopes</h2>' +
            '<div class="chips">' + scopeBadges(m) + '</div>' +
            ((perms.network_domains || []).length ? '<p class="fine-print">Network hosts: ' + esc(perms.network_domains.join(', ')) + ' (exact HTTPS allowlist).</p>' : '<p class="fine-print">No external network hosts requested.</p>') +
          '</section>' +
        '</aside>' +
      '</div>';
    document.title = m.title + ' v' + m.version + ' — Aetherion Hub';
  }

  function render() {
    if (state.error) return;
    var hash = location.hash.replace(/^#\/?/, '');
    if (hash.indexOf('plugin/') === 0) {
      renderDetail(decodeURIComponent(hash.slice('plugin/'.length)));
    } else {
      renderHome();
      if (!document.title || document.title.indexOf('Aetherion Hub') === -1) {
        document.title = 'Aetherion Hub — Reviewed plugins for Aetherion';
      }
    }
    window.scrollTo(0, 0);
  }

  function showError(error) {
    state.error = true;
    document.getElementById('app').innerHTML =
      '<section class="error-state"><h1>Could not load the Hub catalog</h1>' +
      '<p>' + esc(error && error.message ? error.message : 'Unknown error') + '</p>' +
      '<p>Check that <code>plugins/index.json</code> is reachable and try again.</p>' +
      '<button class="button button-primary" id="retry-button">Retry</button></section>';
    var retry = document.getElementById('retry-button');
    if (retry) retry.addEventListener('click', function () { state.error = null; load(); });
  }

  async function load() {
    try {
      var indexResponse = await fetch('plugins/index.json', { cache: 'no-store' });
      if (!indexResponse.ok) throw new Error('plugins/index.json returned HTTP ' + indexResponse.status);
      var index = await indexResponse.json();
      state.indexUpdated = index.updated || '';
      var entries = Array.isArray(index.plugins) ? index.plugins : [];
      var loaded = await Promise.all(entries.map(async function (entry) {
        if (!entry || typeof entry.id !== 'string' || typeof entry.manifest !== 'string') return null;
        var manifestResponse = await fetch(entry.manifest, { cache: 'no-store' });
        if (!manifestResponse.ok) return null;
        var manifest = await manifestResponse.json();
        var readme = '';
        if (entry.readme) {
          try {
            var readmeResponse = await fetch(entry.readme, { cache: 'no-store' });
            if (readmeResponse.ok) readme = await readmeResponse.text();
          } catch (_) { /* README optional */ }
        }
        return { entry: entry, manifest: manifest, readme: readme };
      }));
      state.plugins = loaded.filter(Boolean).filter(function (plugin) {
        return plugin.manifest && plugin.manifest.id === plugin.entry.id &&
          plugin.manifest.source === 'hub' && plugin.manifest.hub_reviewed === true;
      });
      state.error = null;
      render();
    } catch (error) {
      showError(error);
    }
  }

  function initTheme() {
    var stored = null;
    try { stored = localStorage.getItem('aetherion-hub-theme'); } catch (_) {}
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    var theme = stored || (prefersDark ? 'dark' : 'light');
    applyTheme(theme);
    var button = document.getElementById('theme-toggle');
    if (button) {
      button.addEventListener('click', function () {
        var current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
        var next = current === 'dark' ? 'light' : 'dark';
        applyTheme(next);
        try { localStorage.setItem('aetherion-hub-theme', next); } catch (_) {}
      });
    }
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    var button = document.getElementById('theme-toggle');
    if (button) {
      button.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
      button.setAttribute('title', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
      button.innerHTML = theme === 'dark' ?
        '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="4.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2v2.2M12 19.8V22M4.2 4.2l1.6 1.6M18.2 18.2l1.6 1.6M2 12h2.2M19.8 12H22M4.2 19.8l1.6-1.6M18.2 5.8l1.6-1.6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' :
        '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
    }
  }

  window.addEventListener('hashchange', render);
  document.addEventListener('DOMContentLoaded', function () {
    initTheme();
    load();
  });
})();
