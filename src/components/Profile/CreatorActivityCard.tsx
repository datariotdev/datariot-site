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
            <View style={s.header}>
                <Text style={[s.title, { fontFamily: p.fonts.semibold, color: p.text }]}>Video analytics</Text>
                <View style={s.link}>
                    <Text style={[s.caption, { fontFamily: p.fonts.medium, color: p.sub }]}>{failed ? 'Retry' : 'All time'}</Text>
                    {failed ? <Feather name="refresh-cw" size={15} color={ink} />
                        : <TechIcon name="out" size={15} color={ink} strokeWidth={1.9} />}
                </View>
            </View>
            {failed ? <Text style={[s.error, { color: p.sub, fontFamily: p.fonts.regular }]}>Couldn’t load video stats.</Text> :
                <View style={s.metrics}>
                    {metrics.map(({ label, icon, value }) => (
                        <View key={label} style={s.metric}>
                            <Text numberOfLines={1} adjustsFontSizeToFit style={[s.value, { color: ink, fontFamily: p.fonts.semibold,
                                fontSize: narrow || (value ?? 0) >= 10000 ? 19 : 23 }]}>
                                {value === undefined ? '—' : value < 10000 ? value.toLocaleString('en') : formatActivity(value)}
                            </Text>
                            <View style={s.label}>
                                <TechIcon name={icon} size={narrow ? 15 : 18} color={ink} filled={icon === 'spark'} />
                                <Text numberOfLines={1} style={[s.caption, { color: p.sub, fontFamily: p.fonts.medium, fontSize: narrow ? 11 : 12 }]}>{label}</Text>
                            </View>
                        </View>
                    ))}
                </View>}
        </Pressable>
    );
}

const s = StyleSheet.create({
    panel: { width: 336, maxWidth: '100%', borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14, gap: 13 },
    mobile: { width: '100%', marginTop: 16, marginBottom: 4 },
    narrow: { paddingHorizontal: 10 },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    title: { fontSize: 15, lineHeight: 20, letterSpacing: -0.2 },
    link: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    metrics: { flexDirection: 'row', justifyContent: 'space-between' },
    metric: { width: '23%', minWidth: 0, gap: 3, alignItems: 'center' },
    value: { fontVariant: ['tabular-nums'], letterSpacing: -0.55, lineHeight: 27, maxWidth: '100%' },
    label: { flexDirection: 'row', alignItems: 'center', gap: 4, maxWidth: '100%' },
    caption: { flexShrink: 1, fontSize: 12, lineHeight: 17 },
    error: { fontSize: 14, lineHeight: 20, paddingVertical: 8 },
});
