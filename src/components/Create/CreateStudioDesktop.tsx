/** @jsxImportSource react */
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { usePalette } from '../../design-system/palette';
import { UploadStage } from './UploadStage';

interface Props {
    onVideo: () => void;
    onVideoFile?: (uri: string) => void;
    onThesis: () => void;
    busy?: boolean;
    bottomInset?: number;
    signedIn?: boolean;
    respondingTo?: string;
}

const BENEFITS = [
    { icon: 'compass', title: 'Find your kind of curious.', description: 'Share in a topic people already explore — from engineering and science to ideas worth debating.' },
    { icon: 'message-circle', title: 'Get more than a reaction.', description: 'Give people something to ask, discuss and build on. Turn a short clip into a real conversation.' },
    { icon: 'layers', title: 'Give your ideas a home.', description: 'Keep your clips together on your profile, where viewers can follow you and explore more of your work.' },
] as const;

const TIPS = [
    { number: '01', title: 'Open with the interesting part.', text: 'A surprising fact, a clear question or a result worth explaining.' },
    { number: '02', title: 'Make one idea click.', text: 'Show how it works. Add a little context. Keep the sound clear.' },
    { number: '03', title: 'Leave a question open.', text: 'Give viewers a reason to join in, share a take or ask for more.' },
];

