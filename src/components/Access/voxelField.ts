/**
 * A slowly orbiting field of pixel columns, drawn on a 2D canvas (no WebGL, no extra packages).
 * Heights move like a data wave and snap to voxel steps, echoing the cube in the logo.
 */
export type VoxelTheme = {
    bg: string;          // page colour the far columns fade into
    top: [string, string];   // top faces, low → high
    side: [string, string];  // side faces, lit → shaded
    edge: string;        // thin outline
};

export const VOXEL_LIGHT: VoxelTheme = { bg: '#F4F7FC', top: ['#E4ECF8', '#8FAEE0'], side: ['#C3D3EC', '#6F8FC6'], edge: 'rgba(54,90,128,0.2)' };
export const VOXEL_DARK: VoxelTheme = { bg: '#07080C', top: ['#1A2436', '#DAE6F7'], side: ['#22324D', '#0E1626'], edge: 'rgba(218,230,247,0.10)' };

type RGB = [number, number, number];
const hex = (h: string): RGB => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (c: RGB) => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;

export function startVoxelField(canvas: HTMLCanvasElement, theme: VoxelTheme, opts: { still?: boolean } = {}) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return () => {};
    const N = 18, STEP = 0.35, HALF = N / 2;
    const bg = hex(theme.bg), top0 = hex(theme.top[0]), top1 = hex(theme.top[1]), side0 = hex(theme.side[0]), side1 = hex(theme.side[1]);
    let w = 0, h = 0, dpr = 1, raf = 0, stopped = false;

    const resize = () => {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        w = canvas.clientWidth; h = canvas.clientHeight;
        canvas.width = Math.max(1, Math.round(w * dpr)); canvas.height = Math.max(1, Math.round(h * dpr));
    };
    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);

    const height = (x: number, z: number, t: number) => {
        const v = Math.sin(x * 0.42 + t * 0.55) * Math.cos(z * 0.36 - t * 0.4) + 0.55 * Math.sin((x + z) * 0.23 + t * 0.3)
            + 0.35 * Math.cos(Math.hypot(x - HALF, z - HALF) * 0.6 - t * 0.8);
        return Math.max(STEP, Math.round((1.4 + v * 1.25) / STEP) * STEP);
    };

    const frame = (ms: number) => {
        if (stopped) return;
        const t = opts.still ? 6 : ms / 1000;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        const yaw = 0.62 + t * 0.045, pitch = 0.62;
        const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
        const scale = Math.max(w * 0.075, h * 0.042), camD = 34, ox = w / 2, oy = h * 0.6;
        // world → screen, with depth for sorting and fog
        const proj = (x: number, y: number, z: number): [number, number, number] => {
            const rx = x * cy - z * sy, rz = x * sy + z * cy;          // yaw around Y
            const ry = y * cp + rz * sp, dz = rz * cp - y * sp;         // pitch: camera looks down, far rows sit higher
            const k = camD / (camD + dz);
            return [ox + rx * scale * k, oy - ry * scale * k, dz];
        };
        const cols: { d: number; x: number; z: number; y: number }[] = [];
        for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
            const x = i - HALF, z = j - HALF;
            const d = (x + 0.5) * sy + (z + 0.5) * cy;
            cols.push({ d, x, z, y: height(i, j, t) });
        }
        cols.sort((a, b) => b.d - a.d);   // far first
        ctx.lineWidth = 1; ctx.strokeStyle = theme.edge; ctx.lineJoin = 'round';
        const quad = (pts: [number, number, number][], fill: RGB, fog: number) => {
            ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
            for (let k = 1; k < 4; k++) ctx.lineTo(pts[k][0], pts[k][1]);
            ctx.closePath(); ctx.fillStyle = css(mix(fill, bg, fog)); ctx.fill(); ctx.stroke();
        };
        const G = 0.86;   // column footprint, leaves a hairline street between blocks
        for (const c of cols) {
            const x0 = c.x + (1 - G) / 2, x1 = x0 + G, z0 = c.z + (1 - G) / 2, z1 = z0 + G, y = c.y;
            const fog = Math.min(0.85, Math.max(0, (c.d + HALF) / (N * 1.05)) ** 1.6);
            const tH = Math.min(1, y / 3.6);
            const p = { a: proj(x0, 0, z0), b: proj(x1, 0, z0), c: proj(x1, 0, z1), d: proj(x0, 0, z1), A: proj(x0, y, z0), B: proj(x1, y, z0), C: proj(x1, y, z1), D: proj(x0, y, z1) };
            // the two sides that face the camera
            const faceX = sy > 0 ? [p.a, p.d, p.D, p.A] : [p.b, p.c, p.C, p.B];
            const faceZ = cy > 0 ? [p.a, p.b, p.B, p.A] : [p.d, p.c, p.C, p.D];
            quad(faceX as any, mix(side0, side1, 0.55 + 0.25 * tH), fog);
            quad(faceZ as any, mix(side0, side1, 0.15 + 0.2 * tH), fog);
            quad([p.A, p.B, p.C, p.D], mix(top0, top1, tH), fog);
        }
        if (!opts.still) raf = requestAnimationFrame(frame);
    };
    const onVis = () => { if (document.hidden) cancelAnimationFrame(raf); else if (!stopped && !opts.still) raf = requestAnimationFrame(frame); };
    document.addEventListener('visibilitychange', onVis);
    raf = requestAnimationFrame(frame);
    return () => { stopped = true; cancelAnimationFrame(raf); ro?.disconnect(); document.removeEventListener('visibilitychange', onVis); };
}
