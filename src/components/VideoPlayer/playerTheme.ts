/**
 * The full-screen player is one flat colour from the status bar to the home indicator.
 * Editorial clips (scripts/editorial-template) are rendered on this exact colour, so the
 * edge of the video frame disappears into the screen.
 */
export const PLAYER_BACKGROUND = '#08090D';

/** PLAYER_BACKGROUND as rgba(), for scrims that must fade into it rather than into black. */
export const playerBackground = (alpha: number) => `rgba(8,9,13,${alpha})`;
