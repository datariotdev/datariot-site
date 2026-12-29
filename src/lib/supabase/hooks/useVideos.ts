import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../client';
import { useAuth } from './useAuth';
import { encodeVideoUrl } from '../../utils/url';
import { feedSearchTerm, isDatariotVideoUrl } from '../../utils/feed';
import { featuredFirst, onlyShown } from '../../feed/featured';
import { arenaFirst, BACKUP_CLIPS, backupClips, isServiceOutage } from '../../feed/backupClips';
import { memberClips } from '../../feed/memberClips';
import { clipsBy } from '../../feed/offlineProfile';
import { savedOnDevice, saveOnDevice } from '../../feed/savedOnDevice';
import { social } from '../../firebase/social';
import { clipSeconds } from '../../utils/duration';
import { embeddedCount, VIDEO_COUNTS } from '../../utils/engagement';
import { videoTitle } from '../../utils/videoTitle';
import { ANIMATED_SHORTS_CATEGORY, ANIMATED_SHORTS_ENABLED } from '../../constants/categories';

export interface Video {
    id: string;
    videoUrl: string;
    title: string;
    description: string;
    author: string;
    authorId: string;
    /** Where the author's name leads when `authorId` is empty: clips shown while the main database is offline. */
    profileId?: string;
    avatarUrl?: string;
    hashtag?: string;
    progress?: { current: number; total: number };
    likes: number;
    comments: number;
    saved: number;
    views: number;
    shares: number;
    isLiked: boolean;
    isSaved: boolean;
    isFollowing: boolean;
    thumbnailUrl?: string; // Optional thumbnail URL
    duration?: number;
    analysisExpiresAt?: string;
    category?: string;
    dnaRationale?: string;
    isHighSynergy?: boolean;
    dnaMatch?: number;
    logicStats?: {
        forScore: number;
        againstScore: number;
        forPercentage: number;
    };
}

export type FeedType = 'trending' | 'following' | 'ai' | 'user' | 'search' | 'saved';

interface UseVideosProps {
    type: FeedType;
    userId?: string;
    videoId?: string;
    searchQuery?: string;
    hashtag?: string;
    category?: string;
    sort?: 'recent' | 'popular';
}

function getPlaybackUrl(video: { url?: string | null; s3_url?: string | null }) {
    return [video.url?.trim(), video.s3_url?.trim()].find(url => url && isDatariotVideoUrl(url));
}

