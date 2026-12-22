export type PackedCircle = { x: number; y: number; r: number };

/** Small counts stay big enough to see and to tap. */
const SMALLEST = 0.42;

/**
 * Lays circles out side by side around the largest one, so that a circle's area follows its value.
 * `values` are sorted from largest to smallest; positions are circle centres inside width × height.
 */
export function packCircles(values: readonly number[], width: number, height: number, maxRadius: number): PackedCircle[] {
    if (!values.length || !(values[0] > 0) || !(width > 0) || !(height > 0)) return [];
    const radii = values.map(value => Math.max(SMALLEST, Math.sqrt(Math.max(0, value) / values[0])));
    // A wide field prefers neighbours to the side over neighbours above.
    const stretch = Math.min(1.9, Math.max(1, width / height));
    const placed: PackedCircle[] = [];

    for (const r of radii) {
        if (!placed.length) { placed.push({ x: 0, y: 0, r }); continue; }
        const spots = placed.length === 1 ? [{ x: placed[0].r + r, y: 0 }]
            : placed.flatMap((a, i) => placed.slice(i + 1).flatMap(b => touching(a, b, r)));
        const free = spots.filter(spot => placed.every(c => Math.hypot(c.x - spot.x, c.y - spot.y) >= c.r + r - 1e-6));
        const cx = placed.reduce((sum, c) => sum + c.x, 0) / placed.length;
        const cy = placed.reduce((sum, c) => sum + c.y, 0) / placed.length;
        const reach = (spot: { x: number; y: number }) => Math.hypot(spot.x - cx, (spot.y - cy) * stretch);
        const best = free.reduce((near, spot) => reach(spot) < reach(near) - 1e-6 ? spot : near, free[0]);
        placed.push({ ...best, r });
    }

    const left = Math.min(...placed.map(c => c.x - c.r)), right = Math.max(...placed.map(c => c.x + c.r));
    const top = Math.min(...placed.map(c => c.y - c.r)), bottom = Math.max(...placed.map(c => c.y + c.r));
    const scale = Math.min(width / (right - left), height / (bottom - top), maxRadius);
    return placed.map(c => ({
        x: width / 2 + (c.x - (left + right) / 2) * scale,
        y: height / 2 + (c.y - (top + bottom) / 2) * scale,
        r: c.r * scale,
    }));
}

/** The two centres at which a circle of radius r touches both a and b. */
function touching(a: PackedCircle, b: PackedCircle, r: number) {
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    const ra = a.r + r, rb = b.r + r;
    if (!d || d > ra + rb) return [];
    const along = (ra * ra - rb * rb + d * d) / (2 * d);
    const off = Math.sqrt(Math.max(0, ra * ra - along * along));
    const mx = a.x + (dx * along) / d, my = a.y + (dy * along) / d;
    return [{ x: mx - (dy * off) / d, y: my + (dx * off) / d }, { x: mx + (dy * off) / d, y: my - (dx * off) / d }];
}
