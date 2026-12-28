import type { SupabaseClient } from '@supabase/supabase-js';
import { BACKUP_CLIPS, isServiceOutage } from '../feed/backupClips.ts';
import type { Insight } from '../insights/types.ts';
import { playableFeedRecord } from '../utils/feed.ts';

/**
 * News for the Notifications page that nobody had to send: new clips and theses from people you follow, new clips
 * on Datariot, Insights articles and the science wire. Every row is a real upload or story with its real date.
 */
export interface Update {
    id: string;
    kind: 'clips' | 'thesis' | 'insight' | 'news' | 'welcome';
    created_at: string;
    /** From somebody the reader follows. Only these count on the bell. */
    followed: boolean;
    name: string;
    avatarUrl?: string | null;
    action: string;
    body?: string;
    covers: string[];
    target: { pathname: string; params?: Record<string, string> };
}

interface ClipRow { id: string; user_id: string; title: string | null; url?: string | null; s3_url?: string | null; thumbnail_url: string | null; created_at: string }
interface ThesisRow { id: string; user_id: string; content: string | null; description: string | null; created_at: string }
interface Author { id: string; username: string | null; display_name: string | null; avatar_url: string | null }

const COVERS = 4;
/** When the clips in backupClips.ts went live. */
const BACKUP_ADDED = '2026-12-27T19:54:40Z';
const BACKUP_TOPICS = 4;
const OTHERS = 4;
const NEWS_ENDPOINT = '/api/news';

const plural = (count: number, one: string, many: string) => (count === 1 ? `a new ${one}` : `${count} new ${many}`);
const byNewest = (a: { created_at: string }, b: { created_at: string }) => Date.parse(b.created_at) - Date.parse(a.created_at);

function groupBy<T>(rows: T[], key: (row: T) => string): T[][] {
    const groups = new Map<string, T[]>();
    for (const row of rows) groups.set(key(row), [...groups.get(key(row)) ?? [], row]);
    return [...groups.values()];
}

/** One row per author and day: "posted 3 new clips", not three rows. */
export function clipUpdates(rows: ClipRow[], authors: Map<string, Author>, following: ReadonlySet<string>, viewerId?: string): Update[] {
    const unique = [...new Map(rows.map(row => [row.id, row])).values()]
        .filter(row => row.user_id !== viewerId && row.title?.trim() && playableFeedRecord(row) && authors.has(row.user_id))
        .sort(byNewest);
    const updates = groupBy(unique, row => `${row.user_id} ${new Date(row.created_at).toDateString()}`).map((group): Update => {
        const [latest] = group;
        const author = authors.get(latest.user_id)!;
        return {
            id: `clips-${latest.id}`, kind: 'clips', created_at: latest.created_at, followed: following.has(author.id),
            name: author.display_name || author.username || 'Creator', avatarUrl: author.avatar_url,
            action: `posted ${plural(group.length, 'clip', 'clips')}`, body: latest.title!.trim(),
            covers: group.flatMap(row => row.thumbnail_url ?? []).slice(0, COVERS),
            target: group.length === 1
                ? { pathname: '/video-player', params: { videoId: latest.id, initialVideoId: latest.id } }
                : { pathname: '/user/[id]', params: { id: author.id } },
        };
    });
    let others = 0;
    return updates.filter(update => update.followed || others++ < OTHERS);
}

export function thesisUpdates(rows: ThesisRow[], authors: Map<string, Author>): Update[] {
    return rows.flatMap((row): Update[] => {
        const author = authors.get(row.user_id);
        const text = (row.content || row.description || '').replace(/\s+/g, ' ').trim();
        return author && text ? [{
            id: `thesis-${row.id}`, kind: 'thesis', created_at: row.created_at, followed: true,
            name: author.display_name || author.username || 'Creator', avatarUrl: author.avatar_url,
            action: 'published a thesis', body: text.slice(0, 200), covers: [], target: { pathname: '/debate/[id]', params: { id: row.id } },
        }] : [];
    });
}

/** A clip a member published while the database is offline. `authorId` is only filled for the reader's own. */
export interface MemberClipRow { id: string; author: string; authorId: string; title: string; createdAt: string }

/** The same news while the database is offline: what members published, and Datariot's own clips told by topic. */
export function backupUpdates(members: MemberClipRow[] = []): Update[] {
    const fromMembers = groupBy(members.filter(clip => !clip.authorId && clip.title.trim()), clip => `${clip.author} ${new Date(clip.createdAt).toDateString()}`)
        .map((group): Update => {
            const [latest] = [...group].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
            return {
                id: `member-${latest.id}`, kind: 'clips', created_at: latest.createdAt, followed: false, name: latest.author || 'Creator', avatarUrl: null,
                action: `posted ${plural(group.length, 'clip', 'clips')}`, body: latest.title.trim(), covers: [],
                target: { pathname: '/video-player', params: { videoId: latest.id, initialVideoId: latest.id } },
            };
        }).sort(byNewest).slice(0, OTHERS);
    const fromTopics = groupBy([...BACKUP_CLIPS], clip => clip.category || '')
        .sort((a, b) => b.length - a.length).slice(0, BACKUP_TOPICS)
        .map((clips): Update => ({
            id: `topic-${clips[0].category}`, kind: 'clips', created_at: BACKUP_ADDED, followed: false, name: 'Datariot',
            action: `added ${plural(clips.length, 'clip', 'clips')} to ${clips[0].category}`, body: clips[0].title,
            covers: clips.flatMap(clip => clip.thumbnailUrl ?? []).slice(0, COVERS),
            target: { pathname: '/', params: { topic: clips[0].category || '' } },
        }));
    return [...fromMembers, ...fromTopics];
}