export function CreateStudioDesktop({ onVideo, onVideoFile, onThesis, busy = false, bottomInset = 0, signedIn = true, respondingTo }: Props) {
    const p = usePalette();
    const { width } = useWindowDimensions();
    const isMobile = width < 768;
    // Account for the sidebar on desktop, including its compact variant.
    const availableWidth = isMobile ? width : width - (width < 1100 ? 88 : 232);
    const wide = availableWidth >= 960;
    const roomy = availableWidth >= 1250;
    const [showTips, setShowTips] = useState(false);
    const ink = p.isDark ? '#F1F4FA' : '#101A29';
    const muted = p.isDark ? '#A4B0C2' : '#586A80';
    const soft = p.isDark ? '#182536' : '#EAF1FA';
    const font = { fontFamily: p.fonts.regular };
    const medium = { fontFamily: p.fonts.medium };
    const bold = { fontFamily: p.fonts.semibold };

    return (
        <ScrollView style={{ flex: 1, backgroundColor: p.isDark ? '#080D14' : '#F7F9FC' }}
            contentContainerStyle={[s.scroll, { paddingHorizontal: isMobile ? 18 : roomy ? 64 : 32, paddingBottom: (isMobile ? 100 : 70) + bottomInset }]}
            showsVerticalScrollIndicator={false}>
            <View style={s.content}>
                <View style={s.topline}>
                    <View style={s.brand}>
                        <View style={[s.brandDot, { backgroundColor: p.isDark ? '#C4D9F7' : '#476E9F' }]} />
                        <Text style={[s.wordmark, bold, { color: ink }]}>datariot <Text style={[font, { color: muted }]}>/ creator studio</Text></Text>
                    </View>
                    {!isMobile && <Text style={[s.topNote, medium, { color: muted }]}>Small clips. Lasting ideas.</Text>}
                </View>

                <View style={[s.hero, isMobile && { marginTop: 24, marginBottom: 24 }]}>
                    <Text accessibilityRole="header" aria-level={1} style={[s.headline, bold, { color: ink, fontSize: isMobile ? 36 : roomy ? 70 : 55, lineHeight: isMobile ? 40 : roomy ? 74 : 60 }]}>You know something{`\n`}worth sharing.</Text>
                    <Text style={[s.heroSub, font, { color: muted, fontSize: isMobile ? 14 : 16, lineHeight: isMobile ? 22 : 25 }]}>A discovery. A useful skill. A different way to see things.{`\n`}Bring it to people who want to understand more.</Text>
                </View>

                {!!respondingTo && <View style={[s.responding, { backgroundColor: p.isDark ? '#141A24' : '#EEF3FA' }]}>
                    <Feather name="book-open" size={17} color={ink} />
                    <Text style={[s.respondingText, medium, { color: ink }]}>Responding to “{respondingTo}”. Your clip will be tagged so it appears under the article.</Text>
                </View>}

                <View style={[s.workspace, wide && s.workspaceWide]}>
                    <View style={s.publishColumn}>
                        <View style={isMobile && { marginHorizontal: -18 }}><UploadStage onVideo={onVideo} onVideoFile={onVideoFile} busy={busy} signedIn={signedIn} compact={isMobile} pageColor={p.isDark ? '#080D14' : '#F7F9FC'} /></View>
                        <Pressable onPress={onThesis} accessibilityRole="button" accessibilityLabel="Start a debate"
                            style={({ hovered, pressed }: any) => [s.debate, { backgroundColor: hovered ? soft : 'transparent', opacity: pressed ? 0.7 : 1 }]}>
                            <View style={[s.debateIcon, { backgroundColor: soft }]}><Feather name="message-square" size={20} color={ink} /></View>
                            <View style={{ flex: 1 }}>
                                <Text style={[s.debateTitle, bold, { color: ink }]}>An idea, without the camera?</Text>
                                <Text style={[s.debateSub, font, { color: muted }]}>Put a thesis out there. Start a debate.</Text>
                            </View>
                            <Feather name="arrow-up-right" size={19} color={ink} />
                        </Pressable>
                    </View>

                    <View style={[s.benefits, !wide && s.benefitsStacked]}>
                        <Text style={[s.eyebrow, medium, { color: p.isDark ? '#8EAACC' : '#5476A0' }]}>WHY SHARE ON DATARIOT</Text>
                        <Text accessibilityRole="header" aria-level={2} style={[s.benefitsTitle, bold, { color: ink }]}>More behind{`\n`}every view.</Text>
                        <Text style={[s.benefitsIntro, font, { color: muted }]}>A space for what you know — and the people who want to know it too.</Text>
                        <View style={s.benefitList}>
                            {BENEFITS.map(benefit => (
                                <View key={benefit.title} style={s.benefit}>
                                    <View style={[s.benefitIcon, { backgroundColor: soft }]}><Feather name={benefit.icon} size={20} color={p.isDark ? '#B4CFF2' : '#456A98'} /></View>
                                    <View style={{ flex: 1 }}>
                                        <Text style={[s.benefitTitle, bold, { color: ink }]}>{benefit.title}</Text>
                                        <Text style={[s.benefitDescription, font, { color: muted }]}>{benefit.description}</Text>
                                    </View>
                                </View>
                            ))}
                        </View>
                        <View style={[s.orvelis, { backgroundColor: p.isDark ? '#182536' : '#EDF2F9' }]}>
                            <View style={s.orvelisHeading}>
                                <Feather name="git-branch" size={16} color={p.isDark ? '#BCD0EA' : '#496A96'} />
                                <Text style={[s.orvelisLabel, bold, { color: ink }]}>The conversation can go deeper.</Text>
                            </View>
                            <Text style={[s.orvelisText, font, { color: muted }]}>With Orvelis AI, viewers can explore context and a second perspective beyond the clip.</Text>
                        </View>
                    </View>
                </View>

                <View style={[s.guide, { borderTopColor: p.isDark ? '#233044' : '#DFE6F0' }]}>
                    <Pressable onPress={() => setShowTips(value => !value)} accessibilityRole="button"
                        accessibilityState={{ expanded: showTips }} accessibilityLabel="Tips for your first clip"
                        style={({ pressed }) => [s.guideToggle, { opacity: pressed ? 0.65 : 1 }]}>
                        <View style={s.guideTitleGroup}>
                            <Feather name="zap" size={18} color={p.isDark ? '#B4CFF2' : '#456A98'} />
                            <Text style={[s.guideTitle, bold, { color: ink }]}>Your first clip doesn’t need to be perfect.</Text>
                        </View>
                        <View style={s.guideAction}>
                            <Text style={[s.guideActionText, medium, { color: muted }]}>{showTips ? 'Less' : 'A few pointers'}</Text>
                            <Feather name={showTips ? 'minus' : 'plus'} size={17} color={muted} />
                        </View>
                    </Pressable>
                    {showTips && <View style={[s.tips, !wide && { flexDirection: 'column' }]}>
                        {TIPS.map(tip => <View key={tip.number} style={s.tip}>
                            <Text style={[s.tipNumber, medium, { color: p.isDark ? '#8EAACC' : '#6883A5' }]}>{tip.number}</Text>
                            <Text style={[s.tipTitle, bold, { color: ink }]}>{tip.title}</Text>
                            <Text style={[s.tipText, font, { color: muted }]}>{tip.text}</Text>
                        </View>)}
                    </View>}
                </View>
            </View>
        </ScrollView>
    );
}

