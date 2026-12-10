/**
 * The landing hero's gulls, over the invite screen's pixel dunes: the same stroke
 * (M2 13 C6 6, 11 6, 14 10 C17 6, 22 6, 26 13 in a 28x18 box) with the same wing beat,
 * now drawn on a canvas so they can fly in depth: far birds are small, slow and faint.
 * A loose V of five crosses now and then; a few loners drift the other way.
 */
type Bird = { x: number; y: number; z: number; dir: 1 | -1; speed: number; phase: number; beat: number; bob: number };

const rand = (a: number, b: number) => a + Math.random() * (b - a);

export function startBirds(canvas: HTMLCanvasElement, color: string, opts: { still?: boolean; band?: [number, number] } = {}) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return () => {};
    const [top, bottom] = opts.band ?? [0.08, 0.5];
    let w = 0, h = 0, dpr = 1, raf = 0, stopped = false, prev = 0;

    const resize = () => {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        w = canvas.clientWidth; h = canvas.clientHeight;
        canvas.width = Math.max(1, Math.round(w * dpr)); canvas.height = Math.max(1, Math.round(h * dpr));
    };
    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);

    const loner = (spread: boolean): Bird => {
        const dir = Math.random() < 0.5 ? 1 : -1, z = rand(0.35, 1);
        return { x: spread ? rand(0, 1) : dir > 0 ? -0.1 : 1.1, y: rand(top, bottom), z, dir, speed: rand(0.018, 0.03) * (0.5 + z * 0.6), phase: rand(0, 6.28), beat: rand(3.6, 5.2), bob: rand(0, 6.28) };
    };
    const birds: Bird[] = Array.from({ length: 6 }, () => loner(true));

    // a V of five, launched from one side every so often
    let flock: Bird[] = [], nextFlock = opts.still ? 0 : 2;
    const launch = () => {
        const dir: 1 | -1 = Math.random() < 0.5 ? 1 : -1, y = rand(top + 0.04, (top + bottom) / 2), z = rand(0.7, 1), speed = 0.034;
        flock = [0, 1, -1, 2, -2].map(i => ({
            x: (dir > 0 ? -0.08 : 1.08) - dir * Math.abs(i) * 0.06, y: y + i * 0.028, z: z - Math.abs(i) * 0.04,
            dir, speed, phase: i * 0.7, beat: 4.4, bob: i,
        }));
    };
    if (opts.still) { launch(); flock.forEach(b => { b.x = 0.62 - b.dir * (0.62 - b.x - 0.08); }); }

    const drawBird = (b: Bird, t: number) => {
        const s = (0.55 + b.z * 0.75) * Math.min(1.25, Math.max(0.85, w / 900));
        const flap = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * b.beat + b.phase));
        const cx = b.x * w, cy = (b.y + 0.012 * Math.sin(t * 0.6 + b.bob)) * h;
        // the gull path in its 28x18 box, scaled about its centre, wings squashed by the beat
        const P = (x: number, y: number): [number, number] => [cx + (x - 14) * s * b.dir, cy + (y - 9) * s * flap];
        const pts = [P(2, 13), P(6, 6), P(11, 6), P(14, 10), P(17, 6), P(22, 6), P(26, 13)];
        ctx.globalAlpha = 0.35 + 0.6 * b.z;
        ctx.lineWidth = Math.max(1, 1.5 * s);
        ctx.beginPath();
        ctx.moveTo(...pts[0]);
        ctx.bezierCurveTo(...pts[1], ...pts[2], ...pts[3]);
        ctx.bezierCurveTo(...pts[4], ...pts[5], ...pts[6]);
        ctx.stroke();
    };

    const frame = (ms: number) => {
        if (stopped) return;
        const t = opts.still ? 2 : ms / 1000, dt = prev ? Math.min(0.1, (ms - prev) / 1000) : 0;
        prev = ms;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (let i = 0; i < birds.length; i++) {
            const b = birds[i];
            b.x += b.dir * b.speed * dt * (900 / Math.max(w, 400));
            if (b.x < -0.15 || b.x > 1.15) birds[i] = loner(false);
        }
        flock.forEach(b => { b.x += b.dir * b.speed * dt * (900 / Math.max(w, 400)); });
        if (flock.length && flock.every(b => b.x < -0.2 || b.x > 1.2)) { flock = []; nextFlock = t + rand(6, 12); }
        if (!flock.length && t > nextFlock && !opts.still) launch();
        [...birds, ...flock].sort((a, b) => a.z - b.z).forEach(b => drawBird(b, t));
        if (!opts.still) raf = requestAnimationFrame(frame);
    };
    const onVis = () => { prev = 0; if (!document.hidden && !stopped && !opts.still) { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); } };
    document.addEventListener('visibilitychange', onVis);
    raf = requestAnimationFrame(frame);
    return () => { stopped = true; cancelAnimationFrame(raf); ro?.disconnect(); document.removeEventListener('visibilitychange', onVis); };
}
