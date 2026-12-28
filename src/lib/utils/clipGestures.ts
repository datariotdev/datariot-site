type Point = { x: number; y: number };

export const TAP_GAP = 260;
const TAP_REACH = 70;
const SWIPE_LENGTH = 64;
/** Phones use the screen edges for their own "back" swipe. */
const EDGE = 24;
const STILL = 14;
export const HOLD_AFTER = 380;

/** Tells one tap from a double one. More quick taps in a row stay likes, so playback never flickers. */
export function createTaps(on: { single: (point: Point) => void; double: (point: Point) => void }) {
    let last: Point | null = null;
    let doubled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const cancel = () => { clearTimeout(timer); last = null; doubled = false; };
    return {
        cancel,
        tap(point: Point) {
            const near = !!last && Math.hypot(point.x - last.x, point.y - last.y) <= TAP_REACH;
            clearTimeout(timer);
            if (last && !near && !doubled) on.single(last);
            doubled = near;
            last = point;
            if (near) on.double(point);
            timer = setTimeout(() => {
                const single = !doubled;
                cancel();
                if (single) on.single(point);
            }, TAP_GAP);
        },
    };
}

/** Swipe left for the comments, right to save. */
export function swipeAction(startX: number, dx: number, dy: number, width: number): 'comments' | 'save' | null {
    if (startX < EDGE || startX > width - EDGE) return null;
    if (Math.abs(dx) < SWIPE_LENGTH || Math.abs(dx) < Math.abs(dy) * 1.5) return null;
    return dx < 0 ? 'comments' : 'save';
}

export interface TouchActions {
    width: () => number;
    onTap: () => void;
    onDoubleTap: (x: number, y: number) => void;
    onHold: (holding: boolean) => void;
    onComments: () => void;
    onSave: () => void;
    onMute: () => void;
}

/** Reads raw touches over a clip. Scrolling cancels the touch, so the feed keeps every vertical swipe. */
export function createClipTouch(on: TouchActions) {
    const taps = createTaps({ single: () => on.onTap(), double: ({ x, y }) => on.onDoubleTap(x, y) });
    let start: Point | null = null;
    let last: Point = { x: 0, y: 0 };
    let fingers = 0;
    let moved = false;
    let holding = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const finish = () => {
        clearTimeout(timer);
        start = null;
        fingers = 0;
        if (holding) { holding = false; on.onHold(false); }
    };
    return {
        /** A mouse click, which arrives without touches. */
        click: taps.tap,
        start(points: Point[]) {
            fingers = Math.max(fingers, points.length);
            clearTimeout(timer);
            if (start || !points[0]) return;
            start = last = points[0];
            moved = false;
            timer = setTimeout(() => { taps.cancel(); holding = true; on.onHold(true); }, HOLD_AFTER);
        },
        move(points: Point[]) {
            if (!start || !points[0] || fingers > 1) return;
            last = points[0];
            if (Math.hypot(last.x - start.x, last.y - start.y) > STILL) { moved = true; clearTimeout(timer); }
        },
        /** `left` is how many fingers are still on the screen. */
        end(left: number) {
            if (!start || left > 0) return;
            const from = start, held = holding, count = fingers;
            finish();
            if (held) return;
            if (count > 1) { taps.cancel(); if (count === 2) on.onMute(); return; }
            if (!moved) { taps.tap(from); return; }
            const action = swipeAction(from.x, last.x - from.x, last.y - from.y, on.width());
            if (action === 'comments') on.onComments();
            if (action === 'save') on.onSave();
        },
        cancel: finish,
        dispose() { finish(); taps.cancel(); },
    };
}
