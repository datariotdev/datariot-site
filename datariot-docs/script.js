/* Datariot docs: one page at a time with Previous / Next, search across
   every page, theme, contents drawer, copy buttons, heading links, reading
   progress and the pixel-decode headline. Without JS every section shows. */
(function () {
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var SITE = 'Datariot Docs';

    /* ---------- theme ---------- */
    function setTheme(t, save) {
        document.documentElement.setAttribute('data-theme', t);
        var btn = document.getElementById('themeToggle');
        if (btn) btn.setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
        if (save) { try { localStorage.setItem('datariot-docs-theme', t); } catch (e) { } }
    }

    /* ---------- pixel decode (same motion as the landing headline) ---------- */
    var NOISE = '█▓▒░▚▞▙▟#%&*+=/<>01';
    function armDecode(el) {
        var text = el.textContent;
        el.textContent = '';
        var sr = document.createElement('span');
        sr.className = 'decode__sr';
        sr.textContent = text;
        var vis = document.createElement('span');
        vis.setAttribute('aria-hidden', 'true');
        el.appendChild(sr);
        el.appendChild(vis);
        var chars = [];
        Array.prototype.forEach.call(text, function (ch) {
            if (ch === ' ') { vis.appendChild(document.createTextNode(' ')); return; }
            var c = document.createElement('span');
            c.className = 'decode__c';
            c.textContent = ch;
            vis.appendChild(c);
            chars.push({ el: c, ch: ch });
        });
        el.classList.add('is-armed');
        var locked = false;
        el._play = function () {
            if (el._playing || !el.offsetParent) return;
            if (!locked) { chars.forEach(function (c) { c.el.style.width = c.el.getBoundingClientRect().width + 'px'; }); locked = true; }
            el._playing = true;
            el.classList.remove('is-playing');
            void el.offsetWidth;
            el.classList.add('is-playing');
            var start = performance.now(), last = 0;
            var plan = chars.map(function (c, i) { return 280 + i * 70 + Math.random() * 220; });
            (function frame(now) {
                var t = now - start, done = true, tick = now - last > 55;
                chars.forEach(function (c, i) {
                    if (t >= plan[i]) {
                        if (c.el.textContent !== c.ch) { c.el.textContent = c.ch; c.el.classList.remove('is-noise'); }
                        c.el.style.visibility = '';
                    } else {
                        done = false;
                        if (t <= 120) c.el.style.visibility = 'hidden';
                        else {
                            c.el.style.visibility = '';
                            if (tick) { c.el.textContent = NOISE[(Math.random() * NOISE.length) | 0]; c.el.classList.add('is-noise'); }
                        }
                    }
                });
                if (tick) last = now;
                if (!done) requestAnimationFrame(frame);
                else el._playing = false;
            })(start);
        };
        el.addEventListener('mouseenter', el._play);
    }

    document.addEventListener('DOMContentLoaded', function () {
        var root = document.documentElement;
        var pages = [].slice.call(document.querySelectorAll('.doc-section'));
        var links = [].slice.call(document.querySelectorAll('.toc a'));
        var sidebar = document.getElementById('sidebar');
        var overlay = document.getElementById('sidebarOverlay');
        var menuBtn = document.getElementById('mobileMenuBtn');
        var input = document.getElementById('searchInput');
        var status = document.getElementById('searchStatus');
        var results = document.getElementById('searchResults');
        var pager = document.getElementById('pager');
        var bar = document.getElementById('progressBar');
        var mobile = matchMedia('(max-width: 768px)');
        var current = null;

        root.classList.add('paged');

        setTheme(root.getAttribute('data-theme') || 'light', false);
        document.getElementById('themeToggle').addEventListener('click', function () {
            setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true);
        });

        var decodes = reduce ? [] : [].slice.call(document.querySelectorAll('.decode'));
        decodes.forEach(armDecode);
        var fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();

        /* ---------- page meta: title and group from the contents ---------- */
        var meta = {};
        links.forEach(function (link) {
            var group = link.closest('.toc__group').querySelector('.toc__label').textContent;
            meta[link.dataset.section] = { title: link.textContent, group: group, link: link };
        });

        /* ---------- contents drawer ---------- */
        function setMenu(open, returnFocus) {
            sidebar.classList.toggle('open', open);
            overlay.hidden = !open;
            menuBtn.setAttribute('aria-expanded', String(open));
            menuBtn.setAttribute('aria-label', open ? 'Close contents' : 'Open contents');
            if (!open && returnFocus) menuBtn.focus();
        }
        menuBtn.addEventListener('click', function () { setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });
        overlay.addEventListener('click', function () { setMenu(false, true); });
        mobile.addEventListener('change', function () { setMenu(false); });

        /* ---------- routing: one section is one page ---------- */
        function pageFor(id) {
            if (!id) return pages[0];
            var el = document.getElementById(id);
            if (!el) return pages[0];
            return el.classList.contains('doc-section') ? el : (el.closest('.doc-section') || pages[0]);
        }

        function card(page, dir) {
            var m = meta[page.id] || { title: page.id, group: '' };
            var a = document.createElement('a');
            a.className = 'pager__card pager__card--' + dir;
            a.href = '#' + page.id;
            a.innerHTML = '<span class="pager__dir"></span><span class="pager__title"></span><span class="pager__group"></span>';
            a.querySelector('.pager__dir').textContent = dir === 'prev' ? '← Previous' : 'Next →';
            a.querySelector('.pager__title').textContent = m.title;
            a.querySelector('.pager__group').textContent = m.group;
            return a;
        }

        function show(id, opts) {
            opts = opts || {};
            var page = pageFor(id);
            var changed = page !== current;
            pages.forEach(function (p) { p.classList.toggle('is-current', p === page); });
            current = page;

            links.forEach(function (link) {
                var on = link.dataset.section === page.id;
                link.classList.toggle('active', on);
                if (on) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
            });
            var active = meta[page.id] && meta[page.id].link;
            if (active && changed) {
                var r = active.getBoundingClientRect(), sr = sidebar.getBoundingClientRect();
                if (r.top < sr.top + 60 || r.bottom > sr.bottom - 20) active.scrollIntoView({ block: 'center' });
            }

            var i = pages.indexOf(page);
            pager.textContent = '';
            if (i > 0) pager.appendChild(card(pages[i - 1], 'prev'));
            else pager.appendChild(document.createElement('span'));
            if (i < pages.length - 1) pager.appendChild(card(pages[i + 1], 'next'));

            var m = meta[page.id];
            document.title = i === 0 ? SITE + ': member guide, Orvelis AI and developer reference' : (m ? m.title + ' · ' + SITE : SITE);

            if (changed && !reduce) {
                page.classList.remove('is-entering');
                void page.offsetWidth;
                page.classList.add('is-entering');
            }

            var target = id && document.getElementById(id);
            if (target && target !== page) {
                target.scrollIntoView({ block: 'start', behavior: 'instant' });
            } else if (changed && !opts.initial) {
                window.scrollTo({ top: 0, behavior: 'instant' });
            }
            if (changed && !opts.initial) {
                var h = page.querySelector('h1, h2');
                if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
            }
            if (page.querySelector('.decode')) fontsReady.then(function () { decodes.forEach(function (d) { d._play(); }); });
            onScroll();
        }

        addEventListener('hashchange', function () { clearMarks(); show(location.hash.slice(1)); });
        addEventListener('popstate', function () { show(location.hash.slice(1)); });
        // Handle every in-page link ourselves, so the browser never jumps to a hidden section first.
        document.addEventListener('click', function (e) {
            var a = e.target.closest('a[href^="#"]');
            if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
            if (a.classList.contains('anchor') || a.classList.contains('skip-link') || a.closest('#searchResults')) return;
            var id = a.getAttribute('href').slice(1);
            if (!id || !document.getElementById(id)) return;
            e.preventDefault();
            clearMarks();
            if (location.hash.slice(1) !== id) history.pushState(null, '', '#' + id);
            show(id);
            if (sidebar.classList.contains('open')) setMenu(false);
        });

        /* ---------- reading progress within the page ---------- */
        function onScroll() {
            var max = document.documentElement.scrollHeight - innerHeight;
            if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, scrollY / max) : 1) + ')';
        }
        var queued = false;
        addEventListener('scroll', function () {
            if (queued) return;
            queued = true;
            requestAnimationFrame(function () { onScroll(); queued = false; });
        }, { passive: true });

        /* ---------- heading links ---------- */
        pages.forEach(function (section) {
            var h = section.querySelector('h2');
            if (!h) return;
            var a = document.createElement('a');
            a.className = 'anchor';
            a.href = '#' + section.id;
            a.textContent = '#';
            a.setAttribute('aria-label', 'Copy link to ' + h.textContent);
            a.addEventListener('click', function () {
                var url = location.origin + location.pathname + '#' + section.id;
                if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () {
                    a.classList.add('copied');
                    setTimeout(function () { a.classList.remove('copied'); }, 1200);
                }, function () { });
            });
            h.insertBefore(a, h.firstChild);
        });

        /* ---------- copy buttons ---------- */
        [].forEach.call(document.querySelectorAll('pre'), function (pre) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'copy';
            btn.textContent = 'Copy';
            btn.addEventListener('click', function () {
                var text = pre.querySelector('code').textContent.replace(/[ \t]+#.*$/gm, '').trim();
                if (!navigator.clipboard) return;
                navigator.clipboard.writeText(text).then(function () {
                    btn.textContent = 'Copied';
                    btn.classList.add('done');
                    setTimeout(function () { btn.textContent = 'Copy'; btn.classList.remove('done'); }, 1400);
                }, function () { btn.textContent = 'Select and copy'; });
            });
            pre.appendChild(btn);
        });

        /* ---------- search across every page ---------- */
        var index = pages.map(function (p) {
            var clone = p.cloneNode(true);
            [].forEach.call(clone.querySelectorAll('.anchor, .copy, .decode__c'), function (n) { n.remove(); });
            return { id: p.id, text: clone.textContent.replace(/\s+/g, ' ').trim() };
        });

        function clearMarks() {
            [].forEach.call(document.querySelectorAll('.content mark'), function (m) {
                var p = m.parentNode;
                p.replaceChild(document.createTextNode(m.textContent), m);
                p.normalize();
            });
        }
        function markIn(section, q) {
            var walker = document.createTreeWalker(section, NodeFilter.SHOW_TEXT, {
                acceptNode: function (n) {
                    if (!n.nodeValue.trim() || n.parentNode.closest('.anchor, .copy, pre, .decode, script')) return NodeFilter.FILTER_REJECT;
                    return n.nodeValue.toLowerCase().indexOf(q) > -1 ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
                }
            });
            var nodes = [], n, first = null;
            while ((n = walker.nextNode())) nodes.push(n);
            nodes.forEach(function (node) {
                var text = node.nodeValue, lower = text.toLowerCase(), frag = document.createDocumentFragment(), at = 0, i;
                while ((i = lower.indexOf(q, at)) > -1) {
                    frag.appendChild(document.createTextNode(text.slice(at, i)));
                    var m = document.createElement('mark');
                    m.textContent = text.slice(i, i + q.length);
                    frag.appendChild(m);
                    if (!first) first = m;
                    at = i + q.length;
                }
                frag.appendChild(document.createTextNode(text.slice(at)));
                node.parentNode.replaceChild(frag, node);
            });
            [].forEach.call(section.querySelectorAll('details'), function (d) { if (d.querySelector('mark')) d.open = true; });
            return first;
        }
        function snippet(text, q) {
            var i = text.toLowerCase().indexOf(q);
            var from = Math.max(0, i - 40), to = Math.min(text.length, i + q.length + 70);
            return { before: (from ? '…' : '') + text.slice(from, i), hit: text.slice(i, i + q.length), after: text.slice(i + q.length, to) + (to < text.length ? '…' : '') };
        }

        var hits = [], cursor = 0;
        function renderResults(q) {
            results.textContent = '';
            hits.forEach(function (h, k) {
                var li = document.createElement('li');
                var a = document.createElement('a');
                a.href = '#' + h.id;
                a.className = 'result' + (k === cursor ? ' is-cursor' : '');
                a.setAttribute('data-q', q);
                var m = meta[h.id] || { title: h.id, group: '' };
                var s = snippet(h.text, q);
                a.innerHTML = '<span class="result__group"></span><span class="result__title"></span><span class="result__text"><span></span><mark></mark><span></span></span>';
                a.querySelector('.result__group').textContent = m.group;
                a.querySelector('.result__title').textContent = m.title;
                var parts = a.querySelector('.result__text').children;
                parts[0].textContent = s.before; parts[1].textContent = s.hit; parts[2].textContent = s.after;
                a.addEventListener('click', function (e) { e.preventDefault(); go(h.id, q); });
                li.appendChild(a);
                results.appendChild(li);
            });
            results.hidden = !hits.length;
        }
        function runSearch() {
            var q = input.value.toLowerCase().trim();
            cursor = 0;
            hits = q.length > 1 ? index.filter(function (p) { return p.text.toLowerCase().indexOf(q) > -1; }) : [];
            sidebar.classList.toggle('is-searching', q.length > 1);
            status.textContent = q.length > 1 ? (hits.length ? hits.length + (hits.length === 1 ? ' page' : ' pages') : 'Nothing found. Try “invite”, “Orvelis” or “upload”.') : '';
            renderResults(q);
        }
        function go(id, q) {
            clearMarks();
            if (location.hash.slice(1) !== id) history.pushState(null, '', '#' + id);
            show(id);
            var first = markIn(document.getElementById(id), q);
            if (first) first.scrollIntoView({ block: 'center', behavior: 'instant' });
            if (sidebar.classList.contains('open')) setMenu(false);
        }
        var timer;
        input.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(runSearch, 80); });
        input.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                if (!hits.length) return;
                e.preventDefault();
                cursor = (cursor + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length;
                renderResults(input.value.toLowerCase().trim());
                var c = results.querySelector('.is-cursor');
                if (c) c.scrollIntoView({ block: 'nearest' });
            } else if (e.key === 'Enter') {
                if (hits[cursor]) go(hits[cursor].id, input.value.toLowerCase().trim());
            } else if (e.key === 'Escape') {
                if (input.value) { input.value = ''; runSearch(); clearMarks(); } else input.blur();
            }
        });

        function focusSearch() {
            if (mobile.matches) setMenu(true);
            input.focus();
            input.select();
        }
        document.getElementById('searchTrigger').addEventListener('click', focusSearch);
        document.addEventListener('keydown', function (e) {
            var typing = /input|textarea|select/i.test(document.activeElement.tagName);
            if (!typing && (e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k'))) {
                e.preventDefault();
                focusSearch();
            } else if (e.key === 'Escape' && sidebar.classList.contains('open')) {
                setMenu(false, true);
            } else if (!typing && !e.metaKey && !e.ctrlKey && !e.altKey && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
                // ← → turn pages, like a book
                var i = pages.indexOf(current) + (e.key === 'ArrowRight' ? 1 : -1);
                if (pages[i]) { history.pushState(null, '', '#' + pages[i].id); show(pages[i].id); }
            }
        });

        show(location.hash.slice(1), { initial: true });
    });
})();
