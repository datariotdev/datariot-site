import type { SupabaseClient } from '@supabase/supabase-js';
import { BACKUP_CLIPS, isServiceOutage, OWN_PROFILES } from '../feed/backupClips.ts';
import { playableFeedRecord } from '../utils/feed.ts';

/** A row for the "All activity" tab that nobody had to send: what people publish, and what is new on Datariot. */
export interface Update {
    id: string;
    type: 'clip' | 'thesis' | 'update';
    created_at: string;
    name: string;
    avatarUrl?: string | null;
    /** Shown with the Datariot logo. */
    ours?: boolean;
    action: string;
    body: string;
    target: { pathname: string; params?: Record<string, string> };
}

interface ClipRow { id: string; user_id: string; title: string | null; url?: string | null; s3_url?: string | null; created_at: string }
interface ThesisRow { id: string; user_id: string; content: string | null; created_at: string }
interface Author { id: string; username: string | null; display_name: string | null; avatar_url: string | null }
/** A clip published while the database is offline. `authorId` is only filled for the reader's own. */
export interface MemberClipRow { id: string; author: string; authorId: string; profileId?: string; title: string; createdAt: string }

/** People the reader does not follow get a few rows, so they never crowd out the ones they do. */
const OTHERS = 5;
/** When the clips in backupClips.ts went live: each batch by its first number, newest first. */
const BACKUP_BATCHES = [{ from: 181, at: '2026-12-28T16:29:00Z' }, { from: 148, at: '2026-12-28T15:50:00Z' }, { from: 0, at: '2026-12-27T19:54:40Z' }] as const;
const batchOf = (id: string) => BACKUP_BATCHES.find(batch => Number(id.slice(-12)) >= batch.from)!.at;

/** What changed on the site. Add a line when something new ships; the date is the day it went live. */
export const RELEASES: readonly { at: string; action: string; body: string }[] = [
    { at: '2026-12-28T15:03:28Z', action: 'now opens creator profiles from clips', body: 'Tap a name while you watch to see everything that creator has posted.' },
    { at: '2026-12-28T09:32:27Z', action: 'added gestures to clips', body: 'Double tap to like, hold for 2× speed, swipe left for comments.' },
    { at: '2026-12-21T11:17:46Z', action: 'is now open to everyone', body: 'Watch without an account and sign up without an invite.' },
];

const newClips = (count: number) => (count === 1 ? 'a new clip' : `${count} new clips`);
const byNewest = (a: { created_at: string }, b: { created_at: string }) => Date.parse(b.created_at) - Date.parse(a.created_at);

function groupBy<T>(rows: T[], key: (row: T) => string): T[][] {
    const groups = new Map<string, T[]>();
    for (const row of rows) groups.set(key(row), [...groups.get(key(row)) ?? [], row]);
    return [...groups.values()];
}

const watch = (id: string) => ({ pathname: '/video-player', params: { videoId: id, initialVideoId: id } });
const profile = (id: string) => ({ pathname: '/user/[id]', params: { id } });

/** One row per author and day: "posted 3 new clips", not three rows. */
export function clipUpdates(rows: ClipRow[], authors: Map<string, Author>, following: ReadonlySet<string>, viewerId?: string): Update[] {
    const unique = [...new Map(rows.map(row => [row.id, row])).values()]
        .filter(row => row.user_id !== viewerId && row.title?.trim() && playableFeedRecord(row) && authors.has(row.user_id))
        .sort(byNewest);
    let others = 0;
    return groupBy(unique, row => `${row.user_id} ${new Date(row.created_at).toDateString()}`)
        .filter(([row]) => following.has(row.user_id) || others++ < OTHERS)
        .map((group): Update => {
            const [latest] = group;
            const author = authors.get(latest.user_id)!;
            return {
                id: `clips-${latest.id}`, type: 'clip', created_at: latest.created_at,
                name: author.display_name || author.username || 'Creator', avatarUrl: author.avatar_url, ours: OWN_PROFILES.has(author.id),
                action: `posted ${newClips(group.length)}`, body: latest.title!.trim(), target: group.length === 1 ? watch(latest.id) : profile(author.id),
            };
        });
}

export function thesisUpdates(rows: ThesisRow[], authors: Map<string, Author>, following: ReadonlySet<string>, viewerId?: string): Update[] {
    let others = 0;
    return [...new Map(rows.map(row => [row.id, row])).values()].sort(byNewest).flatMap((row): Update[] => {
        const author = authors.get(row.user_id);
        const text = (row.content || '').replace(/\s+/g, ' ').trim();
        if (!author || !text || row.user_id === viewerId || !(following.has(author.id) || others++ < OTHERS)) return [];
        return [{
            id: `thesis-${row.id}`, type: 'thesis', created_at: row.created_at, name: author.display_name || author.username || 'Creator', avatarUrl: author.avatar_url,
            ours: OWN_PROFILES.has(author.id), action: 'published a thesis', body: text.slice(0, 200), target: { pathname: '/debate/[id]', params: { id: row.id } },
        }];
    });
}

