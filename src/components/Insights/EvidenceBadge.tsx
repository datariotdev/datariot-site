import React from 'react';
import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EVIDENCE_LABELS, type EvidenceLevel } from '@lib/insights';
import { useInsightColors } from './insightTheme';

type IconName = ComponentProps<typeof Ionicons>['name'];

export const EVIDENCE_ICONS: Record<EvidenceLevel, IconName> = {
    established: 'checkmark-circle',
    hypothesis: 'flask-outline',
    opinion: 'chatbubble-ellipses-outline',
};

/** Icon + word, never colour alone, so the level reads in any theme and in print. */
export function EvidenceBadge({ level, count }: { level: EvidenceLevel; count?: number }) {
    const c = useInsightColors();
    return (
        <View style={[styles.badge, { backgroundColor: c.iconFill }]}>
            <Ionicons name={EVIDENCE_ICONS[level]} size={13} color={c.accent} />
            <Text style={[styles.label, { color: c.accent }]}>
                {EVIDENCE_LABELS[level].label}{count !== undefined ? ` · ${count}` : ''}
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    badge: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
    label: { fontFamily: 'Inter_600SemiBold', fontSize: 11, lineHeight: 14, letterSpacing: 0.3, textTransform: 'uppercase' },
});
