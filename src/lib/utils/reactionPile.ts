import { activityCount, type ActivityVideo } from './creatorActivity.ts';

export type PieceKind = 'likes' | 'comments' | 'saved' | 'views';
export type Piece = { id: string; clip: ActivityVideo; kind: PieceKind };

const STEPS = [1, 2, 5].flatMap((n, i, all) => [0, 1, 2, 3, 4, 5, 6, 7].map(power => all[i] * 10 ** power)).sort((a, b) => a - b);

/** One piece per reaction while they fit; beyond that every piece stands for `unit` of them. */
export function piecesFor(videos: readonly ActivityVideo[], kind: PieceKind, most: number) {
    const clips = videos.filter(video => activityCount(video[kind]) > 0).sort((a, b) => activityCount(b[kind]) - activityCount(a[kind]));
    const make = (unit: number) => clips.flatMap(clip => Array.from({ length: Math.min(most + 1, Math.floor(activityCount(clip[kind]) / unit)) },
        (_, i): Piece => ({ id: `${clip.id}:${kind}:${i}`, clip, kind })));
    let unit = 1, pieces = make(1);
    for (const step of STEPS) {
        const next = make(step);
        // Many clips with a reaction or two each: better a part of them than an empty pile.
        if (next.length < Math.min(clips.length, most / 2)) break;
        unit = step; pieces = next;
        if (next.length <= most) break;
    }
    return { pieces: pieces.slice(0, most), unit, partial: pieces.length > most };
}

export type Body = {
    x: number; y: number; px: number; py: number; r: number; size: number; angle: number; spin: number;
    /** Falls through the floor and out of the pile. */
    leaving?: boolean; held?: { x: number; y: number };
};
export type Field = { width: number; height: number; tiltX: number };
const GRAVITY = 2400;

/** One fixed step of round bodies under gravity. Returns the fastest movement in px per second. */
export function stepPile(bodies: Body[], field: Field, dt: number) {
    for (const b of bodies) {
        b.r += (b.size - b.r) * Math.min(1, dt * 12);
        let vx = (b.x - b.px) / dt, vy = (b.y - b.py) / dt;
        if (b.held) { vx = (b.held.x - b.x) * 18; vy = (b.held.y - b.y) * 18; }
        else { vx = vx * 0.996 + GRAVITY * field.tiltX * dt; vy = vy * 0.999 + GRAVITY * dt; }
        const speed = Math.hypot(vx, vy);
        if (speed > 2600) { vx *= 2600 / speed; vy *= 2600 / speed; }
        b.px = b.x; b.py = b.y;
        b.x += vx * dt; b.y += vy * dt;
        b.spin += (vx / b.r - b.spin) * Math.min(1, dt * 5);
        // Pieces roll, yet lean back towards upright so their pictures stay readable.
        b.angle = (b.angle + b.spin * dt) * (1 - Math.min(1, Math.abs(vx) * 0.004 + 0.35) * dt * 2);
    }
    for (let round = 0; round < 8; round++) {
        for (let i = 0; i < bodies.length; i++) {
            const a = bodies[i];
            if (a.leaving) continue;
            for (let j = i + 1; j < bodies.length; j++) {
                const b = bodies[j];
                if (b.leaving) continue;
                let dx = b.x - a.x, dy = b.y - a.y;
                const gap = a.r + b.r;
                if (Math.abs(dx) >= gap || Math.abs(dy) >= gap) continue;
                let d = Math.hypot(dx, dy);
                if (d >= gap) continue;
                if (d < 0.01) { dx = 0.5; dy = 0.5; d = 0.7; }
                const push = (gap - d) / d / 2;
                a.x -= dx * push; a.y -= dy * push; b.x += dx * push; b.y += dy * push;
            }
        }
        for (const b of bodies) {
            if (b.x < b.r) b.x = b.r; else if (b.x > field.width - b.r) b.x = field.width - b.r;
            if (!b.leaving && b.y > field.height - b.r) b.y = field.height - b.r;
        }
    }
    let fastest = 0;
    for (const b of bodies) {
        const falling = b.py + 0.01 < field.height - b.r;
        let vx = (b.x - b.px) / dt, vy = (b.y - b.py) / dt;
        const onFloor = !b.leaving && b.y >= field.height - b.r - 0.5;
        if (onFloor) {
            const arrived = falling ? vy : 0;
            vx *= 0.94;
            // A lively landing, then rest.
            vy = arrived > 260 ? -arrived * 0.32 : 0;
        } else if (Math.hypot(vx, vy) < 24) { vx *= 0.8; vy *= 0.8; }
        b.px = b.x - vx * dt; b.py = b.y - vy * dt;
        fastest = Math.max(fastest, Math.hypot(vx, vy), Math.abs(b.size - b.r) * 12);
    }
    return fastest;
}

/** A size at which `count` pieces fill the lower part of the field. */
export function pieceRadius(count: number, width: number, height: number) {
    return Math.min(width * 0.2, height * 0.2, 88, Math.max(16, Math.sqrt((width * height * 0.35) / (Math.max(1, count) * Math.PI))));
}
