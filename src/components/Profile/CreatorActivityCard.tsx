/** @jsxImportSource react */
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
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

type Mark = 'views' | 'star' | 'replies' | 'saves' | 'open';

// The same silhouettes work on both panel colours. Keep the facets solid
// so fine lines don't disappear when the desktop profile is scaled down.
function AnalyticsMark({ name, size, dark }: { name: Mark; size: number; dark: boolean }) {
    const { ink } = navigationColors(dark);
    if (Platform.OS !== 'web') {
        if (name === 'star') {
            return <Text aria-hidden allowFontScaling={false}
                style={{ fontSize: size, lineHeight: size, includeFontPadding: false, color: ink }}>✦</Text>;
        }
        if (name === 'open') return <Feather name="arrow-up-right" size={size} color={ink} />;
        const native = { views: 'eye', replies: 'chatbubbles', saves: 'bookmark' } as const;
        return <Ionicons name={native[name]} size={size} color={ink} />;
    }

    const facet = dark ? '#82A6D2' : '#6687AF';
    const gleam = dark ? '#F7FAFF' : '#9FB9D9';
    const cut = dark ? '#141C29' : '#F6FAFF';
    return (
        <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24"
            style={{ display: 'block', flexShrink: 0 }} fill={ink}>
            {name === 'views' && <>
                <path d="M.85 10.77C3.4 6.62 7.36 4 12 4s8.6 2.62 11.15 6.77a2.32 2.32 0 0 1 0 2.46C20.6 17.38 16.64 20 12 20S3.4 17.38.85 13.23a2.32 2.32 0 0 1 0-2.46Z" />
                <path fill={facet} d="M.85 10.77C3.4 6.62 7.36 4 12 4c3.4 0 6.51 1.43 8.94 3.9C13.1 5.55 6.23 8.58 1.37 14.03l-.52-.8a2.32 2.32 0 0 1 0-2.46Z" />
                <path fill={cut} d="M9.2 8.74c0-.84.86-1.29 1.59-.88l5.59 3.26a1 1 0 0 1 0 1.76l-5.59 3.26c-.73.41-1.59-.04-1.59-.88Z" />
            </>}
            {name === 'star' && <>
                <path d="M12 0Q13.6 10.4 24 12Q13.6 13.6 12 24Q10.4 13.6 0 12Q10.4 10.4 12 0Z" />
                <path fill={facet} d="M12 0V12H0Q10.4 10.4 12 0ZM12 24V12H24Q13.6 13.6 12 24Z" />
                <path fill={gleam} d="M12 0V12L8.6 7.9Q11.2 5.1 12 0Z" />
            </>}
            {name === 'replies' && <>
                <path fill={facet} d="M8 11.5a5 5 0 0 1 5-5h5.1a5.4 5.4 0 0 1 5.4 5.4V14c0 1.53-.57 2.93-1.55 4l.69 3.03c.18.78-.51 1.33-1.2.98l-4.15-2.13H13a5 5 0 0 1-5-5Z" />
                <path d="M.7 8.2A6.1 6.1 0 0 1 6.8 2.1h5a6.1 6.1 0 0 1 6.1 6.1v2.2a6.1 6.1 0 0 1-6.1 6.1H7.4l-4.55 2.55a.87.87 0 0 1-1.28-.94l.78-3.55A6.1 6.1 0 0 1 .7 10.4Z" />
                <g fill={cut}>
                    <circle cx="5.35" cy="9.35" r="1.24" />
                    <circle cx="9.3" cy="9.35" r="1.24" />
                    <circle cx="13.25" cy="9.35" r="1.24" />
                </g>
            </>}
            {name === 'saves' && <>
                <path d="M4 4.8A3.3 3.3 0 0 1 7.3 1.5H14l6 6v13.56c0 1.02-1.12 1.64-1.99 1.09L12 18.27l-6.01 3.88C5.12 22.7 4 22.08 4 21.06Z" />
                <path fill={facet} d="M4 17.9 20 7.5v5.6L5.99 22.15C5.12 22.7 4 22.08 4 21.06Z" />
                <path fill={gleam} d="M14 1.5v4a2 2 0 0 0 2 2h4Z" />
            </>}
            {name === 'open' && <>
                <path fill={facet} d="M3.25 18.55 16.6 5.2l2.2 2.2L5.45 20.75Z" />
                <path d="M5.6 3.7h13a1.7 1.7 0 0 1 1.7 1.7v13l-3.1-3.1V6.8H8.7Z" />
            </>}
        </svg>
    );
}

export function CreatorActivityCard({ videos, compact, loading, onRetry, onPress }: Props) {
    const p = usePalette();
    const { ink } = navigationColors(p.isDark);
    const { width } = useWindowDimensions();
    const narrow = compact && width < 370;
    const totals = React.useMemo(() => videos && summarizeActivity(videos, []), [videos]);
    const metrics = [
        { label: 'Views', icon: 'views', value: totals?.views },
        { label: 'Likes', icon: 'star', value: totals?.likes },
        { label: 'Replies', icon: 'replies', value: totals?.replies },
        { label: 'Saves', icon: 'saves', value: totals?.saves },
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
                        : <AnalyticsMark name="open" size={15} dark={p.isDark} />}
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
                                <AnalyticsMark name={icon} size={narrow ? 15 : 18} dark={p.isDark} />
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
