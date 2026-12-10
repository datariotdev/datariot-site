/**
 * The feed as a 3D object: real Datariot clips (vertical cards cut from one atlas image) wound into an
 * endless helix. Every couple of seconds the whole spiral swipes up by one clip, the way the feed does,
 * with a quick ease and a pause. Cards carry the landing's pixel-notched corners and a thin ice edge;
 * each one's progress line keeps playing. Cards that turn away show a plain back; the spiral melts into
 * the page at its top and bottom.
 *
 * Plain WebGL, no packages. Capped at 30 frames a second when WebGL runs in software, paused while the
 * tab is hidden, held still under prefers-reduced-motion.
 */
export type HelixTheme = { bg: [number, number, number]; back: [number, number, number]; edge: [number, number, number]; edgeMix: number };

export const HELIX_DARK: HelixTheme = { bg: [0.027, 0.031, 0.047], back: [0.090, 0.102, 0.133], edge: [0.855, 0.902, 0.969], edgeMix: 0.45 };
export const HELIX_LIGHT: HelixTheme = { bg: [0.969, 0.976, 0.988], back: [0.863, 0.894, 0.941], edge: [0.027, 0.031, 0.047], edgeMix: 0.55 };

const VERT = `
    attribute vec2 aCorner;
    uniform mat4 uMVP;
    uniform vec2 uSize;
    uniform vec2 uOffset;
    varying vec2 vUv;
    void main() {
        vUv = aCorner + 0.5;
        gl_Position = uMVP * vec4(aCorner.x * uSize.x, aCorner.y * uSize.y, 0.0, 1.0);
        gl_Position.xy += uOffset * gl_Position.w;   // slide the whole picture to its spot on screen
    }`;

