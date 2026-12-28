import type { Video } from '../supabase/hooks/useVideos';
import { BACKUP_CLIPS, CHANNELS } from './backupClips.ts';

/** What a creator has in the feed while the main database is offline. */
export const clipsBy = (id: string, members: readonly Video[]): Video[] =>
    [...members, ...BACKUP_CLIPS].filter(clip => (clip.authorId || clip.profileId) === id);

/** The part of a creator's profile that is known without the main database. Follower numbers are not. */
export function offlineProfile(id: string, members: readonly Video[]) {
    const clips = clipsBy(id, members);
    if (!clips.length) return null;
    const name = clips[0].author;
    return { username: Object.values(CHANNELS).find(channel => channel.id === id)?.username ?? name, display_name: name, avatar_url: null, banner_url: null, bio: null, videos_count: clips.length };
}
