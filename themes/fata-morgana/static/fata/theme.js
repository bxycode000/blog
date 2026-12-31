/* Fata Morgana: local theme, clock, private reading bookmark and accessible index.
   No analytics, network services, geolocation, autoplay or tracking. */
(function () {
  'use strict';
  var root = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var store = {
    get: function (key) { try { return localStorage.getItem(key); } catch (e) { return null; } },
    set: function (key, value) { try { localStorage.setItem(key, value); return true; } catch (e) { return false; } },
    remove: function (key) { try { localStorage.removeItem(key); } catch (e) {} }
  };
  var toastTimer;
  function toast(text) {
    var el = $('[data-toast]');
    if (!el) return;
    el.textContent = text;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-visible'); }, 3000);
  }

  function setTheme(theme, announce) {
    root.dataset.theme = theme;
    store.set('fata-theme', theme);
    var morning = theme === 'morning';
    var label = $('[data-theme-label]');
    var text = $('[data-theme-toggle-text]');
    var themeToggle = $('[data-theme-toggle]');
    var meta = $('meta[name="theme-color"]');
    if (label) label.textContent = morning ? '晨光落在手稿上' : '夜馆已点灯';
    if (text) text.textContent = morning ? '回到灯火与夜色' : '让晨光照入手稿';
    if (themeToggle) themeToggle.setAttribute('aria-pressed', String(morning));
    if (meta) meta.content = morning ? '#F1EBDD' : '#151512';
    clock();
    document.body.classList.add('theme-changing');
    requestAnimationFrame(function () { requestAnimationFrame(function () { document.body.classList.remove('theme-changing'); }); });
    if (announce) toast(morning ? '晨光手稿 · 主题仅保存在本机' : '夜馆 · 主题仅保存在本机');
  }
  var toggle = $('[data-theme-toggle]');
  if (toggle) toggle.addEventListener('click', function () { setTheme(root.dataset.theme === 'morning' ? 'night' : 'morning', true); });
  setTheme(root.dataset.theme === 'morning' ? 'morning' : 'night', false);

  function clock() {
    var now = new Date();
    var time = $('[data-local-time]');
    var date = $('[data-local-date]');
    if (time) time.textContent = now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });
    if (date) date.textContent = now.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'short' }) + ' · ' + (root.dataset.theme === 'morning' ? '晨光手稿' : '夜馆');
  }
  clock();
  setInterval(clock, 30000);

  var menu = $('[data-menu-toggle]');
  var nav = $('#fata-navigation');
  if (menu && nav) {
    menu.addEventListener('click', function () {
      var open = menu.getAttribute('aria-expanded') === 'true';
      menu.setAttribute('aria-expanded', String(!open));
      nav.classList.toggle('is-open', !open);
    });
    nav.addEventListener('click', function (event) {
      if (event.target.closest('a') && window.innerWidth < 768) { menu.setAttribute('aria-expanded', 'false'); nav.classList.remove('is-open'); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { nav.classList.remove('is-open'); menu.setAttribute('aria-expanded', 'false'); menu.focus(); }
    });
  }

  /* Only the most recent article and its scroll ratio are kept on this device. */
  var bookmarkKey = 'fata-reading-v1';
  var article = $('[data-reading-root].main-article');
  var stored = null;
  try { stored = JSON.parse(store.get(bookmarkKey) || 'null'); } catch (e) {}
  var currentUrl = location.pathname;
  var bookmark = {
    title: document.title.replace(/ ·.*$/, ''),
    url: currentUrl,
    ratio: 0,
    percent: 0,
    updated: new Date().toISOString()
  };
  function writeBookmark() {
    if (!article) return;
    var max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    bookmark.ratio = Math.max(0, Math.min(1, scrollY / max));
    bookmark.percent = Math.round(bookmark.ratio * 100);
    bookmark.updated = new Date().toISOString();
    store.set(bookmarkKey, JSON.stringify(bookmark));
  }
  function showBookmark(item) {
    $$('[data-bookmark-panel]').forEach(function (panel) {
      panel.hidden = false;
      var title = $('[data-bookmark-title]', panel);
      if (title) title.textContent = item.title;
      var detail = $('[data-bookmark-detail]', panel);
      if (detail) detail.textContent = '已读至 ' + item.percent + '% · ' + new Date(item.updated).toLocaleDateString('zh-CN');
      var link = $('[data-bookmark-continue]', panel);
      if (link) link.href = item.url + '#continue';
    });
    var prompt = $('[data-scroll-memory]');
    if (prompt && item.url !== currentUrl) {
      prompt.hidden = false;
      $('[data-scroll-memory-title]', prompt).textContent = item.title;
      $('[data-scroll-memory-link]', prompt).href = item.url + '#continue';
    }
  }
  if (stored && stored.url && typeof stored.ratio === 'number') showBookmark(stored);
  if (article) {
    var saveTimer = null;
    var restoreTimer = null;
    var bookmarkCleared = false;
    function scheduleBookmark() {
      if (bookmarkCleared || saveTimer !== null) return;
      saveTimer = setTimeout(function () {
        saveTimer = null;
        if (!bookmarkCleared) writeBookmark();
      }, 400);
    }
    addEventListener('scroll', scheduleBookmark, { passive: true });
    addEventListener('pagehide', function () {
      if (bookmarkCleared) return;
      if (saveTimer !== null) { clearTimeout(saveTimer); saveTimer = null; }
      writeBookmark();
    });
    if (location.hash === '#continue' && stored && stored.url === currentUrl) {
      history.replaceState(null, '', location.pathname);
      restoreTimer = setTimeout(function () {
        restoreTimer = null;
        if (bookmarkCleared) return;
        scrollTo({ top: stored.ratio * Math.max(1, document.documentElement.scrollHeight - innerHeight), behavior: 'auto' });
        writeBookmark();
      }, 200);
    }
  }
  $$('[data-bookmark-clear]').forEach(function (button) {
    button.addEventListener('click', function () {
      if (article) {
        bookmarkCleared = true;
        if (saveTimer !== null) { clearTimeout(saveTimer); saveTimer = null; }
        if (restoreTimer !== null) { clearTimeout(restoreTimer); restoreTimer = null; }
      }
      store.remove(bookmarkKey);
      $$('[data-bookmark-panel]').forEach(function (p) { p.hidden = true; });
      var prompt = $('[data-scroll-memory]');
      if (prompt) prompt.hidden = true;
      toast('这枚书签已从此浏览器清除');
    });
  });

  var dialog = $('[data-search-dialog]');
  var input = $('[data-search-input]');
  var results = $('[data-search-results]');
  var status = $('[data-search-status]');
  var pages = [];
  var filtered = [];
  var selected = 0;
  var opener = null;
  function escapeHtml(text) { var div = document.createElement('div'); div.textContent = String(text || ''); return div.innerHTML; }
  function render() {
    var q = input.value.trim().toLocaleLowerCase();
    filtered = !q ? pages : pages.filter(function (p) { return (p.title + ' ' + p.description + ' ' + p.type).toLocaleLowerCase().indexOf(q) !== -1; });
    filtered = filtered.slice(0, 20);
    selected = 0;
    status.textContent = (q ? '找到 ' + filtered.length + ' 条结果' : '全馆 ' + pages.length + ' 页') + ' · 检索仅在此设备上进行';
    results.innerHTML = filtered.length ? filtered.map(function (p, i) {
      return '<a class="fata-search-result' + (i === 0 ? ' is-selected' : '') + '" data-index="' + i + '" href="' + escapeHtml(p.url) + '"><small>' + escapeHtml(p.date) + ' · ' + escapeHtml(p.type) + '</small><strong>' + escapeHtml(p.title) + '</strong><p>' + escapeHtml(p.description) + '</p></a>';
    }).join('') : '<p class="fata-index__empty">没有找到这一页。换一个标题词，或回到门厅。</p>';
  }
  function choose(index) {
    if (!filtered.length) return;
    selected = (index + filtered.length) % filtered.length;
    $$('.fata-search-result', results).forEach(function (el, i) { el.classList.toggle('is-selected', i === selected); });
    var current = $('.fata-search-result.is-selected', results);
    if (current) current.scrollIntoView({ block: 'nearest' });
  }
  function loadIndex() {
    if (pages.length) return;
    status.textContent = '正在翻开馆中索引…';
    var base = document.querySelector('meta[name="fata-base-url"]').content;
    var indexUrl = new URL('index.json', base.endsWith('/') ? base : base + '/');
    fetch(indexUrl).then(function (r) { if (!r.ok) throw new Error('index unavailable'); return r.json(); }).then(function (data) { pages = data.pages || []; render(); }).catch(function () { status.textContent = '索引暂不可用，请通过门之目录浏览。'; });
  }
  function openSearch() {
    if (!dialog) return;
    opener = document.activeElement;
    if (nav && nav.classList.contains('is-open')) { nav.classList.remove('is-open'); if (menu) menu.setAttribute('aria-expanded', 'false'); }
    if (!dialog.open) dialog.showModal();
    input.value = '';
    render();
    loadIndex();
    input.focus();
  }
  function closeSearch() { if (dialog && dialog.open) dialog.close(); }
  $$('[data-search-open]').forEach(function (b) { b.addEventListener('click', openSearch); });
  var close = $('[data-search-close]');
  if (close) close.addEventListener('click', closeSearch);
  if (dialog) {
    dialog.addEventListener('click', function (e) { if (e.target === dialog) closeSearch(); });
    dialog.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeSearch(); } });
    dialog.addEventListener('cancel', function (e) { e.preventDefault(); closeSearch(); });
    dialog.addEventListener('close', function () { if (opener && document.contains(opener)) opener.focus(); });
  }
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLocaleLowerCase() === 'k') { e.preventDefault(); dialog.open ? closeSearch() : openSearch(); return; }
    if (e.key === '/' && !dialog.open && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); openSearch(); }
    if (!dialog || !dialog.open) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); choose(selected + 1); }
    if (e.key === 'ArrowUp') { e.preventDefault(); choose(selected - 1); }
    if (e.key === 'Enter' && document.activeElement === input && filtered.length) { e.preventDefault(); location.href = filtered[selected].url; }
  });
  if (input) { input.addEventListener('input', render); }
})();
