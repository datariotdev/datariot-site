import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../client';
import { useAuth } from './useAuth';
import { encodeVideoUrl } from '../../utils/url';
import { isDatariotVideoUrl } from '../../utils/feed';
import { ANIMATED_SHORTS_CATEGORY, ANIMATED_SHORTS_ENABLED } from '../../constants/categories';

export interface Video {
    id: string;
    videoUrl: string;
    title: string;
    description: string;
    author: string;
    authorId: string;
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

export type FeedType = 'trending' | 'following' | 'ai' | 'user' | 'search';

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
    const { user } = useAuth();
    const [videos, setVideos] = useState<Video[]>([]);
    const [loading, setLoading] = useState(true);
    const [fetchError, setFetchError] = useState<string | null>(null);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [page, setPage] = useState(0);
    const [hasMore, setHasMore] = useState(true);
    // Ranked order for the main feed, fetched once per refresh and paged locally.
    const rankedOrder = useRef<{ category: string; ids: string[] } | null>(null);

    const formatVideo = useCallback((video: any, profile?: any, isLiked: boolean = false): Video => {
        const authorName = profile?.display_name || profile?.username || profile?.nickname || 'Unknown';

        // Sanitize title: remove Russian strings and specific placeholders
        let sanitizedTitle = video.title || '';
        const isPlaceholder = !sanitizedTitle ||
            sanitizedTitle.length <= 2 ||
            sanitizedTitle.toLowerCase().includes('video') ||
            sanitizedTitle.toLowerCase().includes('название') || // "Title" in Russian
            /[а-яА-ЯёЁ]/.test(sanitizedTitle); // Detect any Cyrillic characters

        const finalTitle = video.category === ANIMATED_SHORTS_CATEGORY
            ? (sanitizedTitle.trim() || 'Animated Short')
            : !isPlaceholder ? sanitizedTitle : `Orvelis ${video.category || 'Strategic'} Insight #${video.id.slice(0, 4)}`;

        return {
            id: video.id,
            videoUrl: encodeVideoUrl(getPlaybackUrl(video)) || '',
            title: finalTitle,
            description: video.description || '',
            author: authorName,
            authorId: video.user_id || '',
            avatarUrl: profile?.avatar_url || 'https://i.pravatar.cc/150?u=' + video.user_id,
            likes: video.likes_count || video.likes || 0,
            comments: video.comments_count || video.comments || 0,
            saved: video.saved_count || video.saved || 0,
            views: video.views_count || video.views || 0,
            shares: video.shares_count || video.shares || 0,
            isLiked: isLiked,
            isSaved: false,
            isFollowing: false,
            thumbnailUrl: video.thumbnail_url || video.thumbnail || undefined,
            duration: Number(video.duration) || undefined,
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
        try {
            setFetchError(null);
            if (!isRefresh) setLoading(true);
            setFetchError(null);

            const select = '*,orvelis_clip_badges(expires_at)';
            const ranked = type === 'trending' && !userId && !videoId && !searchQuery && !hashtag && sort === 'recent';
            const rankKey = category || '';
            if (ranked && (pageNum === 0 || rankedOrder.current?.category !== rankKey)) {
                // Order the main feed by watch time, finishes, skips, likes, saves and the viewer's interests.
                const { data: rankData, error: rankError } = await supabase.rpc('ranked_video_feed', { p_category: category ?? null });
                if (rankError) console.warn('[useVideos] Ranking unavailable, showing newest first:', rankError.message);
                const ids = (rankData as { video_id: string; rank_index: number }[] | null ?? [])
                    .slice()
                    .sort((a, b) => a.rank_index - b.rank_index)
                    .map(row => row.video_id);
                rankedOrder.current = { category: rankKey, ids };
            }
            const order = ranked ? rankedOrder.current?.ids ?? [] : [];

            let videoData: any[] | null;
            let videoError: unknown;
            let more: boolean;
            if (order.length > 0) {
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
                    query = query.order('likes', { ascending: false });
                } else {
                    query = query.order('created_at', { ascending: false });
                }

                if (userId) {
                    query = query.eq('user_id', userId);
                }
                if (videoId) query = query.eq('id', videoId);

                if (hashtag) {
                    query = query.textSearch('description', `'${hashtag}'`);
                } else if (searchQuery) {
                    query = query.or(`title.ilike.%${searchQuery}%,description.ilike.%${searchQuery}%`);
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

            if (videoError) throw videoError;
            if (!videoData) {
                if (isRefresh) setVideos([]);
                return;
            }

            // 2. Parallelize dependent fetches (Profiles and Likes)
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

            const fetchLikesPromise = (async () => {
                if (user && videoData.length > 0) {
                    const { data: likeData } = await supabase
                        .from('likes')
                        .select('video_id')
                        .eq('user_id', user.id)
                        .in('video_id', videoIds);

                    const likedSet = new Set<string>();
                    if (likeData) {
                        likeData.forEach((l: any) => likedSet.add(l.video_id));
                    }
                    return likedSet;
                }
                return new Set<string>();
            })();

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

            const [profilesMap, likedVideoIds, videoLogicMap] = await Promise.all([
                fetchProfilesPromise,
                fetchLikesPromise,
                fetchLogicStatsPromise
            ]);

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
                    const formatted = formatVideo(v, profilesMap[v.user_id], likedVideoIds.has(v.id));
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

            // console.log('Formatted and filtered videos:', formattedVideos.length);
            if (formattedVideos.length > 0) {
                console.log('[useVideos] Fetched URLs:', formattedVideos.map((v: Video) => v.videoUrl));
            }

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
            console.error('Error fetching videos:', err);
            const msg = err instanceof Error ? err.message : (err?.message || 'Failed to load videos');
            setError(msg);
            setFetchError(msg);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [type, userId, videoId, searchQuery, hashtag, category, user, formatVideo, sort]);

    const prevFilterRef = useRef({ category, type, searchQuery, hashtag });
    useEffect(() => {
        const filterChanged =
            prevFilterRef.current.category !== category ||
            prevFilterRef.current.type !== type ||
            prevFilterRef.current.searchQuery !== searchQuery ||
            prevFilterRef.current.hashtag !== hashtag;
        prevFilterRef.current = { category, type, searchQuery, hashtag };

        setPage(0);
        if (filterChanged) {
            setVideos([]);
            setLoading(true);
        }
        fetchVideos(0, !filterChanged);
    }, [type, userId, videoId, searchQuery, hashtag, category, user, fetchVideos]);

    const loadMore = () => {
        if (!loading && !refreshing && !fetchError && hasMore) {
            const nextPage = page + 1;
            setPage(nextPage);
            fetchVideos(nextPage);
        }
    };

    const refresh = () => {
        setRefreshing(true);
        setPage(0);
        fetchVideos(0, true);
    };

    const toggleLike = async (videoId: string) => {
        if (!user) return;

        const videoIndex = videos.findIndex(v => v.id === videoId);
        if (videoIndex === -1) return;

        const video = videos[videoIndex];
        const wasLiked = video.isLiked;

        // Optimistic update
        const updatedVideos = [...videos];
        updatedVideos[videoIndex] = {
            ...video,
            isLiked: !wasLiked,
            likes: wasLiked ? Math.max(0, video.likes - 1) : video.likes + 1
        };
        setVideos(updatedVideos);

        try {
            if (!supabase) return;
            if (wasLiked) {
                await supabase
                    .from('likes')
                    .delete()
                    .eq('user_id', user.id)
                    .eq('video_id', videoId);
            } else {
                await supabase
                    .from('likes')
                    .insert({ user_id: user.id, video_id: videoId });
            }
        } catch (error) {
            console.error('Error toggling like:', error);
            // Revert on error
            setVideos(videos);
        }
    };

    const toggleFollow = async (userIdToFollow: string) => {
        if (!user || user.id === userIdToFollow) return;

        const isFollowing = videos.some(v => v.authorId === userIdToFollow && v.isFollowing);

        // Optimistic update for all videos by this author
        setVideos(prev => prev.map(v =>
            v.authorId === userIdToFollow ? { ...v, isFollowing: !isFollowing } : v
        ));

        try {
            if (!supabase) return;
            if (isFollowing) {
                await supabase
                    .from('follows')
                    .delete()
                    .eq('follower_id', user.id)
                    .eq('following_id', userIdToFollow);
            } else {
                await supabase
                    .from('follows')
                    .insert({ follower_id: user.id, following_id: userIdToFollow });
            }
        } catch (error) {
            console.error('Error toggling follow:', error);
            // Revert (harder to revert nested state, maybe just re-fetch or use a more robust state manager)
        }
    };

    const toggleSave = async (videoId: string) => {
        if (!user || !supabase) return;
        const current = videos.find(v => v.id === videoId);
        if (!current) return;
        const wasSaved = current.isSaved;
        setVideos(prev => prev.map(v => v.id === videoId
            ? { ...v, isSaved: !wasSaved, saved: !wasSaved ? v.saved + 1 : Math.max(0, v.saved - 1) }
            : v));
        try {
            if (wasSaved) {
                await supabase.from('save_actions').delete().eq('user_id', user.id).eq('video_id', videoId);
            } else {
                await supabase.from('save_actions').insert({ user_id: user.id, video_id: videoId });
            }
        } catch (err) {
            console.error('Error toggling save:', err);
            setVideos(prev => prev.map(v => v.id === videoId
                ? { ...v, isSaved: wasSaved, saved: wasSaved ? v.saved + 1 : Math.max(0, v.saved - 1) }
                : v));
        }
    };

    return {
        videos,
        loading,
        fetchError,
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
