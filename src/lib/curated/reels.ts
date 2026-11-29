import selection from './selection.json';
import youtubeSelection from './youtube.json';
import type { Video } from '../supabase/hooks/useVideos';
import { youtubeVideoId } from '../utils/youtube';

export interface CuratedReel {
    source_url: string;
    title: string;
    title_ru: string | null;
    creator: string;
    category: string;
    topic: string | null;
    language: string | null;
    duration_seconds: number | null;
    position: number;
}

/** Reviewed Instagram reels; `curated_reels` serves the live list, this is the offline fallback. */
export const BUNDLED_REELS: CuratedReel[] = selection;

/**
 * Videos from the creators' own YouTube channels (sport, podcasts, nature, motivation, science).
 * They play in YouTube's official embedded player; nothing is downloaded or re-hosted.
 */
export const BUNDLED_YOUTUBE: CuratedReel[] = youtubeSelection;

export function instagramCode(url: string): string | null {
    return /^https:\/\/www\.instagram\.com\/(?:reel|p)\/([A-Za-z0-9_-]+)\/$/.exec(url)?.[1] ?? null;
}

export function instagramEmbedUrl(url: string): string {
    if (!instagramCode(url)) throw new Error('Invalid Instagram source');
    return `${url}embed/`;
}

export type CuratedSourceKind = 'instagram' | 'youtube';

/** Which official player can show this source. Anything else is not a playable curated entry. */
export function curatedSource(url: string): { kind: CuratedSourceKind; code: string } | null {
    const instagram = instagramCode(url);
    if (instagram) return { kind: 'instagram', code: instagram };
    const youtube = youtubeVideoId(url);
    return youtube ? { kind: 'youtube', code: youtube } : null;
}

/** YouTube's own still for the video. hqdefault exists for every public video. */
export function youtubeThumbnailUrl(url: string): string | null {
    const id = youtubeVideoId(url);
    return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
}

/** Alternate the two sources so neither buries the other; YouTube leads. Duplicates are dropped. */
export function combineCuratedSources(instagram: CuratedReel[], youtube: CuratedReel[]): CuratedReel[] {
    const result: CuratedReel[] = [];
    const seen = new Set<string>();
    const add = (reel: CuratedReel | undefined) => {
        const source = reel && curatedSource(reel.source_url);
        if (!reel || !source || seen.has(`${source.kind}:${source.code}`)) return;
        seen.add(`${source.kind}:${source.code}`);
        result.push(reel);
    };
    for (let i = 0; i < Math.max(instagram.length, youtube.length); i++) {
        add(youtube[i]);
        add(instagram[i]);
    }
    return result;
}

export type CuratedFeedEntry =
    | { key: string; kind: 'native'; video: Video }
    | { key: string; kind: CuratedSourceKind; reel: CuratedReel };

export function mergeFeedEntries(videos: Video[], reels: CuratedReel[]): CuratedFeedEntry[] {
    const result: CuratedFeedEntry[] = [];
    const seen = new Set<string>();
    let nativeIndex = 0;
    for (const reel of reels) {
        const source = curatedSource(reel.source_url);
        if (!source) continue;
        const key = `${source.kind}:${source.code}`;
        if (seen.has(key)) continue;
        seen.add(key);
        result.push({ key, kind: source.kind, reel });
        if (seen.size % 6 === 0 && nativeIndex < videos.length) {
            const video = videos[nativeIndex++];
            result.push({ key: `native:${video.id}`, kind: 'native', video });
        }
    }
    for (const video of videos.slice(nativeIndex)) {
        result.push({ key: `native:${video.id}`, kind: 'native', video });
    }
    return result;
}
