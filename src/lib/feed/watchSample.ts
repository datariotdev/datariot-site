import { useCallback, useEffect, useRef } from 'react';
import { supabase } from '../supabase/client';

/** Where a clip was watched. The feed ranking learns from 'feed' samples only. */
export type WatchSurface = 'feed' | 'profile' | 'other';

// The server splits every clip into 20 equal sections; the last one marks a finish.
const SECTIONS = 20;
const MAX_STEP_SECONDS = 1.5;
const FLUSH_EVERY_MS = 15_000;

function send(video: string, surface: WatchSurface, watchMs: number, durationMs: number, sections: number) {
    const client = supabase;
    if (!client) return Promise.resolve();
    // Guests have nothing to record: the server refuses them, so do not ask.
    return Promise.resolve(client.auth.getSession())
        .then(({ data }) => data.session ? client.rpc('record_video_sample', {
            p_video: video, p_surface: surface, p_watch_ms: watchMs, p_duration_ms: durationMs, p_sections: sections,
        }) : undefined)
        .then(() => undefined, () => undefined);
}

/** One continuous viewing of one clip. Signed-out viewers are not recorded. */
class WatchSession {
    private watchedMs = 0;
    private sections = 0;
    private durationMs = 0;
    private last: number | null = null;
    private sent = '';
    private readonly opened: Promise<void>;

    constructor(private readonly video: string, private readonly surface: WatchSurface) {
        // Registers the exposure; the server bounds later watch time by when this arrived.
        this.opened = send(video, surface, 0, 0, 0);
    }

    progress(seconds: number, duration: number) {
        if (!(duration > 0) || !Number.isFinite(seconds) || seconds < 0) return;
        this.durationMs = Math.round(duration * 1000);
        const step = this.last === null ? null : seconds - this.last;
        this.last = seconds;
        // Count only continuous playback, so seeking or looping back never adds watch time.
        const playing = step !== null && step > 0 && step <= MAX_STEP_SECONDS;
        if (playing) this.watchedMs += step * 1000;
        if (playing || (step === null && seconds < duration / SECTIONS)) {
            this.sections |= 1 << Math.min(SECTIONS - 1, Math.floor((seconds / duration) * SECTIONS));
        }
    }

    flush() {
        const watchMs = Math.min(900_000, Math.round(this.watchedMs));
        if (watchMs < 250 || !this.durationMs) return;
        const key = `${watchMs}:${this.sections}`;
        if (key === this.sent) return;
        this.sent = key;
        const { video, surface, durationMs, sections } = this;
        void this.opened.then(() => send(video, surface, watchMs, durationMs, sections));
    }
}

/**
 * Records how much of a clip the viewer actually watched while it is the active one.
 * Call the returned function with the playback position and duration, in seconds.
 */
export function useWatchSample(videoId: string | undefined, active: boolean, surface: WatchSurface = 'other') {
    const session = useRef<WatchSession | null>(null);

    useEffect(() => {
        if (!active || !videoId) return;
        const current = new WatchSession(videoId, surface);
        session.current = current;
        const timer = setInterval(() => current.flush(), FLUSH_EVERY_MS);
        const hidden = () => { if (typeof document !== 'undefined' && document.visibilityState === 'hidden') current.flush(); };
        if (typeof document !== 'undefined') document.addEventListener('visibilitychange', hidden);
        return () => {
            clearInterval(timer);
            if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', hidden);
            current.flush();
            if (session.current === current) session.current = null;
        };
    }, [videoId, active, surface]);

    return useCallback((seconds: number, duration: number) => session.current?.progress(seconds, duration), []);
}