const s = StyleSheet.create({
    scroll: { flexGrow: 1, paddingTop: 32 },
    content: { width: '100%', maxWidth: 1240, alignSelf: 'center' },
    topline: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 },
    brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    brandDot: { width: 7, height: 7, borderRadius: 4 },
    wordmark: { fontSize: 14, letterSpacing: -0.2 },
    topNote: { fontSize: 11 },
    hero: { marginTop: 46, marginBottom: 36 },
    responding: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 24 },
    respondingText: { flex: 1, fontSize: 13, lineHeight: 19 },
    headline: { letterSpacing: -2.5 },
    heroSub: { fontSize: 16, lineHeight: 25, marginTop: 16 },
    workspace: { gap: 40 },
    workspaceWide: { flexDirection: 'row', alignItems: 'stretch', gap: 56 },
    publishColumn: { flex: 1.12, minWidth: 0 },
    eyebrow: { fontSize: 10, letterSpacing: 1.6 },
    debate: { flexDirection: 'row', alignItems: 'center', gap: 13, paddingHorizontal: 8, paddingVertical: 18, marginTop: 7, borderRadius: 16 },
    debateIcon: { width: 42, height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
    debateTitle: { fontSize: 16, letterSpacing: -0.3 },
    debateSub: { fontSize: 12, lineHeight: 18, marginTop: 3 },
    benefits: { flex: 1, minWidth: 0, paddingTop: 5 },
    benefitsStacked: { paddingTop: 0 },
    benefitsTitle: { fontSize: 39, lineHeight: 42, letterSpacing: -1.3, marginTop: 12 },
    benefitsIntro: { fontSize: 14, lineHeight: 21, marginTop: 12, maxWidth: 400 },
    benefitList: { gap: 23, marginTop: 27 },
    benefit: { flexDirection: 'row', alignItems: 'flex-start', gap: 13 },
    benefitIcon: { width: 38, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    benefitTitle: { fontSize: 16, lineHeight: 21, letterSpacing: -0.3 },
    benefitDescription: { fontSize: 12, lineHeight: 19, marginTop: 5, maxWidth: 390 },
    orvelis: { paddingHorizontal: 17, paddingVertical: 15, borderRadius: 16, marginTop: 24 },
    orvelisHeading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    orvelisLabel: { fontSize: 13, lineHeight: 18, flexShrink: 1 },
    orvelisText: { fontSize: 12, lineHeight: 19, marginTop: 6 },
    guide: { marginTop: 31, borderTopWidth: 1, paddingTop: 22 },
    guideToggle: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 20 },
    guideTitleGroup: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
    guideTitle: { fontSize: 15, lineHeight: 21, flexShrink: 1 },
    guideAction: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    guideActionText: { fontSize: 12 },
    tips: { flexDirection: 'row', gap: 30, paddingTop: 26 },
    tip: { flex: 1, gap: 7 },
    tipNumber: { fontSize: 11, letterSpacing: 1 },
    tipTitle: { fontSize: 15, lineHeight: 21 },
    tipText: { fontSize: 12, lineHeight: 20 },
});
