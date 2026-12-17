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
    { key: 'AUDIENCE', title: 'Find your kind of curious.', description: 'Share in a topic people already explore — from engineering and science to ideas worth debating.' },
    { key: 'DIALOGUE', title: 'Get more than a reaction.', description: 'Give people something to ask, discuss and build on. Turn a short clip into a real conversation.' },
    { key: 'PROFILE', title: 'Give your ideas a home.', description: 'Keep your clips together on your profile, where viewers can follow you and explore more of your work.' },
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
    const line = p.isDark ? 'rgba(217,228,255,0.10)' : 'rgba(7,8,12,0.09)';
    const faint = p.isDark ? 'rgba(217,228,255,0.45)' : 'rgba(7,8,12,0.42)';
    const accent = p.isDark ? '#9FC0EA' : '#3D5F8A';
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
                    <View style={[s.publishColumn, wide && { flex: 1.12 }]}>
                        <View style={isMobile && { marginHorizontal: -18 }}><UploadStage onVideo={onVideo} onVideoFile={onVideoFile} busy={busy} signedIn={signedIn} compact={isMobile} pageColor={p.isDark ? '#080D14' : '#F7F9FC'} /></View>
                        <Pressable onPress={onThesis} accessibilityRole="button" accessibilityLabel="Start a debate"
                            style={({ hovered, pressed }: any) => [s.alt, { borderColor: line, backgroundColor: hovered ? soft : 'transparent', opacity: pressed ? 0.7 : 1 }]}>
                            <Text style={[s.mono, { color: faint, width: isMobile ? undefined : 118 }]}>NO CAMERA</Text>
                            <View style={{ flex: 1, minWidth: 0 }}>
                                <Text style={[s.altTitle, bold, { color: ink }]}>Start a debate instead.</Text>
                                <Text style={[s.altSub, font, { color: muted }]}>Put a thesis out there and let people argue it.</Text>
                            </View>
                            <Feather name="arrow-up-right" size={18} color={ink} />
                        </Pressable>
                    </View>

                    <View style={[s.benefits, wide && { flex: 1 }, !wide && s.benefitsStacked]}>
                        <Text style={[s.mono, { color: faint }]}>WHY DATARIOT</Text>
                        <Text accessibilityRole="header" aria-level={2} style={[s.benefitsTitle, bold, { color: ink }, isMobile && { fontSize: 32, lineHeight: 36 }]}>More behind{`\n`}every view.</Text>
                        <Text style={[s.benefitsIntro, font, { color: muted }]}>A space for what you know — and the people who want to know it too.</Text>
                        <View style={s.spec}>
                            {BENEFITS.map((benefit, i) => (
                                <View key={benefit.key} style={[s.specRow, isMobile && s.specRowStacked, { borderTopColor: line }]}>
                                    <View style={[s.specKey, isMobile && s.specKeyStacked]}>
                                        <Text style={[s.mono, { color: faint }]}>0{i + 1}</Text>
                                        <Text style={[s.mono, { color: ink }]}>{benefit.key}</Text>
                                    </View>
                                    <View style={{ flex: 1, minWidth: 0 }}>
                                        <Text style={[s.benefitTitle, bold, { color: ink }]}>{benefit.title}</Text>
                                        <Text style={[s.benefitDescription, font, { color: muted }]}>{benefit.description}</Text>
                                    </View>
                                </View>
                            ))}
                            <View style={[s.specRow, isMobile && s.specRowStacked, { borderTopColor: line, borderBottomColor: line, borderBottomWidth: wide ? 1 : 0 }]}>
                                <View style={[s.specKey, isMobile && s.specKeyStacked]}>
                                    <View style={[s.liveDot, { backgroundColor: accent }]} />
                                    <Text style={[s.mono, { color: accent }]}>ORVELIS AI</Text>
                                </View>
                                <View style={{ flex: 1, minWidth: 0 }}>
                                    <Text style={[s.benefitTitle, bold, { color: ink }]}>The conversation can go deeper.</Text>
                                    <Text style={[s.benefitDescription, font, { color: muted }]}>Viewers can explore context and a second perspective beyond the clip.</Text>
                                </View>
                            </View>
                        </View>
                    </View>
                </View>

                <View style={[s.guide, { borderTopColor: line }]}>
                    <Pressable onPress={() => setShowTips(value => !value)} accessibilityRole="button"
                        accessibilityState={{ expanded: showTips }} accessibilityLabel="Tips for your first clip"
                        style={({ pressed }) => [s.guideToggle, isMobile && s.guideToggleStacked, { opacity: pressed ? 0.65 : 1 }]}>
                        {isMobile ? <>
                            <View style={s.guideHead}>
                                <Text style={[s.mono, { color: faint }]}>FIELD NOTES</Text>
                                <Text style={[s.mono, { color: ink }]}>{showTips ? '[ − ] CLOSE' : '[ + ] OPEN'}</Text>
                            </View>
                            <Text style={[s.guideTitle, bold, { color: ink, minWidth: 0 }]}>Your first clip doesn’t need to be perfect.</Text>
                        </> : <>
                            <Text style={[s.mono, { color: faint, width: 118 }]}>FIELD NOTES</Text>
                            <Text style={[s.guideTitle, bold, { color: ink }]}>Your first clip doesn’t need to be perfect.</Text>
                            <Text style={[s.mono, { color: ink }]}>{showTips ? '[ − ] CLOSE' : '[ + ] OPEN'}</Text>
                        </>}
                    </Pressable>
                    {showTips && <View style={[s.tips, !wide && { flexDirection: 'column', gap: 0 }]}>
                        {TIPS.map(tip => <View key={tip.number} style={[s.tip, { borderTopColor: line }]}>
                            <Text style={[s.mono, { color: faint }]}>{tip.number}</Text>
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
    publishColumn: { minWidth: 0 },
    benefits: { minWidth: 0, paddingTop: 5 },
    benefitsStacked: { paddingTop: 0 },
    mono: { fontFamily: 'SpaceGrotesk_500Medium', fontSize: 10.5, letterSpacing: 1.5 },
    alt: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 4, paddingVertical: 18, marginTop: 18, borderTopWidth: 1, borderBottomWidth: 1 },
    altTitle: { fontSize: 16, letterSpacing: -0.3 },
    altSub: { fontSize: 12.5, lineHeight: 18, marginTop: 3 },
    spec: { marginTop: 26 },
    specRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 18, borderTopWidth: 1, paddingVertical: 16 },
    specKey: { width: 118, flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 4 },
    specRowStacked: { flexDirection: 'column', gap: 8 },
    specKeyStacked: { width: 'auto', paddingTop: 0 },
    liveDot: { width: 6, height: 6, borderRadius: 3 },
    benefitsTitle: { fontSize: 39, lineHeight: 42, letterSpacing: -1.3, marginTop: 12 },
    benefitsIntro: { fontSize: 14, lineHeight: 21, marginTop: 12, maxWidth: 400 },
    benefitTitle: { fontSize: 16, lineHeight: 21, letterSpacing: -0.3 },
    benefitDescription: { fontSize: 12.5, lineHeight: 19, marginTop: 4, maxWidth: 420 },
    guide: { marginTop: 31, borderTopWidth: 1, paddingTop: 22 },
    guideToggle: { minHeight: 48, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 16 },
    guideToggleStacked: { flexDirection: 'column', alignItems: 'stretch', gap: 8 },
    guideHead: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    guideTitle: { flex: 1, minWidth: 200, fontSize: 15, lineHeight: 21 },
    tips: { flexDirection: 'row', gap: 30, paddingTop: 26 },
    tip: { flex: 1, gap: 7, borderTopWidth: 1, paddingTop: 14, paddingBottom: 6 },
    tipTitle: { fontSize: 15, lineHeight: 21 },
    tipText: { fontSize: 12, lineHeight: 20 },
});
