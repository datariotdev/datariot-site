/** The clips a newcomer meets first under "All": strong, short to grasp, and played from Cloudflare R2. */
export const FEATURED_CLIPS: readonly string[] = [
    'da7a0000-0000-4000-8000-000000000007', // Why the Moon Looks Huge Near the Horizon
    'da7a0000-0000-4000-8000-000000000008', // What Exactly Is a Black Hole?
    'da7a0000-0000-4000-8000-000000000037', // NASA Crashed a Spacecraft Into an Asteroid, and It Worked
    'da7a0000-0000-4000-8000-000000000096', // A Llama Tries to Cross the Road
    'da7a0000-0000-4000-8000-000000000029', // The Tomatoes That Went Missing in Space for a Year
    'da7a0000-0000-4000-8000-000000000036', // This Is What a Helicopter Sounds Like on Mars
];

/** Puts the featured clips first and keeps the ranking for the rest. An empty ranking stays empty: the feed then shows newest first. */
export function featuredFirst(ranking: readonly string[]): string[] {
    return ranking.length === 0 ? [] : [...FEATURED_CLIPS, ...ranking.filter(id => !FEATURED_CLIPS.includes(id))];
}

/** Drops ranked clips the reader may not open, so every page of the feed is full. */
export function onlyShown(ranking: readonly string[], shown: readonly string[]): string[] {
    const open = new Set(shown);
    return ranking.filter(id => open.has(id));
}
