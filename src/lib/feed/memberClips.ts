import { Platform } from 'react-native';
import type { Video } from '../supabase/hooks/useVideos';
import { social } from '../firebase/social';
import { isDatariotVideoUrl } from '../utils/feed';

/** Published by members while the main database is offline. See api/clips.mjs. */
export interface MemberClip { id: string; uid: string; author: string; title: string; description: string; category: string; duration: number; url: string; at: string }

export const CLIPS_ENDPOINT = Platform.OS === 'web' ? '/api/clips' : 'https://datariot.xyz/api/clips';
const KEEP = 60_000;
let answer: { at: number; data: Promise<{ open: boolean; clips: MemberClip[] }> } | undefined;
// The shared answer can be a minute old, so what was just published here is remembered.
let published: MemberClip[] = [];

function load() {
    if (!answer || Date.now() - answer.at > KEEP) {
        const stop = new AbortController();
        const timer = setTimeout(() => stop.abort(), 6_000);
        const data = fetch(CLIPS_ENDPOINT, { signal: stop.signal })
            .then(async response => {
                const body = response.ok ? await response.json() : null;
                if (!Array.isArray(body?.clips)) throw new Error('Clips are not available');
                return { open: body.open === true, clips: (body.clips as MemberClip[]).filter(clip => social.covers(clip?.id) && isDatariotVideoUrl(clip.url)) };
            })
            .finally(() => clearTimeout(timer));
        answer = { at: Date.now(), data };
        data.catch(() => { answer = undefined; });
    }
    return answer.data;
}

export function rememberPublished(clip: MemberClip) {
    published = [clip, ...published.filter(other => other.id !== clip.id)];
}

/** Whether a member can publish a clip right now. */
export const publishingOpen = () => load().then(({ open }) => open, () => false);

/** Newest first. Your own clips carry your account id; the names of others lead to the clips they published here. */
export async function memberClips(viewerId?: string): Promise<(Video & { createdAt: string })[]> {
    const [{ clips }, me] = await Promise.all([load().catch(() => ({ clips: [] as MemberClip[] })), viewerId ? social.me().catch(() => null) : null]);
    const known = new Set(published.map(clip => clip.id));
    return [...published, ...clips.filter(clip => !known.has(clip.id))].map(clip => ({
        id: clip.id, videoUrl: clip.url, title: clip.title, description: clip.description, category: clip.category, duration: clip.duration,
        author: clip.author, authorId: viewerId && me === clip.uid ? viewerId : '', profileId: clip.uid, createdAt: clip.at,
        likes: 0, comments: 0, saved: 0, views: 0, shares: 0, isLiked: false, isSaved: false, isFollowing: false,
    }));
}
