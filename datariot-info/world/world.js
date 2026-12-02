(() => {
  const section = document.querySelector('.world-feed');
  if (!section) return;

  const dialog = section.querySelector('dialog');
  const media = dialog.querySelector('.world-media');
  const post = dialog.querySelector('.world-open-post');
  const title = dialog.querySelector('h3');
  section.querySelectorAll('.world-reel').forEach(link => {
    link.addEventListener('click', event => {
      const src = link.dataset.video;
      if (!src || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !dialog.showModal) return;
      event.preventDefault();
      title.textContent = link.dataset.title;
      post.href = link.href;
      dialog.showModal();
      const video = document.createElement('video');
      video.controls = true;
      video.playsInline = true;
      const img = link.querySelector('img');
      video.poster = link.dataset.poster || (img ? img.src : '');
      video.src = src;
      media.replaceChildren(video);
      video.play().catch(() => { }); // Native controls remain available.
    });
  });
  dialog.querySelector('button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    const video = media.querySelector('video');
    if (video) {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
    media.replaceChildren();
  });

  // Orthographic projection of the Blue Marble day map. Precompute the visible
  // hemisphere once. Turning it only shifts the longitude sampled per pixel.
  const globe = section.querySelector('.world-earth');
  const canvas = globe.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  let texture, columns, rows, light, rim, pixels, width;
  let rotation = +globe.getAttribute('aria-valuenow') || 33;
  let pending = false;
  const map = new Image();
  map.onload = () => {
    const buffer = document.createElement('canvas');
    width = buffer.width = map.width;
    buffer.height = map.height;
    const source = buffer.getContext('2d');
    source.drawImage(map, 0, 0);
    texture = source.getImageData(0, 0, width, map.height).data;
    const n = Math.min(640, Math.ceil(globe.clientWidth * (window.devicePixelRatio || 1)));
    canvas.width = canvas.height = n;
    pixels = ctx.createImageData(n, n);
    columns = new Int32Array(n * n);
    rows = new Int32Array(n * n);
    light = new Float32Array(n * n);
    rim = new Float32Array(n * n);
    const tilt = 19 * Math.PI / 180;
    for (let i = 0; i < columns.length; i++) {
      const x = ((i % n + .5) / n - .5) * 2;
      const y = (.5 - (Math.floor(i / n) + .5) / n) * 2;
      const radius = Math.hypot(x, y);
      if (radius >= 1) continue;
      const z = Math.sqrt(1 - radius * radius);
      const lng = Math.atan2(x, z * Math.cos(tilt) - y * Math.sin(tilt));
      const lat = Math.asin(y * Math.cos(tilt) + z * Math.sin(tilt));
      columns[i] = Math.floor((.5 + lng / (2 * Math.PI)) * width);
      rows[i] = Math.floor((.5 - lat / Math.PI) * (map.height - 1)) * width;
      light[i] = .46 + .54 * Math.max(0, -.44 * x + .4 * y + .8 * z);
      rim[i] = (1 - z) ** 4;
      pixels.data[i * 4 + 3] = 255 * Math.min(1, (1 - radius) * n);
    }
    draw();
  };
  function draw() {
    pending = false;
    const offset = Math.round(rotation * width / 360);
    const dest = pixels.data;
    for (let i = 0; i < columns.length; i++) {
      if (!dest[i * 4 + 3]) continue;
      const j = 4 * (rows[i] + (columns[i] + offset) % width);
      dest[4 * i] = texture[j] * light[i] + rim[i] * 43;
      dest[4 * i + 1] = texture[j + 1] * light[i] + rim[i] * 75;
      dest[4 * i + 2] = texture[j + 2] * light[i] + rim[i] * 108;
    }
    ctx.putImageData(pixels, 0, 0);
  }
  function turn(degrees) {
    rotation = ((degrees % 360) + 360) % 360;
    globe.setAttribute('aria-valuenow', Math.round(rotation));
    place();
    if (!map.src) map.src = globe.dataset.map;
    if (texture && !pending) {
      pending = true;
      requestAnimationFrame(draw);
    }
  }
  let drag;
  globe.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    touched = performance.now();
    if (stop !== 0) go(0, true);
    drag = { x: event.clientX, rotation };
    globe.setPointerCapture(event.pointerId);
  });
  globe.addEventListener('pointermove', event => {
    if (drag && event.isPrimary) turn(drag.rotation - (event.clientX - drag.x) * 150 / globe.clientWidth);
  });
  globe.addEventListener('lostpointercapture', () => { drag = null; });
  globe.addEventListener('keydown', event => {
    const step = { ArrowLeft: -15, ArrowRight: 15, ArrowUp: 15, ArrowDown: -15 }[event.key];
    if (!step && event.key !== 'Home' && event.key !== 'End') return;
    event.preventDefault();
    touched = performance.now();
    turn(step ? rotation + step : event.key === 'Home' ? 0 : 359);
  });

  // Pins: forward projection of the same orthographic view the canvas draws
  // (map longitude = view longitude + rotation).
  const T = 19 * Math.PI / 180;
  const pins = [...section.querySelectorAll('.wf2-pin')].map(el => ({
    el, lat: +el.dataset.lat * Math.PI / 180, lng: +el.dataset.lng
  }));
  function place() {
    const size = globe.clientWidth;
    pins.forEach(p => {
      const a = ((((p.lng - rotation) % 360) + 540) % 360 - 180) * Math.PI / 180;
      const X = Math.cos(p.lat) * Math.sin(a);
      const Y = Math.sin(p.lat);
      const Z = Math.cos(p.lat) * Math.cos(a);
      const y = Y * Math.cos(T) - Z * Math.sin(T);
      const z = Y * Math.sin(T) + Z * Math.cos(T);
      p.el.style.transform = `translate(${((X + 1) / 2 * size).toFixed(1)}px, ${((1 - y) / 2 * size).toFixed(1)}px)`;
      p.el.style.setProperty('--vis', Math.max(0, Math.min(1, (z - .08) / .22)).toFixed(3));
    });
  }

  // ---- The tour: Earth -> Kilauea -> leaving Earth -> Pillars of Creation -> Earth.
  const stage = section.querySelector('.wf2-stage');
  const tourRows = [...section.querySelectorAll('.wf-row[data-stop]')];
  const dots = [...section.querySelectorAll('.wf3-dots [data-go]')];
  const panel = section.querySelector('.wf3-panel');
  const pVideo = panel.querySelector('video');
  const pSmall = panel.querySelector('small');
  const pStrong = panel.querySelector('strong');
  const watch = panel.querySelector('.wf3-watch');
  const placeEl = section.querySelector('.wf3-place span');
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HOLD = [4200, 9000, 8000, 9000];
  const HAWAII = 360 - 155.29;            // rotation that centres Kilauea
  let stop = -1, timer = 0, tween = 0, inView = false, touched = 0, spinRaf = 0, last = 0, started = false;

  function tweenTo(target, ms) {
    cancelAnimationFrame(tween);
    const from = rotation;
    let delta = ((target - from) % 360 + 540) % 360 - 180;
    if (reduce) { turn(target); return; }
    const t0 = performance.now();
    const step = now => {
      const k = Math.min(1, (now - t0) / ms);
      const e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      turn(from + delta * e);
      if (k < 1) tween = requestAnimationFrame(step);
    };
    tween = requestAnimationFrame(step);
  }

  function showPanel(row) {
    panel.classList.remove('is-on');
    pVideo.pause();
    if (!row) return;
    setTimeout(() => {
      if (stop !== +row.dataset.stop) return;
      pVideo.poster = row.dataset.poster;
      if (pVideo.dataset.src !== row.dataset.video) {
        pVideo.dataset.src = row.dataset.video;
        pVideo.src = row.dataset.video;
      }
      pSmall.textContent = row.dataset.place.split(' · ')[0] + ' · ' + row.dataset.dur;
      pStrong.textContent = row.dataset.short;
      watch.href = row.href;
      watch.dataset.video = row.dataset.video;
      watch.dataset.title = row.dataset.title;
      watch.dataset.poster = row.dataset.poster;
      watch.setAttribute('aria-label', 'Watch ' + row.dataset.title + ', ' + row.dataset.dur);
      panel.classList.add('is-on');
      if (!reduce && inView) { const p = pVideo.play(); if (p && p.catch) p.catch(() => { }); }
    }, reduce ? 0 : (stop === 1 ? 1500 : 1100));
  }

  function go(n, manual) {
    stop = n;
    clearTimeout(timer);
    stage.dataset.stop = n;
    tourRows.forEach(r => r.classList.toggle('is-active', +r.dataset.stop === n));
    dots.forEach(d => d.setAttribute('aria-pressed', String(+d.dataset.go === n)));
    section.style.setProperty('--hold', HOLD[n] + 'ms');
    const row = tourRows.find(r => +r.dataset.stop === n);
    placeEl.textContent = row ? row.dataset.place : 'Earth · drag to spin';
    if (n === 1) tweenTo(HAWAII, 1400);
    showPanel(row);
    if (!reduce && !manual) timer = setTimeout(() => { if (inView) go((n + 1) % 4); }, HOLD[n]);
    if (manual && !reduce) timer = setTimeout(() => { if (inView) go((n + 1) % 4); }, HOLD[n] + 6000);
  }

  tourRows.forEach(r => r.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    go(+r.dataset.stop, true);
  }));
  dots.forEach(d => d.addEventListener('click', () => go(+d.dataset.go, true)));

  // Slow spin while at the overview; drag pauses it.
  function spin(now) {
    spinRaf = 0;
    if (!inView) return;
    const dt = Math.min(.05, (now - (last || now)) / 1000);
    last = now;
    if (stop === 0 && !drag && now - touched > 2500) turn(rotation - dt * 9);
    spinRaf = requestAnimationFrame(spin);
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      inView = entries[0].isIntersecting;
      if (inView) {
        turn(rotation);
        if (!started) { started = true; go(0); }
        else if (!reduce) { clearTimeout(timer); timer = setTimeout(() => go((stop + 1) % 4), 1500); }
        if (stop > 0 && !reduce) { const p = pVideo.play(); if (p && p.catch) p.catch(() => { }); }
        if (!reduce && !spinRaf) { last = 0; spinRaf = requestAnimationFrame(spin); }
      } else {
        clearTimeout(timer);
        pVideo.pause();
      }
    }, { threshold: .25 }).observe(stage);
  } else { turn(rotation); go(0); }
  window.addEventListener('resize', place);
})();