export function useVideos({ type, userId, videoId, searchQuery, hashtag, category, sort = 'recent' }: UseVideosProps) {
    const { user, loading: authLoading } = useAuth();
    // The user object is replaced on every token refresh; only a different account should reload the feed.
    const viewerId = user?.id;
    const standIn = user?.app_metadata?.provider === 'backup';
    const [videos, setVideos] = useState<Video[]>([]);
    const [loading, setLoading] = useState(true);
    const [fetchError, setFetchError] = useState<string | null>(null);
    /** The database is down and the feed shows Datariot's backup clips instead. */
    const [offline, setOffline] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [page, setPage] = useState(0);
    const [hasMore, setHasMore] = useState(true);
    // Order of the ranked feed or of the saved list, fetched once per refresh and paged locally.
    const listOrder = useRef<{ key: string; ids: string[] } | null>(null);
    // Answers that belong to an earlier topic, search or account are dropped.
    const generation = useRef(0);
    const loadingMore = useRef(false);
    const pending = useRef(new Set<string>());

    const formatVideo = useCallback((video: any, profile: any, relations: { liked: boolean; saved: boolean; following: boolean }): Video => {
        const authorName = profile?.display_name || profile?.username || profile?.nickname || 'Unknown';

        return {
            id: video.id,
            videoUrl: encodeVideoUrl(getPlaybackUrl(video)) || '',
            title: videoTitle(video.title, video.category),
            description: video.description || '',
            author: authorName,
            authorId: video.user_id || '',
            avatarUrl: profile?.avatar_url || undefined,
            likes: embeddedCount(video.stars),
            comments: embeddedCount(video.replies),
            saved: relations.saved ? 1 : 0,
            views: video.views_count || video.views || 0,
            shares: video.shares_count || video.shares || 0,
            isLiked: relations.liked,
            isSaved: relations.saved,
            isFollowing: relations.following,
            thumbnailUrl: video.thumbnail_url || video.thumbnail || undefined,
            duration: clipSeconds(video.duration),
            analysisExpiresAt: video.orvelis_clip_badges?.expires_at,
            category: video.category || null,
            // The feed order already reflects each viewer's interests; no invented match scores.
            isHighSynergy: true,
        };
    }, []);

    const fetchVideos = useCallback(async (pageNum: number, isRefresh: boolean = false) => {
        if (!supabase) {
            setFetchError('Video service is not configured');
            setLoading(false);
            setRefreshing(false);
            return;
        }
        const token = pageNum === 0 ? ++generation.current : generation.current;
        const isCurrent = () => token === generation.current;
        if ((type === 'user' && !userId) || (type === 'saved' && !viewerId)) {
            setVideos([]);
            setHasMore(false);
            setLoading(false);
            setRefreshing(false);
            return;
        }
        try {
            setFetchError(null);
            setError(null);
            if (!isRefresh) setLoading(true);

            const select = `*,orvelis_clip_badges(expires_at),${VIDEO_COUNTS}`;
            const ranked = type === 'trending' && !userId && !videoId && !searchQuery && !hashtag && sort === 'recent';
            const orderKey = ranked ? `ranked:${category || ''}` : type === 'saved' ? `saved:${viewerId}` : null;
            if (orderKey && (pageNum === 0 || listOrder.current?.key !== orderKey)) {
                let ids: string[];
                if (ranked) {
                    // Order the main feed by watch time, finishes, skips, likes, saves and the viewer's interests.
                    const [{ data: rankData, error: rankError }, { data: shown, count: shownCount }] = await Promise.all([
                        supabase.rpc('ranked_video_feed', { p_category: category ?? null }),
                        supabase.from('videos').select('id', { count: 'exact' }).limit(1000),
                    ]);
                    if (rankError) console.warn('[useVideos] Ranking unavailable, showing newest first:', rankError.message);
                    ids = (rankData as { video_id: string; rank_index: number }[] | null ?? [])
                        .slice()
                        .sort((a, b) => a.rank_index - b.rank_index)
                        .map(row => row.video_id);
                    // The ranking also counts clips hidden from readers; left in, they would leave pages almost empty.
                    if (shown && shown.length === shownCount) ids = onlyShown(ids, shown.map((row: { id: string }) => row.id));
                    if (!category) ids = featuredFirst(ids);
                } else {
                    const { data: savedRows, error: savedError } = await supabase.from('save_actions')
                        .select('video_id').eq('user_id', viewerId).order('created_at', { ascending: false });
                    if (savedError) throw savedError;
                    ids = (savedRows ?? []).map((row: any) => row.video_id);
                }
                if (!isCurrent()) return;
                listOrder.current = { key: orderKey, ids };
            }
            const order = orderKey ? listOrder.current?.ids ?? [] : [];

            let videoData: any[] | null;
            let videoError: unknown;
            let more: boolean;
            if (order.length > 0 || type === 'saved') {
                const pageIds = order.slice(pageNum * 12, (pageNum + 1) * 12);
                const position = new Map(pageIds.map((id, index) => [id, index]));
                const result = pageIds.length > 0
                    ? await supabase.from('videos').select(select).in('id', pageIds)
                    : { data: [], error: null };
                videoError = result.error;
                videoData = (result.data ?? []).sort((a: any, b: any) => (position.get(a.id) ?? 0) - (position.get(b.id) ?? 0));
                more = (pageNum + 1) * 12 < order.length;
            } else {
                // Newest first: profiles, search, hashtags, and the fallback when ranking is unavailable.
                let query = supabase
                    .from('videos')
                    .select(select);

                if (sort === 'popular') {
                    query = query.order('views_count', { ascending: false, nullsFirst: false });
                } else {
                    query = query.order('created_at', { ascending: false });
                }

                if (userId) {
                    query = query.eq('user_id', userId);
                }
                if (videoId) query = query.eq('id', videoId);

                const searchTerm = feedSearchTerm(searchQuery || '');
                if (hashtag) {
                    query = query.textSearch('description', `'${hashtag.replace(/[^\p{L}\p{N}_-]/gu, '')}'`);
                } else if (searchTerm) {
                    query = query.or(`title.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%`);
                }

                if (category) {
                    query = query.eq('category', category);
                }
                if (!ANIMATED_SHORTS_ENABLED || (!category && type !== 'user')) {
                    query = query.or(`category.is.null,category.neq.${ANIMATED_SHORTS_CATEGORY}`);
                }

                const result = await query.range(pageNum * 12, (pageNum + 1) * 12 - 1); // Load 12 at a time
                videoError = result.error;
                videoData = result.data;
                more = (result.data?.length ?? 0) === 12;
            }

            if (!isCurrent()) return;
            if (videoError) throw videoError;
            setOffline(false);
            if (!videoData) {
                if (isRefresh) setVideos([]);
                return;
            }

            // 2. Parallelize dependent fetches: authors and the viewer's own likes, saves and follows
            const userIds = [...new Set(videoData.map((v: any) => v.user_id).filter(Boolean))];
            const videoIds = videoData.map((v: any) => v.id);

            const fetchProfilesPromise = (async () => {
                if (userIds.length > 0) {
                    // console.log('Fetching profiles for userIds:', userIds.length);
                    const { data: profileData, error: profileError } = await supabase
                        .from('profiles')
                        .select('*')
                        .in('id', userIds);

                    if (profileError) {
                        console.error('Profile fetch error:', profileError);
                        return {};
                    }
                    return (profileData || []).reduce((acc: any, p: any) => {
                        acc[p.id] = p;
                        return acc;
                    }, {});
                }
                return {};
            })();

            const ownRows = async (table: string, column: string, owner: string, ids: string[]) => {
                if (!viewerId || !ids.length) return new Set<string>();
                const { data: rows, error: rowsError } = await supabase.from(table)
                    .select(column).eq(owner, viewerId).in(column, ids);
                // The clips matter more than their marks: never fail the feed over these.
                if (rowsError) console.warn(`[useVideos] Couldn’t read own ${table}:`, rowsError.message);
                return new Set<string>((rows ?? []).map((row: any) => row[column]));
            };

            // Fetch Logic Stats (Who's Winning) for these videos
            const fetchLogicStatsPromise = (async () => {
                const urls = videoData.map(getPlaybackUrl).filter(Boolean);
                if (urls.length === 0) return {};

                // 1. Find posts matching these video URLs
                const { data: postData } = await supabase
                    .from('posts')
                    .select('id, video_url')
                    .in('video_url', urls);

                if (!postData || postData.length === 0) return {};

                const postIds = postData.map((p: any) => p.id);
                const urlToPostId: Record<string, string> = {};
                postData.forEach((p: any) => { if (p.video_url) urlToPostId[p.video_url] = p.id; });

                // 2. Fetch comments for these posts
                const { data: commentData } = await supabase
                    .from('comments')
                    .select('post_id, text, likes_count')
                    .in('post_id', postIds);

                const statsMap: Record<string, { forScore: number, againstScore: number }> = {};
                if (commentData) {
                    commentData.forEach((c: any) => {
                        const pid = c.post_id;
                        if (!statsMap[pid]) statsMap[pid] = { forScore: 0, againstScore: 0 };
                        const text = c.text || '';
                        if (text.startsWith('FOR:|')) statsMap[pid].forScore += c.likes_count || 0;
                        else if (text.startsWith('AGAINST:|')) statsMap[pid].againstScore += c.likes_count || 0;
                    });
                }

                // 3. Map back to video URLs
                const finalMap: Record<string, any> = {};
                Object.entries(urlToPostId).forEach(([url, pid]) => {
                    if (statsMap[pid]) {
                        const s = statsMap[pid];
                        finalMap[url] = {
                            forScore: s.forScore,
                            againstScore: s.againstScore,
                            forPercentage: (s.forScore + s.againstScore) > 0 ? (s.forScore / (s.forScore + s.againstScore)) * 100 : 50
                        };
                    }
                });
                return finalMap;
            })();

            const [profilesMap, liked, saved, followed, videoLogicMap] = await Promise.all([
                fetchProfilesPromise,
                ownRows('likes', 'video_id', 'user_id', videoIds),
                ownRows('save_actions', 'video_id', 'user_id', videoIds),
                ownRows('follows', 'following_id', 'follower_id', userIds),
                fetchLogicStatsPromise
            ]);
            if (!isCurrent()) return;

            // 4. Format videos - filter for "real" user-uploaded content
            const placeholderPatterns = [
                'BigBuckBunny',
                'ElephantsDream',
                'gtv-videos-bucket',
                'commondatastorage.googleapis.com',
                '/sample/',
                'big-buck-bunny'
            ];

            const formattedVideos = videoData
                .map((v: any) => {
                    const formatted = formatVideo(v, profilesMap[v.user_id], {
                        liked: liked.has(v.id), saved: saved.has(v.id), following: followed.has(v.user_id),
                    });
                    const videoUrl = getPlaybackUrl(v);
                    if (videoUrl && videoLogicMap[videoUrl]) {
                        formatted.logicStats = videoLogicMap[videoUrl];
                    }
                    return formatted;
                })
                .filter((v: Video) => {
                    // Only serve videos hosted in Datariot's own storage; external sources are excluded.
                    if (!v.videoUrl || !isDatariotVideoUrl(v.videoUrl)) return false;

                    if (type === 'user') return true;

                    // Must have a valid author/user ID to be considered "user-uploaded"
                    if (!v.authorId || v.authorId === '00000000-0000-0000-0000-000000000000') return false;

                    // Check if it's a known test sample
                    const isTestSample = placeholderPatterns.some(pattern =>
                        v.videoUrl.toLowerCase().includes(pattern.toLowerCase())
                    );
                    if (isTestSample) return false;

                    return !v.videoUrl.includes('placeholder');
                });

            if (isRefresh) {
                setVideos(formattedVideos);
            } else {
                setVideos(prev => {
                    const existingIds = new Set(prev.map(v => v.id));
                    const newUnique = formattedVideos.filter((v: Video) => !existingIds.has(v.id));
                    return [...prev, ...newUnique];
                });
            }

            setHasMore(more);
        } catch (err: any) {
            if (!isCurrent()) return;
            console.error('Error fetching videos:', err);
            const msg = err instanceof Error ? err.message : (err?.message || 'Failed to load videos');
            // Keep the public feed playing through an outage. Only stand-in accounts have their own clips and saves then.
            const publicFeed = !userId && (type === 'trending' || type === 'search' || type === 'ai');
            const ownLibrary = standIn && (type === 'saved' || userId === viewerId);
            const creatorLibrary = type === 'user' && !!userId;
            if (pageNum === 0 && (publicFeed || ownLibrary || creatorLibrary) && isServiceOutage(msg)) {
                const [saved, members] = await Promise.all([standIn && viewerId ? savedOnDevice(viewerId) : [] as string[], memberClips(standIn ? viewerId : undefined)]);
                if (!isCurrent()) return;
                const library = backupClips({ category, search: searchQuery || hashtag, videoId }, members);
                const clips = type === 'saved' ? saved.flatMap(id => [...members, ...BACKUP_CLIPS].find(clip => clip.id === id) ?? [])
                    : userId ? clipsBy(userId, members) : type === 'ai' ? arenaFirst(library) : library;
                setOffline(true);
                setVideos(clips.map(clip => saved.includes(clip.id) ? { ...clip, isSaved: true, saved: 1 } : clip));
                setHasMore(false);
                if (social.available) void social.likes().then(({ counts, mine }) => {
                    if (!isCurrent()) return;
                    setVideos(prev => prev.map(v => ({ ...v, isLiked: mine.has(v.id), likes: Math.max(counts[v.id] ?? 0, mine.has(v.id) ? 1 : 0) })));
                }).catch(reason => console.warn('[useVideos] Likes are not available:', reason));
                return;
            }
            setError(msg);
            setFetchError(msg);
        } finally {
            if (isCurrent()) {
                loadingMore.current = false;
                setLoading(false);
                setRefreshing(false);
            }
        }
    }, [type, userId, videoId, searchQuery, hashtag, category, viewerId, standIn, formatVideo, sort]);

    // Saved clips need the account; until it is known they are still loading, not empty.
    const waitingForAccount = type === 'saved' && !viewerId && authLoading;
    const filter = JSON.stringify([type, userId, videoId, searchQuery, hashtag, category, sort]);
    const prevFilterRef = useRef(filter);
    useEffect(() => {
        const filterChanged = prevFilterRef.current !== filter;
        prevFilterRef.current = filter;
        loadingMore.current = false;

        setPage(0);
        if (filterChanged) {
            setVideos([]);
            setLoading(true);
        }
        if (!waitingForAccount) fetchVideos(0, !filterChanged);
        return () => { generation.current++; };
    }, [filter, fetchVideos, waitingForAccount]);

    const loadMore = () => {
        if (!loading && !refreshing && !fetchError && hasMore && !loadingMore.current) {
            loadingMore.current = true;
            const nextPage = page + 1;
            setPage(nextPage);
            fetchVideos(nextPage);
        }
    };

    const refresh = () => {
        setRefreshing(true);
        loadingMore.current = false;
        setPage(0);
        fetchVideos(0, true);
    };

    /** Shows the change at once and takes it back if the server refuses it. Supabase reports errors, it does not throw. */
    const optimistic = async (key: string, apply: (undo: boolean) => void, save: () => PromiseLike<{ error: unknown }>) => {
        if (pending.current.has(key)) return;
        pending.current.add(key);
        apply(false);
        try {
            const result = await save();
            if (result.error) throw result.error;
        } catch (err) {
            console.warn('[useVideos] Change was not saved:', key.split(':')[0], err);
            apply(true);
        } finally {
            pending.current.delete(key);
        }
    };

    const toggleLike = async (videoId: string) => {
        const wasLiked = videos.find(v => v.id === videoId)?.isLiked;
        if (!viewerId || !supabase || wasLiked === undefined) return;
        await optimistic(`like:${videoId}`, undo => {
            const liked = undo ? wasLiked : !wasLiked;
            setVideos(prev => prev.map(v => v.id === videoId && v.isLiked !== liked
                ? { ...v, isLiked: liked, likes: Math.max(0, v.likes + (liked ? 1 : -1)) } : v));
        }, () => offline && social.covers(videoId) ? social.setLike(videoId, !wasLiked) : wasLiked
            ? supabase.from('likes').delete().eq('user_id', viewerId).eq('video_id', videoId)
            : supabase.from('likes').insert({ user_id: viewerId, video_id: videoId }));
    };

    const toggleFollow = async (userIdToFollow: string) => {
        if (!viewerId || !supabase || viewerId === userIdToFollow) return;
        const wasFollowing = videos.some(v => v.authorId === userIdToFollow && v.isFollowing);
        await optimistic(`follow:${userIdToFollow}`, undo => {
            const following = undo ? wasFollowing : !wasFollowing;
            setVideos(prev => prev.map(v => v.authorId === userIdToFollow ? { ...v, isFollowing: following } : v));
        }, () => wasFollowing
            ? supabase.from('follows').delete().eq('follower_id', viewerId).eq('following_id', userIdToFollow)
            : supabase.from('follows').insert({ follower_id: viewerId, following_id: userIdToFollow }));
    };

    const toggleSave = async (videoId: string) => {
        const wasSaved = videos.find(v => v.id === videoId)?.isSaved;
        if (!viewerId || !supabase || wasSaved === undefined) return;
        await optimistic(`save:${videoId}`, undo => {
            const saved = undo ? wasSaved : !wasSaved;
            setVideos(prev => prev.map(v => v.id === videoId ? { ...v, isSaved: saved, saved: saved ? 1 : 0 } : v));
        }, () => offline && standIn && social.covers(videoId) ? saveOnDevice(viewerId, videoId, !wasSaved) : wasSaved
            ? supabase.from('save_actions').delete().eq('user_id', viewerId).eq('video_id', videoId)
            : supabase.from('save_actions').insert({ user_id: viewerId, video_id: videoId }));
    };

    return {
        videos,
        loading,
        fetchError,
        offline,
        refreshing,
        error,
        hasMore,
        loadMore,
        refresh,
        toggleLike,
        toggleSave,
        toggleFollow,
    };
}
