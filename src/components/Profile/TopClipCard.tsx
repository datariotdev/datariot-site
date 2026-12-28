import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { TechIcon } from '../UI/TechIcon';
import { usePalette } from '../../design-system/palette';
import { navigationColors } from '../Navigation/navigationColors';
import { activityCount, formatActivity, topClip, type ActivityVideo } from '../../lib/utils/creatorActivity';
import { ProfilePreview } from './ProfilePreview';

type Props = {
    videos: ActivityVideo[] | null;
    compact: boolean;
    loading: boolean;
    onRetry: () => void;
    onOpen: (id: string) => void;
    onCreate: () => void;
};

const counted = (value: number, one: string) => `${formatActivity(value)} ${one}${value === 1 ? '' : 's'}`;

/** The creator's most watched clip, or a place for the first one. */
export function TopClipCard({ videos, compact, loading, onRetry, onOpen, onCreate }: Props) {
    const p = usePalette();
    const { ink } = navigationColors(p.isDark);
    const clip = videos && topClip(videos);
    const busy = !videos && loading;
    const views = activityCount(clip?.views), likes = activityCount(clip?.likes);

    const [label, title, detail] = clip
        ? [views || likes ? 'Your top clip' : 'Your latest clip', clip.title, [views && counted(views, 'view'), likes && counted(likes, 'like')].filter(Boolean).join(', ') || 'No likes yet']
        : videos ? ['', 'Your top clip goes here', 'Post one and see how it does']
            : busy ? ['', 'Finding your top clip', ''] : ['', 'Couldn’t load your top clip', 'Tap to try again'];

    return (
        <Pressable testID="top-clip" accessibilityRole="button" accessibilityLabel={[label, title, detail].filter(Boolean).join('. ')}
            disabled={busy} accessibilityState={{ busy, disabled: busy }}
            onPress={() => clip ? onOpen(clip.id) : videos ? onCreate() : onRetry()}
            style={({ pressed }) => [s.card, compact && s.compact, { backgroundColor: pressed ? p.cardHigh : p.isDark ? '#141C29' : '#EDF3FA' }]}>
            <View style={[s.cover, clip ? { backgroundColor: p.cardHigh } : [s.empty, { borderColor: p.isDark ? '#3A4C68' : '#A9C2E0' }]]}>
                {clip ? <ProfilePreview thumbnail={clip.thumbnailUrl} videoUrl={clip.videoUrl} title={clip.title} />
                    : videos ? <TechIcon name="plus" size={18} color={ink} /> : null}
            </View>
            <View style={s.text}>
                {!!label && <Text style={[s.small, { color: p.sub, fontFamily: p.fonts.regular }]}>{label}</Text>}
                <Text numberOfLines={1} style={[s.title, { color: ink, fontFamily: p.fonts.semibold }]}>{title}</Text>
                {!!detail && <Text numberOfLines={1} style={[s.small, { color: p.sub, fontFamily: p.fonts.regular }]}>{detail}</Text>}
            </View>
            {!!clip && <TechIcon name="out" size={16} color={ink} strokeWidth={1.9} />}
        </Pressable>
    );
}

const s = StyleSheet.create({
    card: { width: 336, maxWidth: '100%', minHeight: 78, borderRadius: 14, paddingVertical: 10, paddingLeft: 10, paddingRight: 16,
        flexDirection: 'row', alignItems: 'center', gap: 14 },
    compact: { width: '100%', marginTop: 14, marginBottom: 2 },
    cover: { width: 46, height: 58, borderRadius: 9, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
    empty: { borderWidth: 1.5, borderStyle: 'dashed' },
    text: { flex: 1, minWidth: 0, gap: 2 },
    small: { fontSize: 13, lineHeight: 17 },
    title: { fontSize: 15.5, lineHeight: 20, letterSpacing: -0.2 },
});
