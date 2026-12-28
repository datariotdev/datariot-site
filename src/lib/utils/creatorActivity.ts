import type { Video } from '../supabase/hooks/useVideos';
import type { Post } from '../supabase/hooks/usePosts';

export type ActivityVideo = Pick<Video, 'id' | 'title' | 'thumbnailUrl' | 'views' | 'likes' | 'comments' | 'saved'> & { createdAt?: string; videoUrl?: string };
export type ActivitySort = 'views' | 'likes' | 'comments' | 'saved';

export function activityCount(value: unknown): number {
    return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
}

export function summarizeActivity(videos: readonly ActivityVideo[], posts: readonly Post[]) {
    const sum = (values: unknown[]) => values.reduce<number>((total, value) => total + activityCount(value), 0);
    const videoReplies = sum(videos.map(video => video.comments));
    const thesisReplies = sum(posts.map(post => post.comments));
    return {
        views: sum(videos.map(video => video.views)),
        likes: sum([...videos.map(video => video.likes), ...posts.map(post => post.likes)]),
        replies: videoReplies + thesisReplies,
        saves: sum(videos.map(video => video.saved)),
        videoReplies,
        thesisReplies,
    };
}

export function rankActivity(videos: readonly ActivityVideo[], sort: ActivitySort) {
    return [...videos].sort((a, b) => activityCount(b[sort]) - activityCount(a[sort])).slice(0, 5);
}

/** The most watched clip; likes and then the newest date settle a tie. */
export function topClip(videos: readonly ActivityVideo[]): ActivityVideo | null {
    return [...videos].sort((a, b) => activityCount(b.views) - activityCount(a.views) || activityCount(b.likes) - activityCount(a.likes)
        || (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))[0] ?? null;
}

export function formatActivity(value: number) {
    return new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(activityCount(value));
}
