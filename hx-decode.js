/* Hero headline: the plate grows in pixel steps, then the letters decode out of pixel noise.
   Markup: <span class="hx-decode">Sharper minds.</span>
   Without JS (or with reduced motion) the final text and plate show as they are. */
(function () {
    var NOISE = '█▓▒░▚▞▙▟#%&*+=/<>01';
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function prepare(el) {
        var text = el.textContent;
        el.textContent = '';
        var sr = document.createElement('span');
        sr.className = 'hx-decode__sr';
        sr.textContent = text;
        el.appendChild(sr);
        var vis = document.createElement('span');
        vis.setAttribute('aria-hidden', 'true');
        el.appendChild(vis);
        var chars = [];
        Array.prototype.forEach.call(text, function (ch) {
            if (ch === ' ') { vis.appendChild(document.createTextNode(' ')); return; }
            var c = document.createElement('span');
            c.className = 'hx-decode__c';
            c.textContent = ch;
            vis.appendChild(c);
            chars.push({ el: c, ch: ch });
        });
        el.classList.add('is-armed');
        return chars;
    }

    function play(el, chars) {
        if (el._playing) return;
        el._playing = true;
        el.classList.remove('is-playing');
        void el.offsetWidth;
        el.classList.add('is-playing');
        var start = performance.now();
        var plan = chars.map(function (c, i) { return 260 + i * 48 + Math.random() * 220; });
        var last = 0;
        function frame(now) {
            var t = now - start, done = true, tick = now - last > 55;
            chars.forEach(function (c, i) {
                if (t >= plan[i]) {
                    if (c.el.textContent !== c.ch) { c.el.textContent = c.ch; c.el.classList.remove('is-noise'); }
                } else {
                    done = false;
                    if (t > 120 && tick) { c.el.textContent = NOISE[(Math.random() * NOISE.length) | 0]; c.el.classList.add('is-noise'); }
                    else if (t <= 120) c.el.style.visibility = 'hidden';
                    if (t > 120) c.el.style.visibility = '';
                }
            });
            if (tick) last = now;
            if (!done) requestAnimationFrame(frame);
            else el._playing = false;
        }
        requestAnimationFrame(frame);
    }

    // Lock every glyph's width once the real font is in, so the noise never shifts the line.
    function lock(chars) { chars.forEach(function (c) { c.el.style.width = c.el.getBoundingClientRect().width + 'px'; }); }

    function arm() {
        if (reduce) return;
        document.querySelectorAll('.hx-decode').forEach(function (el) { el._chars = prepare(el); });
        var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
        ready.then(start);
    }

    function start() {
        document.querySelectorAll('.hx-decode.is-armed').forEach(function (el) {
            var chars = el._chars;
            lock(chars);
            var io = new IntersectionObserver(function (entries) {
                if (entries[0].isIntersecting) { play(el, chars); io.disconnect(); }
            }, { threshold: 0.4 });
            io.observe(el);
            el.addEventListener('mouseenter', function () { play(el, chars); });
        });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arm);
    else arm();
})();