const FRAG = `
    precision mediump float;
    varying vec2 vUv;
    uniform sampler2D uAtlas;
    uniform float uIndex, uCount, uLoaded, uShade, uProgress, uEdgeMix;
    uniform vec2 uNotch;                 // corner notch and edge width, in uv
    uniform vec3 uBg, uBack, uEdge;
    void main() {
        vec2 c = min(vUv, 1.0 - vUv);
        if (c.x < uNotch.x && c.y < uNotch.y) discard;          // the landing's pixel notch
        vec3 col;
        if (gl_FrontFacing) {
            col = uLoaded > 0.5 ? texture2D(uAtlas, vec2((uIndex + clamp(vUv.x, 0.002, 0.998)) / uCount, 1.0 - vUv.y)).rgb : uBack;
            // the clip keeps playing: an ice progress line along the bottom
            if (vUv.y > 0.016 && vUv.y < 0.024 && vUv.x > 0.05 && vUv.x < 0.05 + 0.9 * uProgress) col = uEdge;
        } else {
            col = mix(uBack, uBg, 0.45);                          // backs stay quiet
        }
        if (c.x < uNotch.x * 0.3 || c.y < uNotch.y * 0.3) col = mix(col, uEdge, gl_FrontFacing ? uEdgeMix : uEdgeMix * 0.3);
        gl_FragColor = vec4(mix(col, uBg, uShade), 1.0);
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
const rotX = (a: number): M4 => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
const rotZ = (a: number): M4 => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
const scale = (k: number): M4 => [k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, 0, 0, 0, 1];
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const easeOut = (x: number) => 1 - Math.pow(1 - x, 4);

export type HelixOptions = {
    atlas: string;          // URL of the clip atlas: `count` cards side by side
    count: number;
    still?: boolean;
    center?: [number, number];   // where the spiral's axis sits, as fractions of the canvas
    fill?: number;               // how much of the canvas height the spiral spans
    layout?: () => { center: [number, number]; fill: number };   // read every frame, for a stage that moves (keyboard, resize)
    onFocus?: (index: number) => void;                           // the clip now front and centre
};

export function startClipHelix(canvas: HTMLCanvasElement, theme: HelixTheme, o: HelixOptions) {
    let gl: WebGLRenderingContext | null = null;
    try { gl = canvas.getContext('webgl', { alpha: false, antialias: true, depth: true, powerPreference: 'low-power' }); } catch { gl = null; }
    if (!gl) return () => {};
    const G = gl;
    const compile = (type: number, src: string) => { const s = G.createShader(type)!; G.shaderSource(s, src); G.compileShader(s); return G.getShaderParameter(s, G.COMPILE_STATUS) ? s : null; };
    const vs = compile(G.VERTEX_SHADER, VERT), fs = compile(G.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return () => {};
    const prog = G.createProgram()!;
    G.attachShader(prog, vs); G.attachShader(prog, fs); G.linkProgram(prog);
    if (!G.getProgramParameter(prog, G.LINK_STATUS)) return () => {};
    G.useProgram(prog);
    const u = Object.fromEntries(['uMVP', 'uSize', 'uOffset', 'uAtlas', 'uIndex', 'uCount', 'uLoaded', 'uShade', 'uProgress', 'uEdgeMix', 'uNotch', 'uBg', 'uBack', 'uEdge']
        .map(n => [n, G.getUniformLocation(prog, n)])) as Record<string, WebGLUniformLocation | null>;

    G.bindBuffer(G.ARRAY_BUFFER, G.createBuffer());
    G.bufferData(G.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), G.STATIC_DRAW);
    const aCorner = G.getAttribLocation(prog, 'aCorner');
    G.enableVertexAttribArray(aCorner);
    G.vertexAttribPointer(aCorner, 2, G.FLOAT, false, 0, 0);
    G.enable(G.DEPTH_TEST);
    G.enable(G.CULL_FACE);   // cards that turn away simply vanish: no empty backs
    G.cullFace(G.BACK);
    G.clearColor(theme.bg[0], theme.bg[1], theme.bg[2], 1);
    G.uniform3fv(u.uBg, theme.bg); G.uniform3fv(u.uBack, theme.back); G.uniform3fv(u.uEdge, theme.edge);
    G.uniform1f(u.uEdgeMix, theme.edgeMix); G.uniform1f(u.uCount, o.count); G.uniform1i(u.uAtlas, 0);

    // the atlas arrives when it arrives; cards show their backs until then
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

    let w = 0, h = 0, dpr = 1;
    const resize = () => {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        w = canvas.clientWidth; h = canvas.clientHeight;
        const cw = Math.max(1, Math.round(w * dpr)), ch = Math.max(1, Math.round(h * dpr));
        if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; G.viewport(0, 0, cw, ch); }
    };

    let lastFocus = -1;
    // spiral geometry, in card heights: 8 clips per turn, each a little above the last
    const CARD_W = 0.515, CARD_H = 1, R = 1.05, STEP = (Math.PI * 2) / 8, DY = 0.32, SPAN = 13, BEAT = 2.6;
    const draw = (t: number) => {
        resize();
        const aspect = w / Math.max(1, h), fovy = 36 * Math.PI / 180;
        const lay = o.layout?.(), fill = lay?.fill ?? o.fill ?? 0.62, [cx, cy] = lay?.center ?? o.center ?? [0.5, 0.32];
        const visible = 2.9;                                   // spiral height on screen, in card heights (smaller = bigger phones)
        const D = visible / fill / (2 * Math.tan(fovy / 2));
        const P = persp(fovy, aspect, 0.1, D + 20);
        const V = mul(trans(0, 0, -D), mul(rotX(0.16), rotZ(-0.14)));   // seen a little from above, leaning
        G.uniform2f(u.uOffset, cx * 2 - 1, 1 - cy * 2);
        G.uniform2f(u.uSize, CARD_W, CARD_H);
        G.uniform2f(u.uNotch, 0.045, 0.045 * CARD_W / CARD_H);
        G.uniform1f(u.uLoaded, loaded ? 1 : 0);
        if (loaded) { G.activeTexture(G.TEXTURE0); G.bindTexture(G.TEXTURE_2D, tex); }
        G.clear(G.COLOR_BUFFER_BIT | G.DEPTH_BUFFER_BIT);

        // a swipe every BEAT seconds: a quick ease over the first 0.7s, then the clip plays
        const k = Math.floor(t / BEAT), f = (t / BEAT) % 1;
        const shift = k + easeOut(Math.min(1, (f * BEAT) / 0.7));
        // a gentle sway between swipes; it must not keep growing, or after a minute the clip in front
        // would be one far up or down the spiral, out of the stage
        const spin = 0.16 * Math.sin(t * 0.14);
        const focus = ((Math.round(shift) % o.count) + o.count) % o.count;
        if (focus !== lastFocus) { lastFocus = focus; o.onFocus?.(focus); }
        const first = Math.floor(shift) - SPAN;
        for (let j = first; j <= first + SPAN * 2 + 1; j++) {
            // cards turn only partly with the spiral, so most still show their clip
            const s = j - shift;                               // place along the spiral; 0 is front and centre
            const a = s * STEP + spin, y = s * DY;
            const grow = 1 + 0.14 * Math.exp(-s * s * 5);        // the clip in focus steps forward a little
            const M = mul(V, mul(mul(trans(R * Math.sin(a), y, R * Math.cos(a)), rotY(a * 0.8)), scale(grow)));
            G.uniformMatrix4fv(u.uMVP, false, new Float32Array(mul(P, M)));
            const facing = Math.cos(a + 0.14);
            const shade = Math.max(smooth(1.35, 2.1, Math.abs(y)), (1 - facing) * 0.36);
            G.uniform1f(u.uShade, Math.min(1, shade));
            G.uniform1f(u.uIndex, ((j % o.count) + o.count) % o.count);
            G.uniform1f(u.uProgress, ((t + j * 1.7) / 9) % 1);
            G.drawArrays(G.TRIANGLE_STRIP, 0, 4);
        }
    };

    let raf = 0, stopped = false, last = 0;
    const tick = (ms: number) => {
        if (stopped) return;
        raf = requestAnimationFrame(tick);
        if (document.hidden || ms - last < 30) return;
        last = ms;
        draw(ms / 1000);
    };
    const onResize = () => { if (o.still) draw(0); };
    window.addEventListener('resize', onResize);
    if (o.still) draw(0); else raf = requestAnimationFrame(tick);
    return () => { stopped = true; cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); img.onload = null; };
}