export function insightUpdates(articles: Insight[]): Update[] {
    return groupBy(articles, item => item.publishedAt).map((items): Update => ({
        id: `insights-${items[0].publishedAt}`, kind: 'insight', created_at: `${items[0].publishedAt}T12:00:00Z`, followed: false, name: 'Datariot Insights',
        action: `published ${plural(items.length, 'article', 'articles')}`, body: items[0].title, covers: [],
        target: items.length === 1 ? { pathname: '/insights/[slug]', params: { slug: items[0].slug } } : { pathname: '/insights' },
    }));
}

/** One digest of the last day, so headlines never push people's own activity off the page. */
export function newsUpdate(items: { title: string; publishedAt: string; image?: string }[], now = Date.now()): Update[] {
    const fresh = items.filter(item => now - Date.parse(item.publishedAt) < 86_400_000);
    if (!fresh.length) return [];
    return [{
        id: 'news', kind: 'news', created_at: fresh[0].publishedAt, followed: false, name: 'Science wire',
        action: `has ${plural(fresh.length, 'story', 'stories')} from the last 24 hours`, body: fresh[0].title,
        covers: fresh.flatMap(item => item.image ?? []).slice(0, COVERS), target: { pathname: '/insights' },
    }];
}

export function welcomeUpdate(joinedAt?: string): Update[] {
    if (!joinedAt || !Number.isFinite(Date.parse(joinedAt))) return [];
    return [{
        id: 'welcome', kind: 'welcome', created_at: joinedAt, followed: false, name: 'Welcome to Datariot', action: '',
        body: 'Follow people you like: their new clips and theses will show up on this page.', covers: [], target: { pathname: '/' },
    }];
}

async function platformUpdates(client: SupabaseClient, viewerId?: string): Promise<Update[]> {
    const clipFields = 'id,user_id,title,url,s3_url,thumbnail_url,created_at';
    const follows = viewerId ? await client.from('follows').select('following_id').eq('follower_id', viewerId).limit(500) : { data: [], error: null };
    if (follows.error) throw follows.error;
    const ids = (follows.data ?? []).map(row => row.following_id as string).filter(id => id && id !== viewerId);
    const nothing = Promise.resolve({ data: [], error: null });
    const [latest, clips, theses] = await Promise.all([
        client.from('videos').select(clipFields).order('created_at', { ascending: false }).limit(40),
        ids.length ? client.from('videos').select(clipFields).in('user_id', ids).order('created_at', { ascending: false }).limit(40) : nothing,
        ids.length ? client.from('posts').select('id,user_id,content,description,created_at').eq('is_published', true).in('user_id', ids).order('created_at', { ascending: false }).limit(20) : nothing,
    ]);
    const error = latest.error || clips.error || theses.error;
    if (error) throw error;
    const rows = [...clips.data ?? [], ...latest.data ?? []] as ClipRow[];
    const posts = (theses.data ?? []) as ThesisRow[];
    const people = [...new Set([...rows, ...posts].map(row => row.user_id).filter(Boolean))];
    if (!people.length) return [];
    const profiles = await client.from('profiles').select('id,username,display_name,avatar_url').in('id', people);
    if (profiles.error) throw profiles.error;
    const authors = new Map((profiles.data as Author[]).map(profile => [profile.id, profile]));
    return [...clipUpdates(rows, authors, new Set(ids), viewerId), ...thesisUpdates(posts, authors)];
}

/** Each source may fail on its own; the others still show. The bell only needs `brief`: no headlines, no articles. */
export async function fetchUpdates({ client, viewerId, joinedAt, origin, brief = false, members = async () => [] }: {
    client: SupabaseClient | null; viewerId?: string; joinedAt?: string; origin: string; brief?: boolean; members?: () => Promise<MemberClipRow[]>;
}): Promise<Update[]> {
    const offline = async () => backupUpdates(await members().catch(() => []));
    const [platform, news, insights] = await Promise.all([
        client ? platformUpdates(client, viewerId).catch(error => (isServiceOutage(error?.message) ? offline() : [])) : offline(),
        brief ? [] : fetch(origin + NEWS_ENDPOINT).then(response => response.json()).then(data => newsUpdate(Array.isArray(data.items) ? data.items : [])).catch(() => []),
        // Loaded on demand: the articles are long and most visits never open this page.
        brief ? [] : import('../insights/index.ts').then(module => insightUpdates(module.INSIGHTS)).catch(() => []),
    ]);
    return [...platform, ...news, ...insights, ...welcomeUpdate(joinedAt)].sort(byNewest);
}

/**
 * Personal activity and updates in one timeline. While older activity is still unloaded, updates older than the last
 * loaded row wait, so nothing jumps in above what the reader has already passed.
 */
export function mergeTimeline<T extends { created_at: string }>(items: T[], updates: Update[], hasMore: boolean): (T | Update)[] {
    const last = items.at(-1);
    const oldest = hasMore && last ? Date.parse(last.created_at) : -Infinity;
    return [...items, ...updates.filter(update => Date.parse(update.created_at) >= oldest)].sort(byNewest);
}
