/* Hero headline: extruded 3D letters that sway in a wave.
   Markup: <span class="hx-3d" data-depth="12">Sharper minds.</span>
   Without JS the plain text stays; screen readers always get the plain text. */
(function () {
    function build(el) {
        if (el.dataset.built) return;
        var text = el.textContent.trim();
        var depth = parseInt(el.dataset.depth || '12', 10);
        el.textContent = '';
        var sr = document.createElement('span');
        sr.className = 'hx-3d__sr';
        sr.textContent = text;
        el.appendChild(sr);
        var vis = document.createElement('span');
        vis.className = 'hx-3d__vis';
        vis.setAttribute('aria-hidden', 'true');
        var i = 0;
        text.split(' ').forEach(function (word, w) {
            if (w > 0) vis.appendChild(document.createTextNode(' '));
            var wEl = document.createElement('span');
            wEl.className = 'hx-3d__word';
            Array.prototype.forEach.call(word, function (ch) {
                var c = document.createElement('span');
                c.className = 'hx-3d__ch';
                c.style.setProperty('--i', i++);
                for (var k = depth; k >= 1; k--) {
                    var l = document.createElement('span');
                    l.className = 'hx-3d__layer';
                    l.style.setProperty('--z', k);
                    l.style.setProperty('--t', (k / depth).toFixed(3));
                    l.textContent = ch;
                    c.appendChild(l);
                }
                var f = document.createElement('span');
                f.className = 'hx-3d__face';
                f.textContent = ch;
                c.appendChild(f);
                wEl.appendChild(c);
            });
            vis.appendChild(wEl);
        });
        el.appendChild(vis);
        el.dataset.built = '1';
    }
    function init() { document.querySelectorAll('.hx-3d').forEach(build); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
