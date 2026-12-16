import { navigationColors } from '../Navigation/navigationColors';
import React, { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { usePalette } from '../../design-system/palette';
import type { Video } from '../../lib/supabase/hooks/useVideos';
import type { Post } from '../../lib/supabase/hooks/usePosts';
import { formatActivity, summarizeActivity } from '../../lib/utils/creatorActivity';

type Props = {
    videos: Video[]; posts: Post[]; loading: boolean; error: boolean; partial: boolean;
    onPress: () => void; onTheses: () => void; onCreate: () => void;
};

export function CreatorActivityCard({ videos, posts, loading, error, partial, onPress, onTheses, onCreate }: Props) {
    const p = usePalette();
    const { ink } = navigationColors(p.isDark);
    const [hovered, setHovered] = useState<string | null>(null);
    const [focused, setFocused] = useState<string | null>(null);
    const totals = summarizeActivity(videos, posts);
    const empty = !loading && !error && videos.length === 0;
    const rows = [
        { key: 'clips', icon: 'analytics-outline' as const, title: empty ? 'Publish your first clip' : 'Clip insights',
            detail: error ? 'Couldn’t update · Open to retry' : loading ? 'Updating activity…'
                : empty ? 'Start building your audience' : `${videos.length}${partial ? '+' : ''} ${videos.length === 1 && !partial ? 'clip' : 'clips'} · ${formatActivity(totals.views)} views`,
            action: empty ? onCreate : onPress },
        { key: 'theses', icon: 'chatbubbles-outline' as const, title: 'Conversations',
            detail: loading ? 'Updating conversations…' : `${posts.length} ${posts.length === 1 ? 'thesis' : 'theses'} · ${formatActivity(totals.thesisReplies)} replies`, action: onTheses },
    ];
    return <View testID="creator-activity" style={[s.panel, { backgroundColor: p.card }]}>
        <View style={s.heading}>
            <Text style={{ color: p.text, fontFamily: p.fonts.semibold, fontSize: 13 }}>Creator activity</Text>
            <View style={s.private}><Ionicons name="lock-closed-outline" size={10} color={p.faint} />
                <Text style={{ color: p.faint, fontFamily: p.fonts.regular, fontSize: 10 }}>Only you</Text></View>
        </View>
        {rows.map(row => {
            const active = hovered === row.key || focused === row.key;
            return <Pressable key={row.key} accessibilityRole="button" accessibilityLabel={`${row.title}. ${row.detail}`} onPress={row.action}
                onHoverIn={() => setHovered(row.key)} onHoverOut={() => setHovered(null)} onFocus={() => setFocused(row.key)} onBlur={() => setFocused(null)}
                style={({ pressed }) => [s.row, { backgroundColor: active ? p.cardHigh : 'transparent', opacity: pressed ? 0.7 : 1 }]}>
                <Ionicons name={row.icon} size={20} color={ink} />
                <View style={s.copy}>
                    <Text style={{ color: p.text, fontFamily: p.fonts.medium, fontSize: 12 }}>{row.title}</Text>
                    <Text numberOfLines={1} style={{ color: p.sub, fontFamily: p.fonts.regular, fontSize: 11 }}>{row.detail}</Text>
                </View>
                <Ionicons name="arrow-forward" size={15} color={active ? p.text : p.faint} />
            </Pressable>;
        })}
    </View>;
}
const s = StyleSheet.create({
    panel: { width: 326, maxWidth: '100%', borderRadius: 16, padding: 12, gap: 2 },
    heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 6, paddingBottom: 8 },
    private: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 8, paddingVertical: 9, borderRadius: 10, minHeight: 48 },
    copy: { flex: 1, minWidth: 0, gap: 4 },
});
