/* Aetherion Hub storefront — static, dependency-free, reads plugins/index.json + manifests + READMEs. */
(function () {
  'use strict';

  var RAW_BASE = 'https://raw.githubusercontent.com/Animesh-Varma/Aetherion-hub/master/';
  var REPO_URL = 'https://github.com/Animesh-Varma/Aetherion-hub';
  var APP_URL = 'https://github.com/Animesh-Varma/Aetherion-app';
  var SDK_REPO_URL = 'https://github.com/Animesh-Varma/Aetherion-SDK';
  var SDK_PAGE = 'https://animesh-varma.github.io/Aetherion-SDK/';
  var THEME_KEY = 'aetherion-hub-theme';

  var CONTACT_EMAIL = 'animesh_varma@protonmail.com';
  var REPORT_ROUTE = '#/report';
  var SUBMIT_ROUTE = '#/submit';

  var ACTION_LABELS = {
    'notes.read': 'Read notes',
    'notes.create': 'Write note',
    'notes.delete': 'Delete note',
    'profile.read': 'View profiles',
    'media.read': 'See now playing'
  };

  var state = { plugins: [], query: '', filter: 'all', error: null };

  function esc(value) {
    return window.AetherionMarkdown.escapeHtml(value);
  }

  function prettyAction(action) {
    return ACTION_LABELS[String(action).toLowerCase()] || String(action);
  }

  function safeLogo(manifest) {
    if (!manifest || typeof manifest.logo !== 'string') return '';
    if (!/^plugins\/[A-Za-z0-9_-]+\/logo\.svg$/.test(manifest.logo)) return '';
    if (manifest.logo !== 'plugins/' + String(manifest.id) + '/logo.svg') return '';
    return manifest.logo;
  }

  function scopeBadges(manifest) {
    var perms = manifest.permissions || {};
    var actions = perms.actions || [];
    var domains = perms.network_domains || [];
    var secrets = perms.secrets || [];
    var chips = [];
    actions.forEach(function (action) {
      chips.push('<span class="chip chip-action" title="' + esc(action) + '">' + esc(prettyAction(action)) + '</span>');
    });
    domains.forEach(function (domain) {
      chips.push('<span class="chip chip-network" title="Allowed HTTPS host">' + esc(domain) + '</span>');
    });
    if (perms.background_work) {
      var sync = manifest.background_sync_seconds || 0;
      chips.push('<span class="chip chip-background">' + (sync > 0 ? 'Background · base ' + esc(sync) + 's' : 'Background') + '</span>');
    } else {
      chips.push('<span class="chip chip-muted">Foreground only</span>');
    }
    if (perms.storage) chips.push('<span class="chip chip-storage">Local settings</span>');
    if (secrets.length) {
      chips.push('<span class="chip chip-warning">Secrets: ' + esc(secrets.join(', ')) + '</span>');
    }
    if (perms.no_step) chips.push('<span class="chip chip-muted">Skips host preparation</span>');
    return chips.join('');
  }

  function trustBadge(manifest) {
    if (manifest.hub_reviewed && manifest.source === 'hub') {
      return '<span class="badge badge-reviewed" title="Listed in the Hub; reviewed by Aetherion maintainers">Reviewed</span>';
    }
    if (manifest.source === 'included') {
      return '<span class="badge badge-included" title="App-owned plugin">Included</span>';
    }
    return '<span class="badge badge-unofficial" title="Local plugin with no Hub manifest">Unlisted</span>';
  }

  function iconHtml(manifest, large) {
    var logo = safeLogo(manifest);
    if (logo) {
      var size = large ? 52 : 40;
      return '<img class="plugin-logo' + (large ? ' plugin-logo-large' : '') + '" src="' + esc(logo) +
        '" alt="" width="' + size + '" height="' + size + '" loading="lazy" decoding="async">';
    }
    var initial = (manifest.title || '?').trim().charAt(0).toUpperCase();
    return '<span class="monogram' + (large ? ' monogram-large' : '') + '" aria-hidden="true">' + esc(initial) + '</span>';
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
    return '<a class="plugin-card" href="#/plugin/' + encodeURIComponent(m.id) + '" data-plugin="' + esc(m.id) + '">' +
      '<div class="card-head">' +
        iconHtml(m, false) +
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

  function formLink(label, route, primary) {
    return '<a class="button button-small' + (primary ? ' button-primary' : '') + '" href="' +
      esc(route) + '">' + esc(label) + '</a>';
  }

  function renderFormLinks() {
    var nodes = document.querySelectorAll('[data-form-links]');
    var html = formLink('Report a plugin', REPORT_ROUTE, false) +
      formLink('Submit a plugin', SUBMIT_ROUTE, false);
    Array.prototype.forEach.call(nodes, function (node) { node.innerHTML = html; });
  }

  function mailtoUrl(subject, bodyLines) {
    return 'mailto:' + CONTACT_EMAIL +
      '?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(bodyLines.join('\n'));
  }

  function fieldHtml(label, name, type, required, placeholder) {
    return '<label class="form-field"><span class="form-label">' + esc(label) +
      (required ? ' <span class="required">*</span>' : ' <span class="optional">(optional)</span>') +
      '</span>' +
      (type === 'textarea'
        ? '<textarea name="' + esc(name) + '" rows="5" placeholder="' + esc(placeholder || '') + '"' +
          (required ? ' required' : '') + '></textarea>'
        : '<input name="' + esc(name) + '" type="' + esc(type) + '" placeholder="' + esc(placeholder || '') + '"' +
          (required ? ' required' : '') + '>') +
      '</label>';
  }

  function selectHtml(label, name, required, options) {
    var html = '<label class="form-field"><span class="form-label">' + esc(label) +
      (required ? ' <span class="required">*</span>' : '') + '</span><select name="' + esc(name) + '"' +
      (required ? ' required' : '') + '>';
    options.forEach(function (option) {
      html += '<option value="' + esc(option) + '">' + esc(option) + '</option>';
    });
    return html + '</select></label>';
  }

  function formConfirmationHtml() {
    return '<div class="confirmation" id="form-confirmation" aria-live="polite" hidden>' +
      '<h2>Your email app should open next</h2>' +
      '<p>Nothing was sent from this page, and delivery cannot be confirmed here. Review and send the pre-filled email from your email app.</p>' +
      '<p>If your email app did not open, use the button below or email <a href="mailto:' + esc(CONTACT_EMAIL) + '">' + esc(CONTACT_EMAIL) + '</a> directly.</p>' +
      '<div class="confirmation-actions">' +
        '<a class="button button-primary" id="mailto-retry" href="#">Open email app again</a>' +
        '<a class="button" href="#/">Back to plugins</a>' +
      '</div>' +
    '</div>';
  }

  function renderFormPage(kind) {
    var isReport = kind === 'report';
    var app = document.getElementById('app');
    var title = isReport ? 'Report a plugin' : 'Submit a plugin';
    var lede = isReport
      ? 'Send the maintainers a structured report about a Hub listing. Submitting opens your email app with everything pre-filled so you can review and send it yourself.'
      : 'Propose a plugin for the Hub. Submitting opens your email app with the proposal pre-filled so you can review and send it yourself.';
    var fields = isReport
      ? fieldHtml('Plugin ID or name', 'plugin', 'text', true, 'euterpe') +
        selectHtml('Issue type', 'issueType', true, [
          'Broken listing or install', 'Incorrect metadata or scopes',
          'Safety or privacy concern', 'Other'
        ]) +
        fieldHtml('What happened?', 'details', 'textarea', true, 'Describe the problem and steps to reproduce it. Do not include passwords, tokens or private data.') +
        fieldHtml('Contact for follow-up', 'contact', 'text', false, 'Optional name or email')
      : fieldHtml('Plugin name', 'pluginName', 'text', true, 'My Plugin') +
        fieldHtml('Plugin ID', 'pluginId', 'text', true, 'my_plugin') +
        fieldHtml('Source or repository URL', 'repoUrl', 'url', false, 'https://github.com/you/my-plugin') +
        fieldHtml('Short description', 'description', 'textarea', true, 'What does the plugin do?') +
        fieldHtml('Requested actions / scopes', 'scopes', 'text', false, 'notes.create, lfm.xiffy.nl, storage') +
        fieldHtml('Publisher / author', 'publisher', 'text', false, 'Your name or publisher ID') +
        fieldHtml('Contact', 'contact', 'text', false, 'Optional name or email') +
        '<label class="checkbox-row"><input type="checkbox" name="confirm" required> ' +
          'This submission is my own work or GPL-3.0-or-later compatible, and contains no credentials, secrets or private data. <span class="required">*</span></label>';
    app.innerHTML =
      '<nav class="breadcrumbs"><a href="#/">← All plugins</a><span>/</span><span>' + esc(title) + '</span></nav>' +
      '<section class="form-page">' +
        '<div class="eyebrow">Aetherion Hub</div>' +
        '<h1>' + esc(title) + '</h1>' +
        '<p class="lede">' + esc(lede) + '</p>' +
        '<div class="panel form-panel">' +
          '<form id="request-form" class="mailto-form" novalidate>' +
            fields +
            '<div class="form-actions">' +
              '<button class="button button-primary" type="submit">Open email app</button>' +
              '<a class="button" href="#/">Cancel</a>' +
            '</div>' +
            '<p class="fine-print">This form does not send or store anything. It composes a mailto link to ' +
              '<a href="mailto:' + esc(CONTACT_EMAIL) + '">' + esc(CONTACT_EMAIL) + '</a> and opens your email app.</p>' +
          '</form>' +
          formConfirmationHtml() +
        '</div>' +
      '</section>';
    var form = document.getElementById('request-form');
    var confirmation = document.getElementById('form-confirmation');
    if (!form || !confirmation) return;
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      var data = new FormData(form);
      var value = function (key) { return String(data.get(key) || '').trim(); };
      var subject;
      var lines;
      if (isReport) {
        subject = '[Aetherion Hub] Report plugin: ' + (value('plugin') || 'unknown');
        lines = [
          'Plugin: ' + value('plugin'),
          'Issue type: ' + value('issueType'),
          '',
          'Details:',
          value('details'),
          '',
          'Contact: ' + (value('contact') || '(not provided)')
        ];
      } else {
        subject = '[Aetherion Hub] Submit plugin: ' + (value('pluginName') || 'unknown');
        lines = [
          'Plugin name: ' + value('pluginName'),
          'Plugin ID: ' + value('pluginId'),
          'Source/repository: ' + (value('repoUrl') || '(not provided)'),
          'Publisher/author: ' + (value('publisher') || '(not provided)'),
          'Requested actions/scopes: ' + (value('scopes') || '(none declared)'),
          '',
          'Description:',
          value('description'),
          '',
          'Licensing confirmation: own work or GPL-3.0-or-later compatible; no secrets/private data.',
          'Contact: ' + (value('contact') || '(not provided)')
        ];
      }
      var link = mailtoUrl(subject, lines);
      var retry = document.getElementById('mailto-retry');
      if (retry) retry.setAttribute('href', link);
      confirmation.hidden = false;
      confirmation.scrollIntoView({ block: 'nearest' });
      try { window.location.href = link; } catch (_) {}
    });
    document.title = title + ' — Aetherion Hub';
  }

  function renderHome() {
    var app = document.getElementById('app');
    app.innerHTML =
      '<section class="hero">' +
        '<div class="eyebrow">Aetherion plugin registry</div>' +
        '<h1>Plugins for Aetherion</h1>' +
        '<p class="lede">Browse plugins listed in the Aetherion Hub. Read the README, check the requested scopes, then install from inside the Aetherion app — the storefront cannot install plugins directly.</p>' +
        '<div class="hero-actions">' +
          '<a class="button button-primary" href="#plugin-search">Browse plugins</a>' +
          '<a class="button" href="' + APP_URL + '" target="_blank" rel="noopener noreferrer">Aetherion app</a>' +
          '<a class="button" href="' + SDK_REPO_URL + '" target="_blank" rel="noopener noreferrer">Aetherion SDK</a>' +
          '<a class="button" href="' + SDK_PAGE + '" target="_blank" rel="noopener noreferrer">SDK availability</a>' +
          '<a class="button" href="' + REPO_URL + '" target="_blank" rel="noopener noreferrer">Hub on GitHub</a>' +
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
        '<div class="plugin-grid" id="plugin-grid"></div>' +
      '</section>';

    var search = document.getElementById('search-input');
    var filter = document.getElementById('scope-filter');
    if (filter) filter.value = state.filter;
    if (search) {
      search.addEventListener('input', function () {
        state.query = search.value;
        renderList();
      });
    }
    if (filter) {
      filter.addEventListener('change', function () {
        state.filter = filter.value;
        renderList();
      });
    }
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
    var logoRel = safeLogo(m);
    var rendered = window.AetherionMarkdown.render(plugin.readme || '');

    app.innerHTML =
      '<nav class="breadcrumbs"><a href="#/">← All plugins</a><span>/</span><span>' + esc(m.title) + '</span></nav>' +
      '<div class="detail-layout">' +
        '<article class="detail-main">' +
          '<header class="detail-header">' +
            '<div class="detail-title-row">' +
              iconHtml(m, true) +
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
              '<li>Open <strong>' + esc(m.title) + '</strong> and read its README and scopes.</li>' +
              '<li>Tap <strong>Install</strong> and confirm the consent prompt.</li>' +
              '<li>Aetherion downloads the <code>.py</code> bundle, verifies the manifest SHA-256 and declared scopes, then installs it.</li>' +
            '</ol>' +
            '<p class="fine-print">The storefront has no direct install API. Plugin code is downloaded only by Aetherion after you explicitly start the install flow. <strong>Reviewed</strong> means listed in the Hub and reviewed by Aetherion maintainers — it is not a security audit.</p>' +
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
              (logoRel ? '<a href="' + esc(logoRel) + '" target="_blank" rel="noopener noreferrer">logo.svg</a>' : '') +
            '</div>' +
          '</section>' +
          '<section class="panel">' +
            '<h2>Requested scopes</h2>' +
            '<div class="chips">' + scopeBadges(m) + '</div>' +
            ((perms.network_domains || []).length ? '<p class="fine-print">Network hosts: ' + esc(perms.network_domains.join(', ')) + ' (exact HTTPS allowlist).</p>' : '<p class="fine-print">No external network hosts requested.</p>') +
          '</section>' +
          '<section class="panel">' +
            '<h2>Report or submit</h2>' +
            '<div class="form-links" data-form-links></div>' +
            '<p class="fine-print">Report a problem with this listing, or submit a new plugin for review.</p>' +
          '</section>' +
        '</aside>' +
      '</div>';
    renderFormLinks();
    document.title = m.title + ' v' + m.version + ' — Aetherion Hub';
  }

  function render() {
    if (state.error) return;
    var hash = location.hash.replace(/^#\/?/, '');
    if (hash.indexOf('plugin/') === 0) {
      var rawId = hash.slice('plugin/'.length);
      var id;
      try { id = decodeURIComponent(rawId); } catch (_) { id = rawId; }
      renderDetail(id);
    } else if (hash === 'report' || hash === 'submit') {
      renderFormPage(hash);
    } else {
      renderHome();
      document.title = 'Aetherion Hub — Plugins for Aetherion';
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

  function storedTheme() {
    try {
      var value = localStorage.getItem(THEME_KEY);
      return value === 'light' || value === 'dark' ? value : null;
    } catch (_) {
      return null;
    }
  }

  function systemTheme() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    var button = document.getElementById('theme-toggle');
    if (button) {
      var next = theme === 'dark' ? 'light' : 'dark';
      var label = 'Switch to ' + next + ' theme';
      button.setAttribute('aria-label', label);
      button.setAttribute('title', label);
      button.setAttribute('aria-pressed', theme === 'light' ? 'true' : 'false');
      button.innerHTML = theme === 'dark' ?
        '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="4.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2v2.2M12 19.8V22M4.2 4.2l1.6 1.6M18.2 18.2l1.6 1.6M2 12h2.2M19.8 12H22M4.2 19.8l1.6-1.6M18.2 5.8l1.6-1.6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' :
        '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
    }
  }

  function initTheme() {
    applyTheme(storedTheme() || systemTheme());
    var button = document.getElementById('theme-toggle');
    if (button) {
      button.addEventListener('click', function () {
        var current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
        var next = current === 'dark' ? 'light' : 'dark';
        applyTheme(next);
        try { localStorage.setItem(THEME_KEY, next); } catch (_) {}
      });
    }
    var media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    if (media) {
      var onSystemChange = function () {
        if (!storedTheme()) applyTheme(systemTheme());
      };
      if (media.addEventListener) {
        media.addEventListener('change', onSystemChange);
      } else if (media.addListener) {
        media.addListener(onSystemChange);
      }
    }
  }

  window.addEventListener('hashchange', render);
  document.addEventListener('DOMContentLoaded', function () {
    initTheme();
    renderFormLinks();
    load();
  });
})();