/** The same while the database is offline: what members published, and the clips of Datariot's own channels. */
export function offlineUpdates(members: MemberClipRow[] = []): Update[] {
    const posted = members.filter(clip => !clip.authorId && clip.title.trim()).map(clip => ({ ...clip, created_at: clip.createdAt })).sort(byNewest);
    return [
        ...groupBy(posted, clip => `${clip.profileId || clip.author} ${new Date(clip.createdAt).toDateString()}`).slice(0, OTHERS).map((group): Update => {
            const [latest] = group;
            return {
                id: `clips-${latest.id}`, type: 'clip', created_at: latest.createdAt, name: latest.author || 'Creator',
                action: `posted ${newClips(group.length)}`, body: latest.title.trim(),
                target: group.length > 1 && latest.profileId ? profile(latest.profileId) : watch(latest.id),
            };
        }),
        // One row per channel: its latest batch, with that day's date and count.
        ...groupBy([...BACKUP_CLIPS], clip => clip.profileId || '').map((clips): Update => {
            const at = clips.map(clip => batchOf(clip.id)).sort().at(-1)!;
            const latest = clips.filter(clip => batchOf(clip.id) === at);
            return {
                id: `channel-${latest[0].profileId}`, type: 'clip', created_at: at, name: latest[0].author, ours: true,
                action: `posted ${newClips(latest.length)}`, body: latest[0].title, target: profile(latest[0].profileId!),
            };
        }),
    ];
}

export const releaseUpdates = (): Update[] => RELEASES.map(({ at, action, body }) => ({
    id: `release-${at}`, type: 'update', created_at: at, name: 'Datariot', ours: true, action, body, target: { pathname: '/' },
}));

async function peopleUpdates(client: SupabaseClient, viewerId?: string): Promise<Update[]> {
    const clipFields = 'id,user_id,title,url,s3_url,created_at';
    const thesisFields = 'id,user_id,content,created_at';
    const follows = viewerId ? await client.from('follows').select('following_id').eq('follower_id', viewerId).limit(500) : { data: [], error: null };
    if (follows.error) throw follows.error;
    const ids = (follows.data ?? []).map(row => row.following_id as string).filter(id => id && id !== viewerId);
    const clips = () => client.from('videos').select(clipFields);
    const theses = () => client.from('posts').select(thesisFields).eq('is_published', true);
    const nothing = Promise.resolve({ data: [], error: null });
    const answers = await Promise.all([
        clips().order('created_at', { ascending: false }).limit(40),
        ids.length ? clips().in('user_id', ids).order('created_at', { ascending: false }).limit(40) : nothing,
        theses().order('created_at', { ascending: false }).limit(20),
        ids.length ? theses().in('user_id', ids).order('created_at', { ascending: false }).limit(20) : nothing,
    ]);
    const failed = answers.find(answer => answer.error);
    if (failed) throw failed.error;
    const videos = [...answers[0].data ?? [], ...answers[1].data ?? []] as ClipRow[];
    const posts = [...answers[2].data ?? [], ...answers[3].data ?? []] as ThesisRow[];
    const people = [...new Set([...videos, ...posts].map(row => row.user_id).filter(Boolean))];
    if (!people.length) return [];
    const profiles = await client.from('profiles').select('id,username,display_name,avatar_url').in('id', people);
    if (profiles.error) throw profiles.error;
    const authors = new Map((profiles.data as Author[]).map(author => [author.id, author]));
    const following = new Set(ids);
    return [...clipUpdates(videos, authors, following, viewerId), ...thesisUpdates(posts, authors, following, viewerId)];
}

export async function fetchUpdates({ client, viewerId, members }: { client: SupabaseClient | null; viewerId?: string; members: () => Promise<MemberClipRow[]> }): Promise<Update[]> {
    const offline = async () => offlineUpdates(await members().catch(() => []));
    const people = client ? await peopleUpdates(client, viewerId).catch(error => (isServiceOutage(error?.message) ? offline() : [])) : await offline();
    return [...people, ...releaseUpdates()].sort(byNewest);
}

/**
 * Personal activity and updates in one list. While older activity is still unloaded, updates older than the last
 * loaded row wait, so nothing jumps in above what the reader has already passed.
 */
export function mergeTimeline<T extends { created_at: string }>(items: T[], updates: Update[], hasMore: boolean): (T | Update)[] {
    const last = items.at(-1);
    const oldest = hasMore && last ? Date.parse(last.created_at) : -Infinity;
    return [...items, ...updates.filter(update => Date.parse(update.created_at) >= oldest)].sort(byNewest);
}
