/* 文章页阅读进度：右侧块字符进度条 + 顶部细条 + 目录高亮 */
(function () {
    'use strict';

    var rail = document.querySelector('.article-rail');
    if (!rail) return;

    var title = document.querySelector('.article-title');
    var fill = rail.querySelector('[data-rail-fill]');
    var rest = rail.querySelector('[data-rail-rest]');
    var pct = rail.querySelector('[data-rail-pct]');
    var bar = rail.querySelector('.rail-prog');
    var topbar = document.querySelector('[data-rail-topbar]');
    function idFromHref(a) {
        var href = a.getAttribute('href') || '';
        if (href.charAt(0) !== '#') return '';
        var id = href.slice(1);
        try { return decodeURIComponent(id); } catch (err) { return id; }
    }

    var links = Array.prototype.slice.call(rail.querySelectorAll('.rail-tree .rail-link'));
    var targets = links.map(function (a) {
        var id = idFromHref(a);
        return id ? document.getElementById(id) : null;
    });

    var CELLS = 28;
    var FILL = '\u2593';   /* ▓ */
    var EMPTY = '\u2591';  /* ░ */
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var article = document.querySelector('.main-article');

    function position() {
        if (!article || window.getComputedStyle(rail).position !== 'fixed') return;
        var gap = parseFloat(window.getComputedStyle(rail).getPropertyValue('--rail-gap')) || 16;
        rail.style.left = (article.getBoundingClientRect().right + gap) + 'px';
    }

    function clamp(v, min, max) {
        return Math.min(max, Math.max(min, v));
    }

    function update() {
        var doc = document.documentElement;
        var scrollY = window.pageYOffset || doc.scrollTop || 0;
        var vh = window.innerHeight || doc.clientHeight;
        var end = doc.scrollHeight - vh;
        position();
        var ratio = clamp(scrollY / Math.max(1, end), 0, 1);
        var n = Math.round(CELLS * ratio);

        if (fill) fill.textContent = FILL.repeat(n);
        if (rest) rest.textContent = EMPTY.repeat(CELLS - n);

        var p = Math.round(ratio * 100);
        if (pct) pct.textContent = (p < 10 ? '0' : '') + p + '%';
        if (bar) bar.setAttribute('aria-valuenow', String(p));
        if (topbar) topbar.style.transform = 'scaleX(' + ratio + ')';

        /* 当前章节：最后一个顶部越过视口 40% 线的标题 */
        var active = -1;
        for (var i = 0; i < targets.length; i++) {
            var el = targets[i];
            if (el && el.getBoundingClientRect().top <= vh * 0.4) active = i;
        }

        var activeGroup = 0;
        if (active >= 0) {
            activeGroup = parseInt(links[active].getAttribute('data-group'), 10) || 0;
        }

        for (var j = 0; j < links.length; j++) {
            var a = links[j];
            var isH3 = a.classList.contains('rail-link--h3');
            var g = parseInt(a.getAttribute('data-group'), 10) || 0;
            a.hidden = isH3 && g !== activeGroup;

            var on = j === active;
            a.classList.toggle('is-active', on);
            a.classList.toggle('is-parent', !isH3 && g === activeGroup);
            if (on) {
                a.setAttribute('aria-current', 'location');
            } else {
                a.removeAttribute('aria-current');
            }
        }

        /* 文章大标题滚出视口后，在栏顶显示文章标题 */
        if (title) {
            rail.classList.toggle('rail-title-on', title.getBoundingClientRect().bottom < 0);
        }
    }

    var ticking = false;
    function onScroll() {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(function () {
            ticking = false;
            update();
        });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', update);
    window.addEventListener('load', update);
    if (window.ResizeObserver && article) new ResizeObserver(position).observe(article);
    update();
    if (window.requestAnimationFrame) window.requestAnimationFrame(update);

    rail.addEventListener('click', function (e) {
        var a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
        if (!a) return;
        /* 阅读栏自行处理锚点，避免主题的平滑滚动处理器查找空 ID。 */
        e.stopPropagation();
        var id = idFromHref(a);
        if (id === '') {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
            return;
        }
        var target = document.getElementById(id);
        if (!target) return;
        e.preventDefault();
        target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        if (window.history && window.history.pushState) {
            window.history.pushState(null, '', '#' + encodeURIComponent(id));
        }
    }, true);
})();