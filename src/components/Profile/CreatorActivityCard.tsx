/** @jsxImportSource react */
import React from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { TechIcon } from '../UI/TechIcon';
import { usePalette } from '../../design-system/palette';
import { navigationColors } from '../Navigation/navigationColors';
import { formatActivity, summarizeActivity, type ActivityVideo } from '../../lib/utils/creatorActivity';

type Props = {
    videos: ActivityVideo[] | null;
    compact: boolean;
    loading: boolean;
    onRetry: () => void;
    onPress: () => void;
};

export function CreatorActivityCard({ videos, compact, loading, onRetry, onPress }: Props) {
    const p = usePalette();
    const { ink } = navigationColors(p.isDark);
    const { width } = useWindowDimensions();
    const narrow = compact && width < 370;
    const totals = React.useMemo(() => videos && summarizeActivity(videos, []), [videos]);
    const metrics = [
        { label: 'Views', icon: 'play', value: totals?.views },
        { label: 'Likes', icon: 'spark', value: totals?.likes },
        { label: 'Replies', icon: 'reply', value: totals?.replies },
        { label: 'Saves', icon: 'bookmark', value: totals?.saves },
    ] as const;
    // Large counts need the room the caption takes.
    const big = metrics.some(m => (m.value ?? 0) >= 1000);
    const failed = !totals && !loading;
    const busy = !totals && loading;
    const description = failed ? 'Video analytics unavailable. Tap to retry.' : busy ? 'Loading video analytics'
        : 'Open all-time video analytics. ' + metrics.map(m => m.value?.toLocaleString('en') + ' ' + m.label).join(', ');

    return (
        <Pressable testID="creator-activity" accessibilityRole="button" accessibilityLabel={description}
            disabled={busy} accessibilityState={{ busy, disabled: busy }}
            onPress={failed ? onRetry : onPress}
            style={({ pressed }) => [
                s.panel, compact && s.mobile, narrow && s.narrow,
                { backgroundColor: pressed ? p.cardHigh : p.isDark ? '#141C29' : '#EDF3FA' },
            ]}>
            {failed ? <Text numberOfLines={1} style={[s.error, { color: p.sub, fontFamily: p.fonts.regular }]}>Couldn’t load video stats.</Text> :
                <View style={[s.metrics, narrow && s.metricsNarrow]}>
                    {metrics.map(({ label, icon, value }) => (
                        <View key={label} style={s.metric}>
                            <TechIcon name={icon} size={narrow ? 14 : 16} color={ink} filled={icon === 'spark'} />
                            <Text numberOfLines={1} style={[s.value, { color: ink, fontFamily: p.fonts.semibold, fontSize: narrow ? 14 : 15.5 }]}>
                                {value === undefined ? '—' : value < 1000 ? String(value) : formatActivity(value)}
                            </Text>
                        </View>
                    ))}
                </View>}
            <View style={s.link}>
                {!narrow && !big && <Text style={[s.caption, { fontFamily: p.fonts.medium, color: p.sub }]}>{failed ? 'Retry' : 'All time'}</Text>}
                {failed ? <Feather name="refresh-cw" size={14} color={ink} />
                    : <TechIcon name="out" size={14} color={ink} strokeWidth={1.9} />}
            </View>
        </Pressable>
    );
}

const s = StyleSheet.create({
    panel: { width: 336, maxWidth: '100%', minHeight: 44, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10,
        flexDirection: 'row', alignItems: 'center', gap: 12 },
    mobile: { width: '100%', marginTop: 14, marginBottom: 2 },
    narrow: { paddingHorizontal: 10, gap: 8 },
    metrics: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 18, minWidth: 0 },
    metricsNarrow: { gap: 12 },
    metric: { flexDirection: 'row', alignItems: 'center', gap: 5, minWidth: 0 },
    value: { fontVariant: ['tabular-nums'], letterSpacing: -0.2, lineHeight: 20 },
    link: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    caption: { fontSize: 12.5, lineHeight: 17 },
    error: { flex: 1, fontSize: 14, lineHeight: 20 },
});
