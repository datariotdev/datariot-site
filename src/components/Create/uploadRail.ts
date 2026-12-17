/**
 * The upload stage as a 3D scene: real Datariot clips (cut from the invite atlas) flow past in a
 * cover-flow rail, swiping one card at a time like the feed, and part around an empty screen in the
 * middle — the slot the creator's clip will take. The slot is a dark screen with a slow scan line;
 * while a file is dragged over it the scan speeds up and the screen warms to ice.
 *
 * Same card language as the invite helix: pixel-notched corners, a thin edge, a progress line per clip.
 * Plain WebGL, no packages. Paused while the tab is hidden; held still under prefers-reduced-motion.
 */
export type RailTheme = { bg: [number, number, number]; back: [number, number, number]; edge: [number, number, number]; edgeMix: number };

export const hexToRgb = (hex: string): [number, number, number] => {
    const n = parseInt(hex.replace('#', ''), 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

const VERT = `
    attribute vec2 aCorner;
    uniform mat4 uMVP;
    uniform vec2 uSize;
    varying vec2 vUv;
    void main() {
        vUv = aCorner + 0.5;
        gl_Position = uMVP * vec4(aCorner.x * uSize.x, aCorner.y * uSize.y, 0.0, 1.0);
    }`;

const FRAG = `
    precision mediump float;
    varying vec2 vUv;
    uniform sampler2D uAtlas;
    uniform float uIndex, uCount, uLoaded, uShade, uProgress, uEdgeMix, uSlot, uActive, uTime;
    uniform vec2 uNotch;
    uniform vec3 uBg, uBack, uEdge;
    void main() {
        vec2 c = min(vUv, 1.0 - vUv);
        if (c.x < uNotch.x && c.y < uNotch.y) discard;               // pixel notch
        vec3 ice = vec3(0.851, 0.894, 1.0);
        vec3 col;
        float edgeMix = uEdgeMix;
        vec3 edge = uEdge;
        if (uSlot > 0.5) {
            // the empty screen: near-black glass, a faint measuring grid and a scan line
            col = mix(vec3(0.035, 0.045, 0.068), vec3(0.10, 0.14, 0.22), uActive);
            float lx = step(0.982, fract(vUv.x * 6.0));
            float ly = step(0.990, fract(vUv.y * 11.0));
            col = mix(col, ice, (0.05 + 0.05 * uActive) * max(lx, ly));
            float y = 1.0 - fract(uTime * (0.18 + 0.5 * uActive));
            float d = vUv.y - y;
            col = mix(col, ice, (0.22 + 0.3 * uActive) * exp(-d * d * 6000.0) + (0.04 + 0.08 * uActive) * exp(-max(d, 0.0) * 22.0) * step(0.0, d));
            edge = ice;
            edgeMix = 0.12 + 0.6 * uActive;
        } else {
            col = uLoaded > 0.5 ? texture2D(uAtlas, vec2((uIndex + clamp(vUv.x, 0.002, 0.998)) / uCount, 1.0 - vUv.y)).rgb : uBack;
            if (vUv.y > 0.016 && vUv.y < 0.024 && vUv.x > 0.05 && vUv.x < 0.05 + 0.9 * uProgress) col = uEdge;
        }
        if (c.x < uNotch.x * 0.3 || c.y < uNotch.y * 0.3) col = mix(col, edge, edgeMix);
        // fade by transparency, not by painting the page colour: the page shows through untouched
        float alpha = 1.0 - uShade;
        if (alpha < 0.02) discard;
        gl_FragColor = vec4(col * alpha, alpha);
    }`;

type M4 = number[];
const mul = (a: M4, b: M4): M4 => {
    const o = new Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
        o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
};
const persp = (fovy: number, aspect: number, n: number, f: number): M4 => {
    const t = 1 / Math.tan(fovy / 2), nf = 1 / (n - f);
    return [t / aspect, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0];
};
const trans = (x: number, y: number, z: number): M4 => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
const rotY = (a: number): M4 => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
const scale = (k: number): M4 => [k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, 0, 0, 0, 1];
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const easeOut = (x: number) => 1 - Math.pow(1 - x, 4);

/** Card proportions of the atlas (280 × 544 per clip). */
export const CARD_ASPECT = 0.515;
const FOVY = 34 * Math.PI / 180;
const SLOT_Z = 0.9;

export type RailOptions = {
    atlas: string;
    count: number;
    still?: boolean;
    /** Share of the canvas height the slot takes; the page lays its button over exactly that box. */
    slotFill: number;
    /** Read every frame: true while a file is dragged over the stage. */
    active: () => boolean;
};

export function startUploadRail(canvas: HTMLCanvasElement, theme: RailTheme, o: RailOptions) {
    let gl: WebGLRenderingContext | null = null;
    try { gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, depth: true, powerPreference: 'low-power' }); } catch { gl = null; }
    if (!gl) return () => {};
    const G = gl;
    const compile = (type: number, src: string) => { const s = G.createShader(type)!; G.shaderSource(s, src); G.compileShader(s); return G.getShaderParameter(s, G.COMPILE_STATUS) ? s : null; };
    const vs = compile(G.VERTEX_SHADER, VERT), fs = compile(G.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return () => {};
    const prog = G.createProgram()!;
    G.attachShader(prog, vs); G.attachShader(prog, fs); G.linkProgram(prog);
    if (!G.getProgramParameter(prog, G.LINK_STATUS)) return () => {};
    // eslint-disable-next-line react-hooks/rules-of-hooks -- WebGL useProgram, not a React hook
    G.useProgram(prog);
    const u = Object.fromEntries(['uMVP', 'uSize', 'uAtlas', 'uIndex', 'uCount', 'uLoaded', 'uShade', 'uProgress', 'uEdgeMix', 'uNotch', 'uBg', 'uBack', 'uEdge', 'uSlot', 'uActive', 'uTime']
        .map(n => [n, G.getUniformLocation(prog, n)])) as Record<string, WebGLUniformLocation | null>;

    G.bindBuffer(G.ARRAY_BUFFER, G.createBuffer());
    G.bufferData(G.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), G.STATIC_DRAW);
    const aCorner = G.getAttribLocation(prog, 'aCorner');
    G.enableVertexAttribArray(aCorner);
    G.vertexAttribPointer(aCorner, 2, G.FLOAT, false, 0, 0);
    G.enable(G.DEPTH_TEST);
    G.enable(G.CULL_FACE);
    G.cullFace(G.BACK);
    G.enable(G.BLEND);
    G.blendFunc(G.ONE, G.ONE_MINUS_SRC_ALPHA);
    // transparent canvas: the page shows through, so no seam where browsers colour-manage WebGL differently
    G.clearColor(0, 0, 0, 0);
    G.uniform3fv(u.uBg, theme.bg); G.uniform3fv(u.uBack, theme.back); G.uniform3fv(u.uEdge, theme.edge);
    G.uniform1f(u.uCount, o.count); G.uniform1i(u.uAtlas, 0);

    let loaded = false;
    const tex = G.createTexture();
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
        G.bindTexture(G.TEXTURE_2D, tex);
        G.texParameteri(G.TEXTURE_2D, G.TEXTURE_MIN_FILTER, G.LINEAR);
        G.texParameteri(G.TEXTURE_2D, G.TEXTURE_MAG_FILTER, G.LINEAR);
        G.texParameteri(G.TEXTURE_2D, G.TEXTURE_WRAP_S, G.CLAMP_TO_EDGE);
        G.texParameteri(G.TEXTURE_2D, G.TEXTURE_WRAP_T, G.CLAMP_TO_EDGE);
        try { G.texImage2D(G.TEXTURE_2D, 0, G.RGB, G.RGB, G.UNSIGNED_BYTE, img); loaded = true; } catch { loaded = false; }
        if (o.still) draw(0);
    };
    img.src = o.atlas;

    let w = 0, h = 0;
    const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        w = canvas.clientWidth; h = canvas.clientHeight;
        const cw = Math.max(1, Math.round(w * dpr)), ch = Math.max(1, Math.round(h * dpr));
        if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; G.viewport(0, 0, cw, ch); }
    };

    // rail geometry, in card heights
    const GAP = 0.4, BEAT = 2.4, SWIPE = 0.9;
    let glow = 0;
    const draw = (t: number) => {
        resize();
        const aspect = w / Math.max(1, h);
        // put the camera so the slot fills exactly `slotFill` of the canvas height
        const D = SLOT_Z + 1 / (o.slotFill * 2 * Math.tan(FOVY / 2));
        const P = persp(FOVY, aspect, 0.1, D + 10);
        const V = trans(0, 0, -D);
        glow += ((o.active() ? 1 : 0) - glow) * 0.18;
        G.uniform1f(u.uTime, t);
        G.uniform1f(u.uActive, glow);
        G.uniform2f(u.uSize, CARD_ASPECT, 1);
        G.uniform2f(u.uNotch, 0.045, 0.045 * CARD_ASPECT);
        G.uniform1f(u.uLoaded, loaded ? 1 : 0);
        if (loaded) { G.activeTexture(G.TEXTURE0); G.bindTexture(G.TEXTURE_2D, tex); }
        G.clear(G.COLOR_BUFFER_BIT | G.DEPTH_BUFFER_BIT);

        // the rail swipes one clip left every BEAT seconds, like the feed moving on
        const k = Math.floor(t / BEAT), f = (t / BEAT) % 1;
        const shift = o.still ? 0.5 : k + easeOut(Math.min(1, (f * BEAT) / SWIPE));
        const reach = Math.tan(FOVY / 2) * aspect * D + 1;    // half-width of the view, with margin
        const n = Math.ceil(reach / GAP) + 2;
        G.uniform1f(u.uSlot, 0);
        G.uniform1f(u.uEdgeMix, theme.edgeMix);
        for (let j = Math.floor(shift) - n; j <= Math.floor(shift) + n; j++) {
            const x = (j - shift) * GAP;
            // cards part around the slot and slip behind it as they pass the middle
            const px = x * (1 + 0.8 * Math.exp(-x * x * 1.6));
            const pz = -0.12 - 0.6 * Math.exp(-x * x * 1.2);
            const ry = -Math.tanh(x * 1.8) * 0.8;
            const M = mul(V, mul(trans(px, 0, pz), rotY(ry)));
            G.uniformMatrix4fv(u.uMVP, false, new Float32Array(mul(P, M)));
            const edgeFade = smooth(reach - 1.9, reach - 0.6, Math.abs(px));
            G.uniform1f(u.uShade, Math.min(1, 0.04 + edgeFade + 0.25 * Math.exp(-x * x * 3)));
            G.uniform1f(u.uIndex, ((j % o.count) + o.count) % o.count);
            G.uniform1f(u.uProgress, ((t + j * 1.7) / 9) % 1);
            G.drawArrays(G.TRIANGLE_STRIP, 0, 4);
        }

        // the empty slot, square to the camera so the page's button lines up with it
        G.uniform1f(u.uSlot, 1);
        G.uniform1f(u.uShade, 0);
        G.uniformMatrix4fv(u.uMVP, false, new Float32Array(mul(P, mul(V, mul(trans(0, 0, SLOT_Z), scale(1))))));
        G.drawArrays(G.TRIANGLE_STRIP, 0, 4);
    };

    let raf = 0, stopped = false, last = 0;
    const tick = (ms: number) => {
        if (stopped) return;
        raf = requestAnimationFrame(tick);
        if (document.hidden || ms - last < 30) return;
        last = ms;
        draw(o.still ? 0 : ms / 1000);
    };
    const onResize = () => { if (o.still) draw(0); };
    window.addEventListener('resize', onResize);
    if (o.still) { draw(0); raf = requestAnimationFrame(tick); } else raf = requestAnimationFrame(tick);
    return () => { stopped = true; cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); img.onload = null; };
}
