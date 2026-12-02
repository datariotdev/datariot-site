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
      video.poster = link.querySelector('img').src;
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

  // Clips pinned where they happened. Forward projection of the same
  // orthographic view the canvas draws: map longitude = view longitude + rotation.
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
      const vis = Math.max(0, Math.min(1, (z - .08) / .22));
      p.el.style.transform = `translate(${((X + 1) / 2 * size).toFixed(1)}px, ${((1 - y) / 2 * size).toFixed(1)}px)`;
      p.el.style.setProperty('--vis', vis.toFixed(3));
      p.el.classList.toggle('is-front', vis > .5);
      p.el.classList.toggle('is-flip', X > .12);
      p.el.tabIndex = vis > .5 ? 0 : -1;
    });
  }

  // A clip from beyond Earth rides an orbit around the globe.
  const stage = section.querySelector('.wf2-stage');
  const sat = section.querySelector('.wf2-sat');
  let orbit = Math.PI * .35;
  function fly() {
    if (!sat || !stage) return;
    const g = globe.getBoundingClientRect(), st = stage.getBoundingClientRect();
    const cx = g.left - st.left + g.width / 2, cy = g.top - st.top + g.height / 2;
    // Narrow screens get a near-polar orbit so the card never leaves the stage.
    const narrow = st.width < 560;
    const tiltDeg = narrow ? -66 : -14;
    const TILT = tiltDeg * Math.PI / 180;
    const half = (sat.offsetWidth || 200) / 2;
    const R = narrow ? g.width * .58 : Math.max(g.width * .56, Math.min(g.width * .74, cx - half - 6, st.width - cx - half - 6));
    stage.style.setProperty('--orbit-tilt', tiltDeg + 'deg');
    const r = R * .27;
    stage.style.setProperty('--orbit-w', (R * 2).toFixed(1) + 'px');
    const x = R * Math.cos(orbit), y = r * Math.sin(orbit);
    const px = cx + x * Math.cos(TILT) - y * Math.sin(TILT);
    const py = cy + x * Math.sin(TILT) + y * Math.cos(TILT);
    const front = Math.sin(orbit);
    const k = (front + 1) / 2;
    sat.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) translate(-50%, -50%) scale(${(.78 + .22 * k).toFixed(3)})`;
    sat.style.opacity = (.35 + .65 * k).toFixed(3);
    sat.style.zIndex = front > 0 ? 4 : 1;
    sat.classList.toggle('is-front', front > -.15);
    sat.tabIndex = front > -.15 ? 0 : -1;
  }

  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let touched = 0, inView = false, last = 0, raf = 0;
  function loop(now) {
    raf = 0;
    if (!inView) return;
    const dt = Math.min(.05, (now - (last || now)) / 1000);
    last = now;
    if (!drag && now - touched > 2500) turn(rotation - dt * 7);
    if (!sat || !sat.matches(':hover, :focus-visible')) orbit += dt * (Math.PI * 2 / 34);
    fly();
    raf = requestAnimationFrame(loop);
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      inView = entries[0].isIntersecting;
      if (inView) {
        turn(rotation);
        fly();
        if (!reduce && !raf) { last = 0; raf = requestAnimationFrame(loop); }
      }
    }, { rootMargin: '100px' }).observe(stage || globe);
  } else { turn(rotation); fly(); }
  window.addEventListener('resize', () => { place(); fly(); });
})();

