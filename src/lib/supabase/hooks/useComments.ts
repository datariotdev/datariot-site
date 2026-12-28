import { useState, useCallback, useEffect, useRef } from 'react';
import { supabase } from '../client';
import { useAuth } from './useAuth';
import { isServiceOutage } from '../../feed/backupClips';
import { social } from '../../firebase/social';

export interface Comment {
    id: string;
    authorId: string;
    authorName: string;
    authorAvatar?: string;
    content: string;
    timestamp: string;
    likes: number;
    isLiked: boolean;
    parentId: string | null;
    replies?: Comment[];
}

export function useComments(videoId: string | null, { live = false }: { live?: boolean } = {}) {
    const { user } = useAuth();
    const userId = user?.id;
    const [comments, setComments] = useState<Comment[]>([]);
    const [loading, setLoading] = useState(false);
    const [posting, setPosting] = useState(false);
    const [loaded, setLoaded] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const scope = useRef(videoId);
    const request = useRef(0);
    const hasLoaded = useRef(false);
    const sending = useRef(false);
    const pendingLikes = useRef(new Set<string>());
    /** The main database is down and this conversation lives in Firebase. */
    const standIn = useRef(false);

    const fetchComments = useCallback(async ({ quiet = false }: { quiet?: boolean } = {}) => {
        if (!supabase || !videoId) return;
        const currentRequest = ++request.current;
        const isCurrent = () => scope.current === videoId && request.current === currentRequest;
        if (!quiet) setLoading(true);
        try {
            const { data, error: fetchError } = await supabase
                .from('comments').select('*').eq('video_id', videoId)
                .order('created_at', { ascending: false });
            const outage = Boolean(fetchError) && social.covers(videoId) && isServiceOutage(fetchError?.message);
            if (fetchError && !outage) throw fetchError;
            const rows: any[] = outage ? await social.comments(videoId, userId) : data || [];
            const userIds = [...new Set(rows.map((c: any) => c.user_id))];
            const profilesMap: Record<string, any> = {};
            if (outage) rows.forEach(c => { profilesMap[c.user_id] = { display_name: c.name }; });
            else if (userIds.length > 0) {
                const { data: profiles } = await supabase.from('profiles')
                    .select('id, username, display_name, avatar_url').in('id', userIds);
                profiles?.forEach((p: any) => { profilesMap[p.id] = p; });
            }
            const likedIds = new Set<string>();
            if (userId && rows.length && !outage) {
                const { data: likes } = await supabase.from('comment_likes')
                    .select('comment_id').eq('user_id', userId).in('comment_id', rows.map((c: any) => c.id));
                likes?.forEach((l: any) => likedIds.add(l.comment_id));
            }
            const allComments: Comment[] = rows.map((c: any) => {
                const profile = profilesMap[c.user_id];
                const created = new Date(c.created_at);
                const pad = (n: number) => String(n).padStart(2, '0');
                return {
                    id: c.id, authorId: c.user_id,
                    authorName: profile?.display_name || profile?.username || 'User',
                    authorAvatar: profile?.avatar_url, content: c.text || c.content || '',
                    timestamp: `${pad(created.getDate())}/${pad(created.getMonth() + 1)} ${pad(created.getHours())}:${pad(created.getMinutes())}`,
                    likes: c.likes_count || 0, isLiked: likedIds.has(c.id), parentId: c.parent_id || null,
                };
            });
            const topLevel = allComments.filter(c => !c.parentId);
            const repliesMap: Record<string, Comment[]> = {};
            allComments.filter(c => c.parentId).forEach(c => {
                (repliesMap[c.parentId!] ||= []).push(c);
            });
            topLevel.forEach(c => { c.replies = (repliesMap[c.id] || []).reverse(); });
            if (isCurrent()) {
                standIn.current = outage;
                setComments(topLevel);
                hasLoaded.current = true;
                setLoaded(true);
                if (!quiet) setError(null);
            }
        } catch (err) {
            console.error('Error fetching comments:', err);
            if (isCurrent() && (!quiet || !hasLoaded.current)) setError('Comments couldn’t load. Please try again.');
        } finally {
            if (isCurrent()) setLoading(false);
        }
    }, [videoId, userId]);

    useEffect(() => {
        scope.current = videoId;
        hasLoaded.current = false;
        standIn.current = false;
        // eslint-disable-next-line react-hooks/set-state-in-effect -- Discard data belonging to the previous clip or account.
        setComments([]);
        setLoaded(false);
        setError(null);
        return () => { scope.current = null; request.current += 1; };
    }, [videoId, userId]);

    useEffect(() => {
        if (!live || !videoId || !supabase) return;
        // eslint-disable-next-line react-hooks/set-state-in-effect -- Initial network synchronization for this live subscription.
        void fetchComments();
        let refreshTimer: ReturnType<typeof setTimeout> | undefined;
        const refresh = () => {
            clearTimeout(refreshTimer);
            // Firebase's free plan counts every read, so the stand-in only reloads after an action.
            if (standIn.current) return;
            refreshTimer = setTimeout(() => { void fetchComments({ quiet: true }); }, 150);
        };
        const channel = supabase.channel(`clip-comments:${videoId}:${Math.random().toString(36).slice(2)}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'comments', filter: `video_id=eq.${videoId}` }, refresh)
            .subscribe((status: string) => { if (status === 'SUBSCRIBED') refresh(); });
        // Also covers deployments where comments are not in the Realtime publication,
        // and filtered DELETE events which may not include video_id.
        const interval = setInterval(() => {
            if (typeof document === 'undefined' || document.visibilityState === 'visible') refresh();
        }, 15000);
        const onVisible = () => { if (document.visibilityState === 'visible') refresh(); };
        if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisible);
        return () => {
            clearInterval(interval);
            clearTimeout(refreshTimer);
            if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisible);
            void supabase.removeChannel(channel);
        };
    }, [live, videoId, fetchComments]);

    const postComment = useCallback(async (content: string, parentId?: string) => {
        if (!supabase || !userId || !videoId || !content.trim() || sending.current) return false;
        sending.current = true;
        setPosting(true);
        setError(null);
        try {
            if (standIn.current) await social.addComment(videoId, content.trim(), parentId || null);
            else {
                const { error: postError } = await supabase.from('comments').insert({
                    video_id: videoId, user_id: userId, text: content.trim(), parent_id: parentId || null,
                });
                if (postError) throw postError;
            }
            await fetchComments();
            return true;
        } catch (err) {
            console.error('Error posting comment:', err);
            if (scope.current === videoId) setError('Couldn’t post your comment. Your draft is saved here.');
            return false;
        } finally {
            sending.current = false;
            setPosting(false);
        }
    }, [userId, videoId, fetchComments]);

    const toggleLikeComment = useCallback(async (commentId: string) => {
        if (!supabase || !userId || pendingLikes.current.has(commentId)) return;
        if (standIn.current) { setError('Likes on comments return in early January.'); return; }
        const comment = comments.flatMap(c => [c, ...(c.replies || [])]).find(c => c.id === commentId);
        if (!comment) return;
        pendingLikes.current.add(commentId);
        setError(null);
        const update = (item: Comment, revert = false): Comment => item.id === commentId
            ? { ...item, isLiked: revert ? comment.isLiked : !comment.isLiked,
                likes: revert ? comment.likes : Math.max(0, comment.likes + (comment.isLiked ? -1 : 1)) }
            : { ...item, replies: item.replies?.map(reply => update(reply, revert)) };
        setComments(previous => previous.map(item => update(item)));
        try {
            const result = comment.isLiked
                ? await supabase.from('comment_likes').delete().eq('user_id', userId).eq('comment_id', commentId)
                : await supabase.from('comment_likes').insert({ user_id: userId, comment_id: commentId });
            if (result.error) throw result.error;
        } catch {
            if (scope.current === videoId) {
                setComments(previous => previous.map(item => update(item, true)));
                setError('Couldn’t update this like. Please try again.');
            }
        } finally {
            pendingLikes.current.delete(commentId);
        }
    }, [userId, videoId, comments]);

    const deleteComment = useCallback(async (commentId: string) => {
        if (!supabase || !userId) return;
        const previous = comments;
        setError(null);
        setComments(current => current.filter(c => c.id !== commentId).map(c => ({
            ...c, replies: c.replies?.filter(reply => reply.id !== commentId) || [],
        })));
        try {
            if (standIn.current) await social.removeComment(videoId!, commentId);
            else {
                const { error: deleteError } = await supabase.from('comments').delete().eq('id', commentId).eq('user_id', userId);
                if (deleteError) throw deleteError;
            }
        } catch (err) {
            console.error('Error deleting comment:', err);
            if (scope.current === videoId) {
                setComments(previous);
                setError('Couldn’t delete this comment. Please try again.');
            }
        }
    }, [userId, videoId, comments]);

    return { comments, loading, posting, loaded, error, fetchComments, postComment, toggleLikeComment, deleteComment };
}
