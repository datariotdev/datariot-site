/**
 * Live like and comment counts for a `videos` select. The numeric columns on the table are never
 * updated by the database, so reading them shows zero for clips that do have likes and comments.
 */
export const VIDEO_COUNTS = 'stars:likes!likes_video_id_fkey(count),replies:comments!comments_video_id_fkey(count)';
/** The same for a `posts` select. */
export const POST_COUNTS = 'stars:post_likes(count),replies:comments(count)';

/** Reads an embedded PostgREST count: [{ count: 3 }]. */
export function embeddedCount(rows: unknown): number {
    const value = Array.isArray(rows) ? Number(rows[0]?.count) : 0;
    return Number.isSafeInteger(value) && value > 0 ? value : 0;
}
