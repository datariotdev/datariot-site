/**
 * Whether feed videos play with sound. Sound is on unless the viewer turned it off,
 * and that choice is kept for the next visit.
 */
const KEY = 'datariot:feed-sound-off';
let soundOff: boolean | null = null;

export function prefersMuted(): boolean {
    if (soundOff === null) {
        try {
            soundOff = typeof localStorage !== 'undefined' && localStorage.getItem(KEY) === '1';
        } catch {
            soundOff = false;
        }
    }
    return soundOff;
}

export function rememberMuted(muted: boolean) {
    soundOff = muted;
    try {
        if (typeof localStorage !== 'undefined') localStorage.setItem(KEY, muted ? '1' : '0');
    } catch {
        // Private mode or blocked storage: the choice still holds for this visit
    }
}

/** The browser refused to start a clip with sound because the page has not been interacted with yet. */
export const isAutoplayBlocked = (error: unknown) => (error as { name?: string } | null)?.name === 'NotAllowedError';
