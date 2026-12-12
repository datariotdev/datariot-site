/* Datariot docs: theme, contents, search with highlights, copy buttons,
   heading links, reading progress and the pixel-decode headline. */
(function () {
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------- theme ---------- */
    function setTheme(t, save) {
        document.documentElement.setAttribute('data-theme', t);
        var btn = document.getElementById('themeToggle');
        if (btn) btn.setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
        if (save) { try { localStorage.setItem('datariot-docs-theme', t); } catch (e) { } }
    }

    /* ---------- pixel decode (same motion as the landing headline) ---------- */
    var NOISE = '█▓▒░▚▞▙▟#%&*+=/<>01';
    function decode(el) {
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

        function play() {
            if (el._playing) return;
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
        }

        var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
        ready.then(function () {
            // Lock each glyph's width once the font is in, so the noise never shifts the line.
            chars.forEach(function (c) { c.el.style.width = c.el.getBoundingClientRect().width + 'px'; });
            play();
            el.addEventListener('mouseenter', play);
        });
    }

    document.addEventListener('DOMContentLoaded', function () {
        var root = document.documentElement;
        var sections = [].slice.call(document.querySelectorAll('.doc-section'));
        var links = [].slice.call(document.querySelectorAll('.toc a'));
        var sidebar = document.getElementById('sidebar');
        var overlay = document.getElementById('sidebarOverlay');
        var menuBtn = document.getElementById('mobileMenuBtn');
        var input = document.getElementById('searchInput');
        var status = document.getElementById('searchStatus');
        var noResults = document.getElementById('noResults');
        var bar = document.getElementById('progressBar');
        var mobile = matchMedia('(max-width: 768px)');

        setTheme(root.getAttribute('data-theme') || 'light', false);
        document.getElementById('themeToggle').addEventListener('click', function () {
            setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true);
        });

        if (!reduce) [].forEach.call(document.querySelectorAll('.decode'), decode);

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

        links.forEach(function (link) {
            link.addEventListener('click', function () {
                setActive(link.dataset.section);
                if (sidebar.classList.contains('open')) setMenu(false);
            });
        });

        /* ---------- active section + progress ---------- */
        function setActive(id) {
            links.forEach(function (link) {
                var on = link.dataset.section === id;
                link.classList.toggle('active', on);
                if (on) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current');
            });
        }
        function onScroll() {
            var visible = sections.filter(function (s) { return !s.hidden; });
            var current = visible.slice().reverse().find(function (s) { return s.getBoundingClientRect().top <= 150; }) || visible[0];
            if (current) setActive(current.id);
            var max = document.documentElement.scrollHeight - innerHeight;
            if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, scrollY / max) : 0) + ')';
        }
        var queued = false;
        addEventListener('scroll', function () {
            if (queued) return;
            queued = true;
            requestAnimationFrame(function () { onScroll(); queued = false; });
        }, { passive: true });
        addEventListener('hashchange', onScroll);

        /* ---------- heading links ---------- */
        sections.forEach(function (section) {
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
                var text = pre.querySelector('code').textContent.replace(/\s+#.*$/gm, '').trim();
                if (!navigator.clipboard) return;
                navigator.clipboard.writeText(text).then(function () {
                    btn.textContent = 'Copied';
                    btn.classList.add('done');
                    setTimeout(function () { btn.textContent = 'Copy'; btn.classList.remove('done'); }, 1400);
                }, function () { btn.textContent = 'Select and copy'; });
            });
            pre.appendChild(btn);
        });

        /* ---------- search ---------- */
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
                    var p = n.parentNode;
                    if (!n.nodeValue.trim() || p.closest('.anchor, .copy, pre, .decode, script')) return NodeFilter.FILTER_REJECT;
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
            // open any FAQ that holds a match
            [].forEach.call(section.querySelectorAll('details'), function (d) { if (d.querySelector('mark')) d.open = true; });
            return first;
        }
        var timer;
        input.addEventListener('input', function () {
            clearTimeout(timer);
            timer = setTimeout(runSearch, 90);
        });
        function runSearch() {
            var q = input.value.toLowerCase().trim();
            clearMarks();
            var count = 0;
            sections.forEach(function (section) {
                var hit = !q || section.textContent.toLowerCase().indexOf(q) > -1;
                section.hidden = !hit;
                if (hit) count++;
                var link = links.find(function (l) { return l.dataset.section === section.id; });
                if (link) link.parentElement.hidden = !hit;
                if (hit && q.length > 1) markIn(section, q);
            });
            [].forEach.call(document.querySelectorAll('.toc__group'), function (g) {
                g.hidden = ![].some.call(g.querySelectorAll('li'), function (li) { return !li.hidden; });
            });
            noResults.hidden = !(q && !count);
            status.textContent = q ? (count ? count + (count === 1 ? ' section matches' : ' sections match') : 'No matches') : '';
            onScroll();
        }
        input.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') {
                var first = document.querySelector('.content mark') || null;
                var target = first ? first.closest('.doc-section') : sections.find(function (s) { return !s.hidden; });
                if (target) {
                    if (sidebar.classList.contains('open')) setMenu(false);
                    (first || target).scrollIntoView({ block: first ? 'center' : 'start', behavior: reduce ? 'auto' : 'smooth' });
                }
            } else if (e.key === 'Escape') {
                if (input.value) { input.value = ''; runSearch(); } else input.blur();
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
            }
        });

        onScroll();
    });
})();
