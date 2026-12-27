/* Datariot opening animation (web).
 *
 * Inlined into the page by scripts/web-seo.cjs so it is on screen before the app
 * bundle arrives. It plays when someone opens the feed (once per browser session)
 * and when they sign in. The flat logo looks around while the app loads, blinks
 * the shutter, hops, its three sides light up as videos and slide into the feed.
 *
 * The logo is assets/logo-flat.svg: assets/logo-dark.png redrawn as clean vector.
 * The feed marks its covers with data-intro-card; nothing else in the app is touched.
 * The app talks to it through src/lib/webIntro.ts.
 */
(() => {
  const LOGO = {
    top: 'M134.9 229.4C102.9 212.3 102.0 182.8 133.0 163.8L352.2 29.4C377.7 13.8 405.6 13.0 432.0 27.2L680.0 160.6C706.1 174.7 707.4 211.3 682.3 227.2L465.7 364.4C446.1 376.8 413.5 378.0 393.1 367.1ZM174.2 208.9C161.5 202.2 161.2 190.6 173.3 183.0L366.7 63.2C385.8 51.3 398.8 50.9 418.6 61.6L634.9 178.1C654.3 188.6 654.7 200.5 636.0 212.3L459.3 323.1C435.1 338.2 418.7 338.8 393.5 325.4Z',
    right: 'M448.9 445.5C449.0 420.3 463.2 394.5 484.5 381.0L697.7 245.3C725.1 227.9 743.3 237.9 743.3 270.3L743.5 559.6C743.5 603.8 723.6 640.6 686.4 664.5L496.9 787.0C467.6 805.9 448.2 795.3 448.3 760.5Z',
    solid: 'M55.5 280.7C55.5 241.3 80.7 226.2 115.4 244.9L368.3 380.3C404.4 399.7 426.5 436.6 426.5 477.5L426.5 752.5C426.5 803.2 402.7 817.1 358.6 792.2L99.1 645.9C72.9 631.2 55.5 601.3 55.5 571.3Z',
    left: 'M55.5 437.0L55.5 280.7C55.5 241.3 80.7 226.2 115.4 244.9L368.3 380.3C404.4 399.7 426.5 436.6 426.5 477.5L426.5 752.5C426.5 803.2 402.7 817.1 358.6 792.2L204.0 703.0C218.7 692.7 233.5 682.7 248.2 672.0C262.9 661.2 281.6 652.3 292.2 638.5C302.9 624.8 309.2 606.8 312.0 589.5C314.8 572.2 312.9 552.2 309.2 534.5C305.5 516.8 298.7 499.8 289.9 483.2C281.1 466.7 269.8 448.7 256.4 435.1C242.9 421.6 226.0 409.2 209.3 401.9C192.7 394.5 173.7 389.6 156.5 391.0C139.3 392.4 123.0 402.4 106.2 410.1C89.5 417.7 72.7 428.0 56.0 437.0ZM95.5 292.9C95.5 288.0 99.1 285.8 103.4 288.2L144.3 310.0C148.7 312.3 152.1 318.3 151.9 323.2L151.1 343.5C150.9 348.4 147.2 350.5 142.9 348.1L103.4 326.4C99.0 324.0 95.5 318.0 95.5 313.1ZM313.2 408.9C313.1 403.9 316.6 401.8 321.0 404.2L372.6 432.6C377.0 435.0 380.5 441.0 380.5 446.0L380.5 465.8C380.5 470.8 376.9 472.9 372.6 470.6L321.4 443.0C317.1 440.6 313.5 434.6 313.4 429.7Z',
    barrel: 'M101.0 437.0C109.3 441.2 117.7 445.0 125.8 449.7C134.0 454.5 142.4 459.8 149.9 465.5C157.4 471.1 164.5 477.2 171.1 483.8C177.6 490.3 183.5 497.5 189.1 505.0C194.7 512.5 200.1 520.9 204.6 528.9C209.1 536.8 212.8 544.6 216.2 552.8C219.6 561.0 222.4 569.9 224.9 578.3C227.3 586.6 229.6 594.6 230.8 603.2C232.0 611.7 231.8 620.7 232.0 629.5C232.2 638.3 232.0 647.2 232.0 656.0C243.0 648.7 255.8 643.5 264.9 634.1C274.1 624.7 282.6 611.6 286.9 599.5C291.2 587.4 291.3 574.2 290.7 561.5C290.0 548.8 287.3 536.2 283.1 523.5C279.0 510.8 272.5 497.1 265.7 485.4C259.0 473.7 252.3 463.2 242.8 453.3C233.3 443.4 220.7 433.1 209.0 426.3C197.2 419.5 184.7 414.0 172.5 412.6C160.3 411.3 147.4 414.1 135.5 418.2C123.6 422.3 112.5 430.7 101.0 437.0Z',
    ringFull: 'M186.9 538.8A82.5 134.4 150.6 1 1 43.1 619.7A82.5 134.4 150.6 1 1 186.9 538.8Z',
    arc: 'M109.0 507.0C99.2 507.1 87.6 503.2 79.6 507.4C71.7 511.7 64.4 523.5 61.3 532.5C58.2 541.5 59.6 551.7 61.1 561.5C62.6 571.3 66.2 581.9 70.3 591.5C74.4 601.1 79.3 610.7 85.6 618.9C91.9 627.2 99.9 635.4 108.0 641.2C116.2 647.0 125.4 653.0 134.5 653.7C143.6 654.4 156.3 651.2 162.5 645.2C168.8 639.3 168.8 627.1 172.0 618.0C165.8 621.1 160.1 625.6 153.5 627.3C146.9 628.9 139.4 629.6 132.5 627.8C125.6 626.0 118.0 621.0 112.3 616.4C106.5 611.7 102.2 606.0 98.2 600.1C94.1 594.1 90.6 587.3 88.0 580.5C85.3 573.7 83.2 566.7 82.4 559.5C81.5 552.3 81.3 544.2 82.7 537.5C84.2 530.8 86.9 524.4 91.2 519.3C95.6 514.2 103.1 511.1 109.0 507.0Z',
    glint: 'M152.2 544.1A10.2 28.9 146.4 1 1 135.2 555.4A10.2 28.9 146.4 1 1 152.2 544.1Z',
    glass: [115.8, 579.5, 60.5, 101.4, 151.0],
  };
  const VW = 762, VH = 824;
  // sides of the logo as [origin, edge along the width, edge along the height]
  const SIDES = [[[55, 213], [371, 199], [0, 413]], [[448, 404], [296, -188], [0, 413]], [[77, 197], [315, -190], [351, 188]]];
  const LOOK = 240, GATE = 640, BLINK = 660, HOP = 820, LIGHT = 960, DEAL = 1330, STEP = 75, FLY = 560, FADE = 180;
  const KEY = 'datariot:intro', THEME = '@orvelis_theme_mode_v2', MAX_CARDS = 9;
  const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, mix = (a, b, k) => a + (b - a) * k, bump = k => Math.sin(clamp(k) * Math.PI);
  const span = (t, a, d) => clamp((t - a) / d), soft = k => k * k * (3 - 2 * k);
  const back = (k, s = 1.4) => 1 + (s + 1) * (k - 1) ** 3 + s * (k - 1) ** 2;
  // 2D affine matrices [a, b, c, d, e, f], as in CSS
  const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  const css = m => `matrix(${m.map(v => +v.toFixed(5)).join()})`;
  const store = (area, key, value) => {
    try { return value === undefined ? window[area].getItem(key) : window[area].setItem(key, value); } catch { return null; }
  };
  const onFeed = () => /^\/(\(tabs\)\/?)?$/.test(decodeURIComponent(location.pathname)) && !/[?&]section=/.test(location.search);
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ------------------------------------------------------------------ cards

  /** Covers of the feed that are really on screen, not of a screen kept underneath. */
  function findCards(root) {
    const w = innerWidth, h = innerHeight, found = [];
    for (const node of document.querySelectorAll('[data-intro-card]')) {
      const r = node.getBoundingClientRect(), top = Math.max(r.top, 0), bottom = Math.min(r.bottom, h);
      if (r.width < 40 || r.height < 40 || bottom - top < 24 || r.right < 0 || r.left > w) continue;
      const hits = document.elementsFromPoint(clamp((r.left + r.width / 2) / w) * (w - 1), (top + bottom) / 2);
      const hit = hits.find(e => !root.contains(e));
      if (hit && (node.contains(hit) || hits.some(e => e === node))) found.push({ node, rect: r });
      if (found.length === MAX_CARDS) break;
    }
    return found;
  }

  function mediaReady({ node }) {
    const video = node.querySelector('video'), image = node.querySelector('img');
    return video ? video.readyState >= 2 : !image || (image.complete && image.naturalWidth > 0);
  }

  /** A copy of the cover without its labels; a video becomes a still of its current frame. */
  function copyCover(node, W, H) {
    const box = document.createElement('div'), radius = getComputedStyle(node).borderTopLeftRadius;
    box.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;overflow:hidden;border-radius:${radius};background:#202a39;transform-origin:0 0;will-change:transform`;
    for (const child of node.children) {
      if (child.textContent.trim()) continue;
      const copy = child.cloneNode(true), from = child.querySelectorAll('video');
      copy.querySelectorAll('video').forEach((dead, i) => {
        const live = from[i], canvas = document.createElement('canvas'), vw = live.videoWidth, vh = live.videoHeight;
        canvas.width = W * 2; canvas.height = H * 2; canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
        if (live.readyState >= 2 && vw && vh) {
          const k = Math.max(canvas.width / vw, canvas.height / vh);
          try { canvas.getContext('2d').drawImage(live, (canvas.width - vw * k) / 2, (canvas.height - vh * k) / 2, vw * k, vh * k); } catch { /* keep the poster art behind it */ }
        }
        dead.replaceWith(canvas);
      });
      box.append(copy);
    }
    return { box, radius };
  }

  // ------------------------------------------------------------------ scene

  function build(fadeIn) {
    const dark = store('localStorage', THEME) === 'dark', bg = dark ? '#08090D' : '#FAFBFE', ink = dark ? '#dbe8f8' : '#28364c';
    const root = document.createElement('div');
    root.style.cssText = 'position:fixed;inset:0;z-index:2147483000;overflow:hidden;touch-action:none';
    root.setAttribute('role', 'status'); root.setAttribute('aria-label', 'Loading Datariot');
    const [gx, gy, rx, ry, rot] = LOGO.glass, p = (k, extra = '') => `<path fill-rule="evenodd" d="${LOGO[k]}" ${extra}/>`;
    const halo = `style="fill:${bg};stroke:${bg};stroke-width:40;stroke-linejoin:round"`;
    root.innerHTML = `<div style="position:absolute;inset:0;background:${bg}"></div>
      <svg aria-hidden="true" width="${VW}" height="${VH}" viewBox="0 0 ${VW} ${VH}" style="position:absolute;left:0;top:0;overflow:visible;transform-origin:0 0;will-change:transform;fill:${ink};stroke:none">
        <g data-p="top">${p('top')}</g><g data-p="right">${p('right')}</g><g data-p="left">${p('left')}</g><g data-p="solid">${p('solid')}</g>
        <g data-p="lens"><g data-p="barrel">${p('barrel')}</g>
          <g data-p="front">${p('ringFull', halo)}${p('ringFull')}
            <g transform="translate(${gx} ${gy}) rotate(${rot})"><g data-p="lid"><ellipse rx="${rx}" ry="${ry}" style="fill:${bg}"/></g></g>
            <g data-p="eye">${p('arc')}${p('glint')}</g></g></g></svg>
      <div aria-hidden="true" style="position:absolute;inset:0;overflow:hidden"></div>`;
    const [ground, svg, deck] = root.children, part = {};
    svg.querySelectorAll('[data-p]').forEach(e => { part[e.dataset.p] = e; });
    if (fadeIn) root.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' });
    return { root, ground, svg, deck, part, cards: [], gx: 0, gy: 0, w: innerWidth, h: innerHeight };
  }

  function addCards(S, found) {
    // cards slide in behind the bottom tab bar, not over it
    const bar = [...document.querySelectorAll('[role="tablist"]')].map(e => e.getBoundingClientRect())
      .find(r => r.width > S.w * .6 && r.top > S.h * .7 && r.bottom > S.h - 40);
    if (bar) S.deck.style.bottom = `${S.h - bar.top}px`;
    S.cards = found.map(({ node, rect }, i) => {
      const W = rect.width, H = rect.height, [q, u, v] = SIDES[i % 3], { box, radius } = copyCover(node, W, H);
      box.style.zIndex = 40 - i; box.style.visibility = 'hidden';
      S.deck.append(box);
      return { e: box, node, radius, i, W, H, from: [u[0] / W, u[1] / W, v[0] / H, v[1] / H, ...q], to: [1, 0, 0, 1, rect.left, rect.top] };
    });
  }

  /* the whole logo at time t: a hop with squash and stretch, and a tilt of the head */
  function body(S, t, x, y) {
    const s = Math.min(S.w * .52, S.h * .34, 280) / VW;
    const pop = mix(.88, 1, back(span(t, 0, 260), 2.2)), crouch = bump((t - HOP) / 170), air = span(t, HOP + 130, 420), land = bump((t - HOP - 540) / 190);
    let kick = 0; for (const c of S.cards) kick += bump((t - DEAL - c.i * STEP) / 130) * (c.i % 3 === 0 ? 1 : -1);
    const stretch = 1 - crouch * .13 + bump(air) * .06 - land * .08, k = s * pop, sx = k * (1 + (1 - stretch) * .8), sy = k * stretch;
    const a = (x * 7 + Math.sin(air * Math.PI * 2) * 7 + kick * 2.5) * Math.PI / 180, cx = VW / 2, cy = VH * .96;
    const X = S.w / 2 + x * 9, Y = S.h / 2 + VH * s * .43 + y * 4 - bump(air) * 46;
    return mul(mul([Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), X, Y], [sx, 0, 0, sy, 0, 0]), [1, 0, 0, 1, -cx, -cy]);
  }

  /** Draws time t of the timeline after `hold` ms of waiting. Returns true when it is over. */
  function draw(S, t, hold) {
    // x, y in -1..1: where the lens looks. Waiting: at the finger or cursor, otherwise around the room
    const on = soft(span(t, LOOK, 180)) * (1 - soft(span(t, HOP - 60, 160)));
    let tx = .55, ty = -.1;
    if (hold > 0) { const spots = [[1, -.5], [-.7, .8], [.9, .9], [0, -1], [-.8, -.4], [1, .1]]; [tx, ty] = S.eye || spots[Math.floor(hold / 620) % 6]; }
    S.gx = hold > 0 ? S.gx + (tx - S.gx) * .17 : tx; S.gy = hold > 0 ? S.gy + (ty - S.gy) * .17 : ty;
    const x = S.gx * on, y = S.gy * on, B = body(S, t, x, y), P = S.part, blinkAt = hold > 0 && t <= GATE ? bump((hold % 2100 - 1700) / 170) : 0;
    const blink = Math.max(bump((t - BLINK) / 170), blinkAt);
    S.svg.style.transform = css(B);
    P.barrel.setAttribute('transform', `translate(${x * 9} ${y * 8})`);
    P.front.setAttribute('transform', `translate(${x * 23} ${y * 20})`);
    const [gx, gy, , , rot] = LOGO.glass, shut = 1 - blink * .95;
    P.lid.setAttribute('transform', `scale(1 ${shut})`);
    P.eye.setAttribute('transform', `translate(${gx + x * 12} ${gy + y * 11}) rotate(${rot}) scale(1 ${shut}) rotate(${-rot}) translate(${-gx} ${-gy})`);
    // the lens pulls back into the body just before the sides light up, and its hole is filled
    const pull = 1 - soft(span(t, LIGHT - 70, 150));
    P.lens.setAttribute('transform', `translate(190 500) scale(${pull}) translate(-190 -500)`);
    P.solid.style.opacity = t < LIGHT + 240 ? soft(span(t, LIGHT - 60, 70)) : 0;
    ['left', 'right', 'top'].forEach((k, i) => { P[k].style.visibility = t >= (S.cards[i] ? LIGHT + i * 70 + 170 : DEAL + 80) ? 'hidden' : 'visible'; });

    for (const c of S.cards) {
      const start = DEAL + c.i * STEP, k = span(t, start, FLY), lit = soft(span(t, LIGHT + (c.i % 3) * 70, 170));
      let m = mul(k > 0 ? body(S, start, 0, 0) : B, c.from);
      if (k > 0) {
        const g = back(1 - (1 - k) ** 1.6, 1.1), arc = Math.max(0, g * (1 - g)) * 150;
        m = m.map((v, i) => mix(v, c.to[i], g));
        // out along its own side of the cube first, then home
        const out = [[-1, .35], [1, .35], [0, -1.2]][c.i % 3]; m[4] += out[0] * arc; m[5] += out[1] * arc;
        const z = 1 + Math.max(0, g * (1 - g)) * .3; m = mul(m, [z, 0, 0, z, -c.W * (z - 1) / 2, -c.H * (z - 1) / 2]);
        if (k === 1) m = c.to;
      }
      c.e.style.transform = css(m);
      c.e.style.clipPath = lit < 1 ? `inset(${50 * (1 - lit)}% 0 round ${c.radius})` : '';
      c.e.style.visibility = lit > 0 && (c.i < 3 || t >= DEAL + (c.i - 3) * STEP) ? 'visible' : 'hidden';
      if (k === 1) { c.node.setAttribute('data-intro-landed', ''); c.e.style.opacity = 1 - span(t, start + FLY, FADE); }   // the real card shows through
    }
    S.ground.style.opacity = 1 - soft(span(t, DEAL + 80, 420));
    return t >= DEAL + Math.max(0, S.cards.length - 1) * STEP + FLY + FADE;
  }

  // ------------------------------------------------------------------ player

  let current = null;

  /** @param waiting the caller decides when the feed may open (sign-in) */
  function start({ fadeIn = false, waiting = false } = {}) {
    if (current || still()) return;
    const S = build(fadeIn), born = performance.now();
    let t = 0, hold = 0, last = 0, frame = 0, polled = 0, previous = '', cardsAt = 0, appAt = 0, open = false, released = !waiting;
    // the covers stay hidden from the first moment, so nothing flashes under the logo
    const rule = document.createElement('style');
    rule.textContent = '[data-intro-card]:not([data-intro-landed]){opacity:0!important}';
    (document.head || document.documentElement).append(rule);
    document.body.append(S.root);
    const eye = e => { S.eye = [clamp(e.clientX / S.w) * 2 - 1, clamp(e.clientY / S.h) * 2.2 - 1.1]; };
    addEventListener('pointermove', eye); addEventListener('pointerdown', eye);

    const finish = () => {
      cancelAnimationFrame(frame); clearInterval(guard);
      removeEventListener('pointermove', eye); removeEventListener('pointerdown', eye); removeEventListener('resize', cancel);
      rule.remove(); S.root.remove(); if (current === self) current = null;
      document.querySelectorAll('[data-intro-landed]').forEach(e => e.removeAttribute('data-intro-landed'));
    };
    /** Leaves quietly: a wrong password, another page, or a feed that never came. */
    function cancel() {
      if (current !== self) return;
      cancelAnimationFrame(frame); current = null; rule.remove(); S.root.style.pointerEvents = 'none';
      const fade = S.root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: 'ease-out', fill: 'forwards' });
      fade.onfinish = fade.oncancel = finish;
      setTimeout(finish, 400);
    }
    const self = { release: () => { released = true; }, cancel };
    current = self;

    /** Is the feed there, laid out and with its pictures? */
    const look = now => {
      if (now - polled < 90) return;
      polled = now;
      if (!released) { if (now - born > 20000) cancel(); return; }
      if (!appAt && document.querySelector('#root')?.childElementCount) appAt = now;
      if (appAt && !onFeed() && now - appAt > 1500) { cancel(); return; }
      if ((appAt && now - appAt > 6000) || now - born > 25000) { cancel(); return; }
      const found = onFeed() ? findCards(S.root) : [], shape = found.map(c => [c.rect.left, c.rect.top, c.rect.width].map(Math.round).join()).join(';');
      if (found.length < 2) { previous = ''; return; }
      cardsAt = cardsAt || now;
      const settled = shape === previous; previous = shape;
      if (settled && (found.every(mediaReady) || now - cardsAt > 1500)) {
        addCards(S, found); open = true;
        addEventListener('resize', cancel);
      }
    };
    const tick = now => {
      const dt = Math.min(now - (last || now), 50); last = now;
      S.w = innerWidth; S.h = innerHeight;
      if (!open) look(now);
      if (current !== self) return;
      if (t + dt > GATE && !open) { t = GATE; hold += dt; } else t += dt;
      if (draw(S, t, hold)) finish(); else frame = requestAnimationFrame(tick);
    };
    // a safety net for the case where frames stop but the page goes on
    const guard = setInterval(() => { if (performance.now() - born > 40000 && document.visibilityState === 'visible') finish(); }, 5000);
    draw(S, 0, 0);
    frame = requestAnimationFrame(tick);
  }

  window.DatariotIntro = {
    start,
    /** The sign-in went through: open the feed as soon as it is there. */
    release: () => current?.release(),
    cancel: () => current?.cancel(),
    /** Play again on the next page load, for a sign-in that leaves the site and comes back. */
    playOnReturn: () => { store('sessionStorage', KEY, 'again'); },
  };

  if (onFeed() && store('sessionStorage', KEY) !== 'seen') {
    store('sessionStorage', KEY, 'seen');
    start();
  }
})();
