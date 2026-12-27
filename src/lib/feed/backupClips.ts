import type { Video } from '../supabase/hooks/useVideos';
import { DATARIOT_MEDIA_HOST } from '../utils/feed.ts';

const clip = (number: number, path: string, title: string, description: string, category: string, duration: number): Video => ({
    id: `da7a0000-0000-4000-8000-${String(number).padStart(12, '0')}`,
    videoUrl: `https://${DATARIOT_MEDIA_HOST}/videos/${path}.mp4`,
    thumbnailUrl: `https://${DATARIOT_MEDIA_HOST}/videos/${path}.jpg`,
    title, description, category, duration,
    // No account and no numbers: profiles, likes and views live in the database that is offline.
    author: 'Datariot', authorId: '', likes: 0, comments: 0, saved: 0, views: 0, shares: 0,
    isLiked: false, isSaved: false, isFollowing: false,
});

/** Datariot's own clips, kept outside the database so the feed still plays while the database is unavailable. */
export const BACKUP_CLIPS: readonly Video[] = [
    clip(1, 'animated-shorts/Datariot-The-Address-Machine', 'The Address Machine', 'How DNS turns a domain name into the number computers use.', 'Engineering', 17),
    clip(2, 'datariot/cold-drop', 'Cold Drop', 'Fresh snow, a steep start and a long line down.', 'Sport', 12),
    clip(3, 'animated-shorts/Datariot-The-Thirsty-Seed', 'The Thirsty Seed', 'How water behaves around a plant without gravity.', 'Education', 17),
    clip(4, 'datariot/dirt-line', 'Dirt Line', 'A forest trail from the handlebars.', 'Sport', 12),
    clip(5, 'animated-shorts/Datariot-The-Signal-Duet', 'The Signal Duet', 'How a phone sends music to a speaker over Bluetooth.', 'Engineering', 18),
    clip(6, 'datariot/short-walk', 'A Short Walk', 'A nice day, a walk and a few ideas along the way.', 'Lifestyle', 20),
];

/** True when the database itself cannot be reached. Errors about a single request stay visible as errors. */
export function isServiceOutage(message: unknown): boolean {
    return typeof message === 'string'
        && /service for this project is restricted|failed to fetch|networkerror|network request failed|load failed|bad gateway|service unavailable|gateway time-?out/i.test(message);
}

export function backupClips({ category, search, videoId }: { category?: string | null; search?: string; videoId?: string }): Video[] {
    const term = (search || '').trim().replace(/^#/, '').toLowerCase();
    return BACKUP_CLIPS.filter(item => (!videoId || item.id === videoId)
        && (!category || item.category === category)
        && (!term || `${item.title} ${item.description} ${item.category}`.toLowerCase().includes(term)));
}
