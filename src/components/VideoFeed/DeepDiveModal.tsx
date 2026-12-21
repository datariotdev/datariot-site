/** @jsxImportSource react */
import React, { useEffect, useRef, useState } from 'react';
import {
    AccessibilityInfo,
    ActivityIndicator,
    Animated,
    Easing,
    FlatList,
    Image,
    KeyboardAvoidingView,
    Linking,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { WebView } from 'react-native-webview';
import { usePalette } from '../../design-system/palette';
import { OrvelisMark } from '../UI/OrvelisMark';
import { useLayoutViewport } from '../Layout/useLayoutViewport';
import {
    askAboutClip,
    chatWithVideo,
    ClipAnalysis,
    DeepDiveMessage,
    getClipAnalysis,
    OrvelisError,
    orvelisErrorMessage,
    VideoAction,
} from '../../lib/ai/client';

type Tab = 'understand' | 'examine' | 'ask';
interface Props {
    visible: boolean;
    video: { id: string; title?: string; thumbnailUrl?: string; duration?: number } | null;
    onClose: () => void;
    seconds?: number;
    onSeek?: (seconds: number) => void;
}

const stamp = (n: number) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;

const reasoningMeta: Record<ClipAnalysis['reasoning'], { label: string; icon: keyof typeof Ionicons.glyphMap; tone: 'emerald' | 'amber' | 'blue' | 'neutral' }> = {
    supported_in_clip: { label: 'Evidence shown in clip', icon: 'checkmark-circle-outline', tone: 'emerald' },
    needs_context: { label: 'Needs external context', icon: 'alert-circle-outline', tone: 'amber' },
    opinion: { label: 'Opinion or interpretation', icon: 'chatbubble-outline', tone: 'blue' },
    no_checkable_claim: { label: 'No factual claim to check', icon: 'remove-circle-outline', tone: 'neutral' },
};

const tabs: { value: Tab; label: string }[] = [
    { value: 'understand', label: 'Summary' },
    { value: 'examine', label: 'Claims' },
    { value: 'ask', label: 'Ask' },
];

const starterQuestions = [
    'What is the main argument and evidence here?',
    'What context or counter-arguments are missing?',
    'Help me outline a 30-second video reply.',
];

const contextStarters = [
    { icon: 'document-text-outline' as const, title: 'Break down a thesis', prompt: 'Explain and break down this point: ' },
    { icon: 'shield-checkmark-outline' as const, title: 'Fact-check a claim', prompt: 'Verify this claim made in the clip: ' },
];

const isUnfilledStarter = (value: string) => contextStarters.some(({ prompt }) => prompt.trim() === value.trim());

const LOADING_STAGES = [
    'Listening to audio & reading frames…',
    'Mapping claims & key moments…',
    'Checking context & structuring notes…',
];

function useThemeColors() {
    const p = usePalette();
    return {
        ...p,
        onAccent: p.isDark ? '#07080C' : '#FFFFFF',
        sheetBg: p.isDark ? '#0D1017' : '#FFFFFF',
        surface: p.isDark ? '#141824' : '#F4F6FA',
        surfaceAlt: p.isDark ? '#181E2E' : '#F8FAFD',
        raised: p.isDark ? '#1E2538' : '#FFFFFF',
        inkSoft: p.isDark ? 'rgba(241, 242, 245, 0.78)' : 'rgba(7, 8, 12, 0.78)',
        blue: p.isDark ? '#8FB8FF' : '#2563EB',
        blueBg: p.isDark ? 'rgba(143, 184, 255, 0.12)' : 'rgba(37, 99, 235, 0.08)',
        blueBorder: p.isDark ? 'rgba(143, 184, 255, 0.22)' : 'rgba(37, 99, 235, 0.16)',
        emerald: p.isDark ? '#34D399' : '#059669',
        emeraldBg: p.isDark ? 'rgba(52, 211, 153, 0.12)' : 'rgba(5, 150, 105, 0.09)',
        amber: p.isDark ? '#FBBF24' : '#D97706',
        amberBg: p.isDark ? 'rgba(251, 191, 36, 0.12)' : 'rgba(217, 119, 6, 0.09)',
        rose: p.isDark ? '#FB7185' : '#E11D48',
        roseBg: p.isDark ? 'rgba(251, 113, 133, 0.12)' : 'rgba(225, 29, 72, 0.09)',
        // The two inks of the Datariot mark, used by the desktop column instead of blue.
        ice: '#DBE8F8',
        iceBand: p.isDark ? 'rgba(219, 232, 248, 0.08)' : '#DBE8F8',
        hover: p.isDark ? 'rgba(219, 232, 248, 0.05)' : 'rgba(7, 8, 12, 0.035)',
        rail: p.isDark ? 'rgba(219, 232, 248, 0.18)' : 'rgba(7, 8, 12, 0.14)',
        // Soft ice panel in the colour of the mark's camera; no ink boxes.
        heroBg: p.isDark ? 'rgba(219, 232, 248, 0.08)' : '#DBE8F8',
        heroInk: p.isDark ? '#EEF3FB' : '#07080C',
        heroSub: p.isDark ? 'rgba(238, 243, 251, 0.66)' : 'rgba(7, 8, 12, 0.62)',
        heroRail: p.isDark ? 'rgba(219, 232, 248, 0.2)' : 'rgba(7, 8, 12, 0.16)',
        tile: p.isDark ? 'rgba(219, 232, 248, 0.06)' : '#EEF3FB',
        tileHover: p.isDark ? 'rgba(219, 232, 248, 0.11)' : '#DBE8F8',
        skeleton: p.isDark ? 'rgba(217, 228, 255, 0.09)' : 'rgba(15, 23, 42, 0.07)',
        skeletonStrong: p.isDark ? 'rgba(217, 228, 255, 0.14)' : 'rgba(15, 23, 42, 0.11)',
    };
}

type Colors = ReturnType<typeof useThemeColors>;

function SkeletonBar({
    width,
    height = 12,
    radius = 6,
    pulse,
    color,
}: {
    width: number | `${number}%`;
    height?: number;
    radius?: number;
    pulse: Animated.Value;
    color: string;
}) {
    return (
        <Animated.View
            style={{
                width,
                height,
                borderRadius: radius,
                backgroundColor: color,
                opacity: pulse,
            }}
        />
    );
}

function AnalysisSkeleton({
    tab,
    moment,
    colors: c,
    onJumpToAsk,
}: {
    tab: Tab;
    moment: number;
    colors: Colors;
    onJumpToAsk: () => void;
}) {
    const pulse = useRef(new Animated.Value(0.55)).current;
    const [elapsed, setElapsed] = useState(0);

    useEffect(() => {
        const timer = setInterval(() => setElapsed(s => s + 1), 1000);
        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        let alive = true;
        let animation: Animated.CompositeAnimation | undefined;
        const update = (reduced: boolean) => {
            animation?.stop();
            pulse.setValue(0.65);
            if (!reduced && alive) {
                animation = Animated.loop(
                    Animated.sequence([
                        Animated.timing(pulse, { toValue: 1, duration: 850, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
                        Animated.timing(pulse, { toValue: 0.45, duration: 850, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
                    ])
                );
                animation.start();
            }
        };
        AccessibilityInfo.isReduceMotionEnabled().then(v => { if (alive) update(v); }).catch(() => {});
        const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', update);
        return () => {
            alive = false;
            animation?.stop();
            sub.remove();
        };
    }, [pulse]);

    const stageText = elapsed < 3 ? LOADING_STAGES[0] : elapsed < 7 ? LOADING_STAGES[1] : LOADING_STAGES[2];

    return (
        <View style={styles.skeletonContainer}>
            <View accessibilityLiveRegion="polite" style={styles.sStatus}>
                <Text style={[styles.dBodySmall, { flex: 1, color: c.text, fontFamily: c.fonts.medium }]} numberOfLines={1}>
                    {stageText}
                </Text>
                <Text style={[styles.dBodySmall, { color: c.sub, fontFamily: c.fonts.mono }]}>{stamp(elapsed)}</Text>
            </View>

            {tab === 'examine' ? (
                <View style={styles.skeletonGroup}>
                    <View style={[styles.sHero, { backgroundColor: c.tile }]}>
                        <SkeletonBar width="92%" height={20} pulse={pulse} color={c.skeletonStrong} />
                        <SkeletonBar width="64%" height={20} pulse={pulse} color={c.skeletonStrong} />
                    </View>
                    <View style={styles.sScale}>
                        {[0, 1, 2, 3].map(i => (
                            <View key={i} style={{ flex: 1 }}>
                                <SkeletonBar width="100%" height={6} radius={3} pulse={pulse} color={c.skeleton} />
                            </View>
                        ))}
                    </View>
                    <View style={styles.skeletonLines}>
                        <SkeletonBar width="100%" height={13} pulse={pulse} color={c.skeleton} />
                        <SkeletonBar width="88%" height={13} pulse={pulse} color={c.skeleton} />
                        <SkeletonBar width="60%" height={13} pulse={pulse} color={c.skeleton} />
                    </View>
                </View>
            ) : (
                <View style={styles.skeletonGroup}>
                    <View style={styles.skeletonLines}>
                        <SkeletonBar width="100%" height={22} pulse={pulse} color={c.skeletonStrong} />
                        <SkeletonBar width="94%" height={22} pulse={pulse} color={c.skeletonStrong} />
                        <SkeletonBar width="58%" height={22} pulse={pulse} color={c.skeletonStrong} />
                    </View>
                    <SkeletonBar width="100%" height={52} radius={16} pulse={pulse} color={c.skeleton} />
                    <View style={styles.sTiles}>
                        {[0, 1, 2].map(i => (
                            <View key={i} style={{ flex: 1 }}>
                                <SkeletonBar width="100%" height={92} radius={16} pulse={pulse} color={c.skeleton} />
                            </View>
                        ))}
                    </View>
                    <View style={styles.skeletonLines}>
                        {[0, 1, 2].map(i => (
                            <View key={i} style={styles.sMoment}>
                                <SkeletonBar width={34} height={12} pulse={pulse} color={c.skeletonStrong} />
                                <SkeletonBar width={i === 1 ? '70%' : '82%'} height={12} pulse={pulse} color={c.skeleton} />
                            </View>
                        ))}
                    </View>
                </View>
            )}

            <Pressable
                onPress={onJumpToAsk}
                accessibilityRole="button"
                style={(st: any) => [styles.rRow, { borderColor: c.border, borderTopWidth: 1, backgroundColor: st.hovered ? c.hover : 'transparent', opacity: st.pressed ? 0.7 : 1 }]}
            >
                <Text style={[styles.dBody, { flex: 1, color: c.text, fontFamily: c.fonts.medium }]}>
                    Ask about {stamp(moment)} while it watches
                </Text>
                <Ionicons name="arrow-forward" size={16} color={c.sub} />
            </Pressable>
        </View>
    );
}

function AnalysisRecovery({
    error,
    unsupported,
    signIn,
    colors: c,
    onRetry,
    onDescribe,
    onClose,
    wide,
}: {
    wide: boolean;
    error: string;
    unsupported: boolean;
    signIn: boolean;
    colors: Colors;
    onRetry: () => void;
    onDescribe: (prompt?: string) => void;
    onClose: () => void;
}) {
    const title = signIn
        ? 'Sign in to analyze clips'
        : unsupported
            ? 'Video format not supported'
            : 'Analysis could not finish';

    return (
        <ScrollView contentContainerStyle={[styles.scroll, wide ? styles.dScroll : styles.mScroll]} showsVerticalScrollIndicator={false}>
            <View style={styles.rWrap} accessibilityRole="alert">
                <OrvelisMark size={34} animated={false} color={c.text} coreColor={c.isDark ? '#809CC6' : '#A5BCDF'} />
                <View style={{ gap: 8 }}>
                    <Text style={[styles.rTitle, { color: c.text, fontFamily: c.fonts.semibold }]}>{title}</Text>
                    <Text style={[styles.dBody, { color: c.sub, fontFamily: c.fonts.regular }]}>
                        {signIn ? error : unsupported ? 'Live clip scanning does not support this video format yet, but you can still describe it and ask.' : error}
                    </Text>
                </View>
                <View style={styles.rActions}>
                    <Pressable
                        accessibilityRole="button"
                        onPress={onRetry}
                        style={(st: any) => [styles.rPrimary, { backgroundColor: c.heroBg, opacity: st.pressed ? 0.7 : st.hovered ? 0.85 : 1 }]}
                    >
                        <Text style={[styles.rPrimaryText, { color: c.heroInk, fontFamily: c.fonts.semibold }]}>{signIn ? 'Sign in' : 'Try again'}</Text>
                    </Pressable>
                    <Pressable
                        accessibilityRole="button"
                        onPress={signIn ? onClose : () => onDescribe()}
                        style={(st: any) => [styles.rSecondary, { borderColor: st.hovered ? c.text : c.rail, opacity: st.pressed ? 0.7 : 1 }]}
                    >
                        <Text style={[styles.rPrimaryText, { color: c.text, fontFamily: c.fonts.medium }]}>{signIn ? 'Back to clip' : 'Describe it myself'}</Text>
                    </Pressable>
                </View>
            </View>

            {!signIn && (
                <View>
                    <Text accessibilityRole="header" style={[styles.dHeading, { color: c.text, fontFamily: c.fonts.semibold }]}>Or start from</Text>
                    {contextStarters.map((starter, i) => (
                        <Pressable
                            key={starter.title}
                            accessibilityRole="button"
                            onPress={() => onDescribe(starter.prompt)}
                            style={(st: any) => [
                                styles.rRow,
                                { borderColor: c.border, borderTopWidth: i ? 1 : 0, backgroundColor: st.hovered ? c.hover : 'transparent', opacity: st.pressed ? 0.7 : 1 },
                            ]}
                        >
                            <Text style={[styles.dBody, { flex: 1, color: c.text, fontFamily: c.fonts.medium }]}>{starter.title}</Text>
                            <Ionicons name="arrow-forward" size={16} color={c.sub} />
                        </Pressable>
                    ))}
                </View>
            )}
        </ScrollView>
    );
}

// Search suggestions must be displayed when the provider returns grounded results.
function SearchSuggestions({ html }: { html: string }) {
    if (Platform.OS === 'web') {
        return React.createElement('iframe', {
            srcDoc: html,
            title: 'Google Search suggestions',
            sandbox: 'allow-popups allow-popups-to-escape-sandbox',
            style: { width: '100%', height: 120, border: 0 },
        });
    }
    return (
        <WebView
            originWhitelist={['*']}
            source={{ html }}
            javaScriptEnabled={false}
            style={{ height: 120, backgroundColor: 'transparent' }}
            onShouldStartLoadWithRequest={request => {
                if (request.url === 'about:blank') return true;
                if (request.url.startsWith('https://')) Linking.openURL(request.url).catch(() => {});
                return false;
            }}
        />
    );
}

// A term you turn over: the word on the front, its meaning on the back.
function FlipCard({ term, definition, c, compact }: { term: string; definition: string; c: Colors; compact?: boolean }) {
    const [open, setOpen] = useState(false);
    const [turn] = useState(() => new Animated.Value(0));
    const toggle = () => {
        const next = !open;
        setOpen(next);
        AccessibilityInfo.isReduceMotionEnabled()
            .catch(() => false)
            .then(reduce => {
                if (reduce) turn.setValue(next ? 1 : 0);
                else Animated.timing(turn, { toValue: next ? 1 : 0, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' }).start();
            });
    };
    const front = turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });
    const back = turn.interpolate({ inputRange: [0, 1], outputRange: ['180deg', '360deg'] });
    return (
        <Pressable
            onPress={toggle}
            accessibilityRole="button"
            accessibilityLabel={open ? `${term}: ${definition}` : `${term}. Show meaning`}
            accessibilityState={{ expanded: open }}
            style={(st: any) => [styles.dFlip, compact && styles.mFlip, { opacity: st.pressed ? 0.85 : 1 }]}
        >
            {(st: any) => (
                <>
                    <Animated.View
                        style={[
                            styles.dFlipFace,
                            { borderColor: st.hovered ? c.text : c.rail, backgroundColor: c.sheetBg, transform: [{ perspective: 900 }, { rotateY: front }] },
                        ]}
                    >
                        <Text style={[styles.dFlipTerm, compact && styles.mFlipTerm, { color: c.text, fontFamily: c.fonts.semibold }]}>{term}</Text>
                        <View style={styles.dFlipHint}>
                            <Ionicons name="sync-outline" size={14} color={c.sub} />
                            <Text style={[styles.dTileHint, { color: c.sub, fontFamily: c.fonts.regular }]}>Turn over</Text>
                        </View>
                    </Animated.View>
                    <Animated.View
                        style={[
                            styles.dFlipFace,
                            styles.dFlipBack,
                            { borderColor: c.heroBg, backgroundColor: c.heroBg, transform: [{ perspective: 900 }, { rotateY: back }] },
                        ]}
                    >
                        <Text style={[styles.dTileHint, { color: c.heroSub, fontFamily: c.fonts.semibold }]}>{term}</Text>
                        <Text style={[styles.dBodySmall, { color: c.heroInk, fontFamily: c.fonts.regular }]}>{definition}</Text>
                    </Animated.View>
                </>
            )}
        </Pressable>
    );
}

export function DeepDiveModal({ visible, video, onClose, seconds = 0, onSeek }: Props) {
    const c = useThemeColors();
    const router = useRouter();
    const insets = useSafeAreaInsets();
    // The page breakpoints use the CSS layout viewport; so must Orvelis, or a phone in desktop-site
    // mode gets a phone-sized sheet floating inside the desktop page.
    const { width, layoutHeight: height } = useLayoutViewport();
    const desktop = width >= 720;

    const [tab, setTab] = useState<Tab>('understand');
    const [analysis, setAnalysis] = useState<ClipAnalysis | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [signIn, setSignIn] = useState(false);
    const [errorCode, setErrorCode] = useState('');
    const [contextMode, setContextMode] = useState(false);
    const [retry, setRetry] = useState(0);
    const [history, setHistory] = useState<DeepDiveMessage[]>([]);
    const [input, setInput] = useState('');
    const [sending, setSending] = useState(false);
    const [chatError, setChatError] = useState('');
    const [answer, setAnswer] = useState<number | null>(null);
    const [moment, setMoment] = useState(seconds);
    const [peek, setPeek] = useState<number | null>(null);

    const generation = useRef(0);
    const list = useRef<FlatList>(null);
    const busy = useRef(false);
    const [enter] = useState(() => new Animated.Value(0));

    // Desktop: the window settles in from slightly below instead of sliding up the whole screen.
    useEffect(() => {
        if (!visible || !desktop) {
            enter.setValue(0);
            return;
        }
        let cancelled = false;
        AccessibilityInfo.isReduceMotionEnabled()
            .catch(() => false)
            .then(reduce => {
                if (cancelled) return;
                if (reduce) enter.setValue(1);
                else Animated.timing(enter, { toValue: 1, duration: 340, easing: Easing.out(Easing.exp), useNativeDriver: Platform.OS !== 'web' }).start();
            });
        return () => {
            cancelled = true;
        };
    }, [visible, desktop, enter]);

    useEffect(() => {
        const current = ++generation.current;
        busy.current = false;
        setSending(false);
        setHistory([]);
        setInput('');
        setChatError('');
        setAnalysis(null);
        setError('');
        setErrorCode('');
        setContextMode(false);
        setAnswer(null);
        setTab('understand');
        setMoment(seconds);
        if (!visible || !video?.id) {
            setLoading(false);
            return;
        }
        setLoading(true);
        setSignIn(false);
        getClipAnalysis(video.id)
            .then(value => {
                if (generation.current === current) setAnalysis(value);
            })
            .catch(e => {
                if (generation.current === current) {
                    setError(orvelisErrorMessage(e));
                    setErrorCode(e instanceof OrvelisError ? e.code : '');
                    setSignIn(e instanceof OrvelisError && e.code === 'SIGN_IN_REQUIRED');
                }
            })
            .finally(() => {
                if (generation.current === current) setLoading(false);
            });
        return () => {
            generation.current++;
        };
    }, [visible, video?.id, retry]);

    async function send(question: string, action: VideoAction = 'ask') {
        if (!video?.id || !question.trim() || busy.current || signIn || (!contextMode && (loading || !!error)) || (contextMode && isUnfilledStarter(question))) {
            return;
        }
        const current = generation.current;
        busy.current = true;
        setSending(true);
        setChatError('');
        setTab('ask');
        setInput('');
        const previous = history;
        setHistory(h => [...h, { role: 'user', content: question }]);
        try {
            const response = contextMode
                ? { content: await chatWithVideo(video.title || 'Selected clip', '', question.trim(), previous), sources: undefined, searchEntryPoint: undefined }
                : await askAboutClip(video.id, question.trim(), previous, moment, action);
            if (generation.current === current) {
                setHistory(h => [...h, { role: 'assistant', content: response.content, sources: response.sources, searchEntryPoint: response.searchEntryPoint }]);
            }
        } catch (e) {
            if (generation.current === current) {
                setChatError(orvelisErrorMessage(e));
                setInput(question);
            }
        } finally {
            if (generation.current === current) {
                busy.current = false;
                setSending(false);
            }
        }
    }

    const describe = (prompt = '') => {
        if (!contextMode) {
            setHistory([]);
            setChatError('');
        }
        setContextMode(true);
        setTab('ask');
        setInput(prompt);
    };

    const retryAnalysis = () => {
        if (signIn) {
            onClose();
            router.push('/auth/login');
        } else {
            setRetry(v => v + 1);
        }
    };

    const sendDisabled = sending || !input.trim() || (!contextMode && loading) || (contextMode && isUnfilledStarter(input));
    const jump = (value: number) => {
        setMoment(value);
        if (onSeek) onSeek(value);
        else {
            setTab('ask');
            setInput(`Explain the moment at ${stamp(value)}.`);
        }
    };

    // ---- Desktop column ----------------------------------------------------------------
    // Editorial reading column: the gist in display type, run-in heads instead of labels,
    // and the clip's moments on a time rail that follows playback.
    const heading = (text: string) => (
        <Text accessibilityRole="header" style={[styles.dHeading, { color: c.text, fontFamily: c.fonts.semibold }]}>
            {text}
        </Text>
    );

    const desktopTile = (label: string, hint: string, icon: keyof typeof Ionicons.glyphMap, action: VideoAction, prompt: string) => (
        <Pressable
            key={action}
            disabled={sending || !analysis}
            onPress={() => send(prompt, action)}
            accessibilityRole="button"
            accessibilityHint={hint}
            style={(st: any) => [
                styles.dTile,
                !desktop && styles.mTile,
                {
                    backgroundColor: st.hovered ? c.tileHover : c.tile,
                    opacity: st.pressed ? 0.75 : 1,
                    transform: [{ translateY: st.hovered && !st.pressed ? -2 : 0 }],
                },
            ]}
        >
            <View style={[styles.dTileIcon, { backgroundColor: c.sheetBg }]}>
                <Ionicons name={icon} size={18} color={c.text} />
            </View>
            <View style={{ gap: 3 }}>
                <Text style={[styles.dTileLabel, !desktop && styles.mTileLabel, { color: c.text, fontFamily: c.fonts.semibold }]}>{label}</Text>
                {desktop && <Text style={[styles.dTileHint, { color: c.sub, fontFamily: c.fonts.regular }]}>{hint}</Text>}
            </View>
        </Pressable>
    );

    // The clip itself, as a poster with a scrubber: where you are and where Orvelis found something.
    const clipPoster = (a: ClipAnalysis) => {
        const known = Math.max(0, ...a.moments.map(m => m.seconds), moment);
        const length = video?.duration && video.duration >= known && video.duration < 7200 ? video.duration : Math.max(10, known * 1.12);
        const pct = (n: number) => Math.min(94, Math.max(6, (n / length) * 100));
        const focus = peek ?? (currentIndex >= 0 ? currentIndex : 0);
        return (
            <View style={[styles.dPoster, { backgroundColor: c.heroBg }]}>
                {video?.thumbnailUrl ? (
                    <Image source={{ uri: video.thumbnailUrl }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors />
                ) : (
                    <View style={[StyleSheet.absoluteFill, styles.dPosterEmpty]}>
                        <OrvelisMark size={64} animated={false} color={c.heroInk} coreColor={c.heroSub} />
                    </View>
                )}
                <LinearGradient pointerEvents="none" colors={['rgba(7, 8, 12, 0)', 'rgba(7, 8, 12, 0.62)']} style={styles.dPosterFade} />
                <View style={[styles.dPosterChip, { backgroundColor: c.ice }]}>
                    <Text style={[styles.dPosterChipText, { color: '#07080C', fontFamily: c.fonts.semibold }]}>{stamp(moment)}</Text>
                </View>
                <View style={styles.dScrub}>
                    <View style={[styles.dTrackLine, { backgroundColor: 'rgba(255, 255, 255, 0.35)' }]} />
                    <View style={[styles.dTrackLine, { right: undefined, width: `${pct(moment)}%`, backgroundColor: '#FFFFFF' }]} />
                    {a.moments.map((m, i) => (
                        <Pressable
                            key={i}
                            onPress={() => jump(m.seconds)}
                            onHoverIn={() => setPeek(i)}
                            onHoverOut={() => setPeek(null)}
                            onFocus={() => setPeek(i)}
                            onBlur={() => setPeek(null)}
                            accessibilityRole="button"
                            accessibilityLabel={`${onSeek ? 'Play from' : 'Ask about'} ${stamp(m.seconds)}: ${m.text}`}
                            style={[styles.dTrackHit, { left: `${pct(m.seconds)}%` }]}
                        >
                            <View
                                style={[
                                    i === focus ? styles.dTrackDotOn : styles.dTrackDot,
                                    { borderColor: '#FFFFFF', backgroundColor: m.seconds <= moment || i === focus ? '#FFFFFF' : 'transparent' },
                                ]}
                            />
                        </Pressable>
                    ))}
                </View>
            </View>
        );
    };

    const nowLine = (a: ClipAnalysis) => {
        const focus = peek ?? (currentIndex >= 0 ? currentIndex : 0);
        const m = a.moments[focus];
        if (!m) return null;
        const kind = m.kind.charAt(0).toUpperCase() + m.kind.slice(1);
        return (
            <Pressable
                onPress={() => jump(m.seconds)}
                accessibilityRole="button"
                style={(st: any) => [styles.dNow, { backgroundColor: st.hovered ? c.tileHover : c.tile }]}
            >
                <Text style={[styles.dNowStamp, { color: c.text, fontFamily: c.fonts.semibold }]}>{stamp(m.seconds)}</Text>
                <Text style={[styles.dBodySmall, { flex: 1, color: c.text, fontFamily: c.fonts.regular }]}>
                    <Text style={{ fontFamily: c.fonts.semibold, color: c.sub }}>{kind}. </Text>
                    {m.text}
                </Text>
                <Ionicons name={onSeek ? 'play' : 'chatbubble-outline'} size={14} color={c.text} />
            </Pressable>
        );
    };

    const desktopSummary = (a: ClipAnalysis) => (
        <View style={[styles.dStack, !desktop && styles.mStack]}>
            <View style={[styles.dOpen, !desktop && styles.mOpen]}>
                {desktop && clipPoster(a)}
                <View style={styles.dOpenText}>
                    <Text style={[styles.dOpenLead, !desktop && styles.mOpenLead, { color: c.text, fontFamily: c.fonts.medium }]}>{a.summary}</Text>
                    {nowLine(a)}
                </View>
            </View>

            <Text style={[styles.dPull, !desktop && styles.mPull, { color: c.text, fontFamily: c.fonts.medium }]}>
                <Text style={{ color: c.sub }}>Worth knowing: </Text>
                {a.learningValue}
            </Text>

            <View style={styles.dTiles}>
                {desktopTile('Explain simply', `At ${stamp(moment)}, with an example`, 'bulb-outline', 'explain', `Explain the moment at ${stamp(moment)} simply, with a concrete example.`)}
                {desktopTile('Check sources', 'Against trusted sources', 'search-outline', 'check', 'Check the main factual claim in this clip against authoritative sources.')}
                {desktopTile('Draft reply', 'A 30-second video reply', 'videocam-outline', 'reply', 'Help me structure a factual 30-second video reply to this clip.')}
            </View>

            {!!a.moments.length && (
                <View>
                    {heading('Moments')}
                    <View style={styles.dRailWrap}>
                        <View style={[styles.dRailLine, { backgroundColor: c.rail }]} />
                        {a.moments.map((m, i) => {
                            const state = i < currentIndex ? 'past' : i === currentIndex ? 'now' : 'next';
                            const kind = m.kind.charAt(0).toUpperCase() + m.kind.slice(1);
                            return (
                                <Pressable
                                    key={i}
                                    onPress={() => jump(m.seconds)}
                                    accessibilityRole="button"
                                    accessibilityLabel={`${onSeek ? 'Play from' : 'Ask about'} ${stamp(m.seconds)}: ${m.text}`}
                                    accessibilityState={{ selected: state === 'now' }}
                                    style={(st: any) => [
                                        styles.dMoment,
                                        { backgroundColor: st.hovered || state === 'now' || peek === i ? c.hover : 'transparent', opacity: st.pressed ? 0.7 : 1 },
                                    ]}
                                >
                                    {(st: any) => (
                                        <>
                                            <Text
                                                style={[
                                                    styles.dStamp,
                                                    { color: state === 'now' ? c.text : c.sub, fontFamily: state === 'now' ? c.fonts.semibold : c.fonts.mono },
                                                ]}
                                            >
                                                {stamp(m.seconds)}
                                            </Text>
                                            <View style={styles.dDotCell}>
                                                <View
                                                    style={[
                                                        state === 'now' ? styles.dDotNow : styles.dDot,
                                                        state === 'next'
                                                            ? { backgroundColor: c.sheetBg, borderColor: c.text }
                                                            : { backgroundColor: c.text, borderColor: c.text },
                                                        state === 'now' && { shadowColor: c.text },
                                                    ]}
                                                />
                                            </View>
                                            <Text style={[styles.dMomentText, { color: state === 'past' ? c.sub : c.text, fontFamily: c.fonts.regular }]}>
                                                <Text style={{ fontFamily: c.fonts.semibold, color: c.sub }}>{kind}. </Text>
                                                {m.text}
                                            </Text>
                                            <Ionicons
                                                name={onSeek ? 'play' : 'chatbubble-outline'}
                                                size={13}
                                                color={c.text}
                                                style={{ opacity: st.hovered ? 1 : 0, marginTop: 4 }}
                                            />
                                        </>
                                    )}
                                </Pressable>
                            );
                        })}
                    </View>
                </View>
            )}

            {!!a.keyTerms.length && (
                <View>
                    {heading('Terms')}
                    <View style={styles.dFlips}>
                        {a.keyTerms.map(term => (
                            <FlipCard key={term.term} term={term.term} definition={term.definition} c={c} compact={!desktop} />
                        ))}
                    </View>
                </View>
            )}

            <View>
                {heading('Quick check')}
                <Text style={[styles.dQuestion, { color: c.text, fontFamily: c.fonts.medium }]}>{a.quiz.question}</Text>
                <View style={[styles.dQuizRow, !desktop && styles.mQuizRow]}>
                    {a.quiz.options.map((option, i) => {
                        const picked = answer === i;
                        const correct = i === a.quiz.correctIndex;
                        const shown = answer !== null;
                        const tone = shown && correct ? c.emerald : shown && picked ? c.rose : null;
                        return (
                            <Pressable
                                key={i}
                                disabled={shown}
                                onPress={() => setAnswer(i)}
                                accessibilityRole="button"
                                accessibilityState={{ selected: picked, disabled: shown }}
                                style={(st: any) => [
                                    styles.dQuizTile,
                                    !desktop && styles.mQuizTile,
                                    {
                                        borderColor: tone || (st.hovered ? c.text : c.rail),
                                        backgroundColor: shown && correct ? c.emeraldBg : shown && picked ? c.roseBg : 'transparent',
                                        opacity: shown && !correct && !picked ? 0.55 : 1,
                                    },
                                ]}
                            >
                                <View style={[styles.dQuizHead, !desktop && styles.mQuizHead]}>
                                    <Text style={[styles.dQuizLetter, !desktop && styles.mQuizLetter, { color: tone || c.text, fontFamily: c.fonts.semibold }]}>
                                        {String.fromCharCode(65 + i)}
                                    </Text>
                                    {shown && correct && <Ionicons name="checkmark-circle" size={20} color={c.emerald} />}
                                    {shown && picked && !correct && <Ionicons name="close-circle" size={20} color={c.rose} />}
                                </View>
                                <Text style={[styles.dBodySmall, { flex: 1, color: c.text, fontFamily: c.fonts.regular }]}>{option}</Text>
                            </Pressable>
                        );
                    })}
                </View>
                {answer !== null && (
                    <Text accessibilityLiveRegion="polite" style={[styles.dBodySmall, { marginTop: 14, color: c.sub, fontFamily: c.fonts.regular }]}>
                        <Text style={{ fontFamily: c.fonts.semibold, color: c.text }}>
                            {answer === a.quiz.correctIndex ? 'Correct. ' : 'Not quite. '}
                        </Text>
                        {a.quiz.explanation}
                    </Text>
                )}
            </View>
        </View>
    );

    const evidenceScale: { key: ClipAnalysis['reasoning']; label: string }[] = [
        { key: 'supported_in_clip', label: 'Shown in clip' },
        { key: 'needs_context', label: 'Needs context' },
        { key: 'opinion', label: 'Opinion' },
        { key: 'no_checkable_claim', label: 'No claim' },
    ];

    const desktopClaims = (a: ClipAnalysis) => {
        const r = reasoningMeta[a.reasoning];
        const tone = r.tone === 'emerald' ? c.emerald : r.tone === 'amber' ? c.amber : c.text;
        return (
            <View style={[styles.dStack, !desktop && styles.mStack]}>
                <View style={[styles.dHero, !desktop && styles.mHero, { backgroundColor: c.heroBg }]}>
                    <Text style={[styles.dQuoteMark, { color: c.heroSub, fontFamily: c.fonts.semibold }]}>{'\u201C'}</Text>
                    <Text style={[styles.dHeroLead, !desktop && styles.mOpenLead, { color: c.heroInk, fontFamily: c.fonts.medium }]}>{a.claim}</Text>
                </View>

                <View accessibilityLabel={`Verdict: ${r.label}`}>
                    <View style={styles.dScale}>
                        {evidenceScale.map(step => {
                            const on = step.key === a.reasoning;
                            return (
                                <View key={step.key} style={styles.dScaleStep}>
                                    <View style={[styles.dScaleBar, { backgroundColor: on ? tone : c.rail }]} />
                                    <Text style={[styles.dScaleLabel, { color: on ? tone : c.sub, fontFamily: on ? c.fonts.semibold : c.fonts.regular }]}>
                                        {step.label}
                                    </Text>
                                </View>
                            );
                        })}
                    </View>
                </View>

                <View>
                    {heading('In the clip')}
                    <Text style={[styles.dBody, { color: c.text, fontFamily: c.fonts.regular }]}>{a.evidence}</Text>
                </View>
                <Text style={[styles.dPull, !desktop && styles.mPull, { color: c.text, fontFamily: c.fonts.medium }]}>
                    <Text style={{ color: c.sub }}>What it leaves out: </Text>
                    {a.missingContext}
                </Text>

                <Pressable
                    disabled={sending}
                    onPress={() =>
                        send('Check the main factual claim in this clip against authoritative sources. Explain what is verified and what remains contested.', 'check')
                    }
                    accessibilityRole="button"
                    style={(st: any) => [styles.dPrimary, { backgroundColor: c.heroBg, opacity: st.pressed ? 0.7 : st.hovered ? 0.85 : 1 }]}
                >
                    <Text style={[styles.dPrimaryText, { color: c.heroInk, fontFamily: c.fonts.semibold }]}>Check sources with search</Text>
                    <Ionicons name="arrow-forward" size={17} color={c.heroInk} />
                </Pressable>

                {!!a.replyOutline.length && (
                    <View>
                        {heading('Reply in 30 seconds')}
                        {a.replyOutline.map((line, i) => (
                            <View key={i} style={[styles.dOutline, i > 0 && { borderTopWidth: 1, borderColor: c.border }]}>
                                <Text style={[styles.dNumeral, { color: c.sub, fontFamily: c.fonts.semibold }]}>{i + 1}</Text>
                                <Text style={[styles.dBody, { flex: 1, color: c.text, fontFamily: c.fonts.regular }]}>{line}</Text>
                            </View>
                        ))}
                        <View style={[styles.dTiles, { marginTop: 14 }]}>
                            {desktopTile('Turn this into a reply', 'Script, shots and a closing line', 'videocam-outline', 'reply', 'Help me turn this outline into a concise 30-second video reply.')}
                        </View>
                    </View>
                )}
            </View>
        );
    };

    const windowWidth = Math.min(width - 48, 760);
    const currentIndex = analysis ? analysis.moments.reduce((found, m, i) => (m.seconds <= moment ? i : found), -1) : -1;

    return (
        <Modal visible={visible} transparent animationType={desktop ? 'none' : 'slide'} onRequestClose={onClose}>
            <View style={[styles.backdrop, desktop && styles.desktopBackdrop]}>
                <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close Orvelis" />
                <Animated.View
                    style={
                        desktop
                            ? { opacity: enter, transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }, { scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.985, 1] }) }] }
                            : undefined
                    }
                >
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                    style={[
                        styles.sheet,
                        desktop && styles.desktopSheet,
                        {
                            backgroundColor: c.sheetBg,
                            borderColor: c.border,
                            width: desktop ? windowWidth : Math.min(width, 720),
                            height: desktop ? Math.min(height - 48, 840) : height - Math.max(insets.top, 16),
                            paddingBottom: insets.bottom,
                        },
                    ]}
                >
                    {!desktop && <View style={[styles.grip, { backgroundColor: c.soft }]} />}

                    {/* Crisp, integrated header combining brand + clip context */}
                    <View style={[styles.header, desktop && styles.dHeader, { borderColor: c.border }]}>
                        <View style={[styles.headerMark, desktop && styles.dHeaderMark]}>
                            <OrvelisMark
                                size={desktop ? 30 : 22}
                                thinking={loading && !error}
                                color={c.text}
                                coreColor={c.text}
                            />
                        </View>
                        <View style={{ flex: 1, minWidth: 0, gap: desktop ? 3 : 1 }}>
                            <Text style={[styles.brand, desktop && styles.dBrand, { color: c.text, fontFamily: c.fonts.semibold }]}>Orvelis</Text>
                            <View style={styles.clipSubRow}>
                                <Text style={[styles.clipSubText, desktop && styles.dClipSub, { color: c.sub, fontFamily: c.fonts.regular }]} numberOfLines={1}>
                                    {video?.title || 'Selected clip'}
                                </Text>
                                <Text style={[styles.clipDot, { color: desktop ? c.sub : c.faint }]}>·</Text>
                                <Text style={[styles.clipTime, desktop && styles.dClipSub, { color: desktop ? c.sub : c.faint, fontFamily: c.fonts.mono }]}>{stamp(moment)}</Text>
                            </View>
                        </View>
                        <Pressable
                            onPress={onClose}
                            accessibilityRole="button"
                            accessibilityLabel="Close analysis"
                            style={(state: any) => [
                                styles.closeBtn,
                                desktop
                                    ? { borderWidth: 1, borderColor: c.rail, backgroundColor: state.hovered ? c.hover : 'transparent', opacity: state.pressed ? 0.65 : 1 }
                                    : { backgroundColor: c.soft, opacity: state.pressed ? 0.65 : 1 },
                            ]}
                        >
                            <Ionicons name="close" size={18} color={desktop ? c.text : c.sub} />
                        </Pressable>
                    </View>

                    <View style={[styles.dTabs, !desktop && styles.mTabs, { borderColor: c.border }]}>
                        {tabs.map(({ value, label }) => {
                            const active = tab === value;
                            return (
                                <Pressable
                                    key={value}
                                    accessibilityRole="tab"
                                    accessibilityState={{ selected: active }}
                                    onPress={() => setTab(value)}
                                    style={(state: any) => [
                                        styles.dTab,
                                        { borderColor: active ? c.text : 'transparent', opacity: state.pressed ? 0.7 : 1 },
                                    ]}
                                >
                                    {(state: any) => (
                                        <Text
                                            style={[
                                                styles.dTabLabel,
                                                !desktop && styles.mTabLabel,
                                                {
                                                    color: active || state.hovered ? c.text : c.sub,
                                                    fontFamily: active ? c.fonts.semibold : c.fonts.medium,
                                                },
                                            ]}
                                        >
                                            {label}
                                        </Text>
                                    )}
                                </Pressable>
                            );
                        })}
                    </View>

                    {error && !(contextMode && tab === 'ask') ? (
                        <AnalysisRecovery
                            error={error}
                            unsupported={errorCode === 'MEDIA_UNSUPPORTED'}
                            signIn={signIn}
                            colors={c}
                            onRetry={retryAnalysis}
                            onDescribe={describe}
                            onClose={onClose}
                            wide={desktop}
                        />
                    ) : tab === 'ask' ? (
                        <View style={{ flex: 1 }}>
                            {contextMode && (
                                <View style={[styles.contextModeBar, { backgroundColor: c.tile, borderColor: c.tile }]}>
                                    <Ionicons name="create-outline" size={15} color={c.text} />
                                    <Text style={[styles.contextModeText, { color: c.text, fontFamily: c.fonts.regular }]}>
                                        Manual mode — answers use your description.
                                    </Text>
                                </View>
                            )}
                            <FlatList<DeepDiveMessage>
                                ref={list}
                                data={history}
                                keyExtractor={(_, i) => String(i)}
                                contentContainerStyle={[styles.scroll, desktop ? styles.dScroll : styles.mScroll]}
                                onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })}
                                ListEmptyComponent={
                                    <View style={{ gap: 22 }}>
                                        <View style={{ gap: 8 }}>
                                            <Text style={[styles.askTitle, desktop ? styles.dAskTitle : styles.mAskTitle, { color: c.text, fontFamily: c.fonts.semibold }]}>
                                                {contextMode ? 'Describe the claim or moment' : 'Ask about this clip'}
                                            </Text>
                                            <Text style={[styles.body, { color: c.sub, fontFamily: c.fonts.regular }]}>
                                                {contextMode
                                                    ? 'Paste a quote, statement, or question below.'
                                                    : loading
                                                        ? 'Draft a question while the breakdown loads — ready to send in a moment.'
                                                        : `Ask about the argument, cited sources, or timestamp ${stamp(moment)}.`}
                                            </Text>
                                        </View>
                                        <View>
                                            {(contextMode
                                                ? contextStarters.map(s => s.prompt)
                                                : analysis?.questions?.length
                                                    ? analysis.questions
                                                    : starterQuestions
                                            ).map((q, i) => (
                                                <Pressable
                                                    key={q}
                                                    onPress={() => setInput(q)}
                                                    accessibilityRole="button"
                                                    accessibilityHint="Puts this question in the box below"
                                                    style={(st: any) => [
                                                        styles.qRow,
                                                        { borderColor: c.border, borderTopWidth: i ? 1 : 0, backgroundColor: st.hovered ? c.hover : 'transparent', opacity: st.pressed ? 0.7 : 1 },
                                                    ]}
                                                >
                                                    <Text style={[styles.qNum, { color: c.sub, fontFamily: c.fonts.mono }]}>{String(i + 1).padStart(2, '0')}</Text>
                                                    <Text style={[styles.qText, { color: c.text, fontFamily: c.fonts.medium }]}>{q}</Text>
                                                    <Ionicons name="arrow-down" size={16} color={c.sub} style={{ marginTop: 3 }} />
                                                </Pressable>
                                            ))}
                                        </View>
                                    </View>
                                }
                                renderItem={({ item }) => (
                                    <View
                                        style={[
                                            styles.bubble,
                                            item.role === 'user'
                                                ? [styles.userBubble, { backgroundColor: c.heroBg }]
                                                : styles.dAnswer,
                                        ]}
                                    >
                                        {item.role === 'assistant' && (
                                            <View style={styles.aiSpeakerRow}>
                                                <OrvelisMark size={16} animated={false} color={c.text} coreColor={c.isDark ? '#809CC6' : '#A5BCDF'} />
                                                <Text style={[styles.speaker, { color: c.sub, fontFamily: c.fonts.medium }]}>
                                                    Orvelis
                                                </Text>
                                            </View>
                                        )}
                                        <Text
                                            selectable
                                            style={[
                                                styles.body,
                                                styles.dChat,
                                                {
                                                    color: item.role === 'user' ? c.heroInk : c.text,
                                                    fontFamily: c.fonts.regular,
                                                },
                                            ]}
                                        >
                                            {item.content}
                                        </Text>
                                        {!!item.sources?.length && (
                                            <View style={{ gap: 6, marginTop: 10 }}>
                                                <Text style={[styles.dTileHint, { color: c.sub, fontFamily: c.fonts.semibold }]}>Sources</Text>
                                                {item.sources.map((source, i) => (
                                                    <Pressable
                                                        key={`${source.url}-${i}`}
                                                        accessibilityRole="link"
                                                        onPress={() =>
                                                            Linking.openURL(source.url).catch(() =>
                                                                setChatError('Could not open this source.')
                                                            )
                                                        }
                                                        style={[styles.sourcePill, { backgroundColor: c.raised, borderColor: c.border }]}
                                                    >
                                                        <Text style={[styles.sourceText, { color: c.text, fontFamily: c.fonts.medium }]} numberOfLines={1}>
                                                            {i + 1}. {source.title}
                                                        </Text>
                                                        <Ionicons name="open-outline" size={12} color={c.sub} />
                                                    </Pressable>
                                                ))}
                                            </View>
                                        )}
                                        {item.searchEntryPoint && <SearchSuggestions html={item.searchEntryPoint} />}
                                    </View>
                                )}
                                ListFooterComponent={
                                    sending ? (
                                        <View style={{ paddingVertical: 14, alignItems: 'flex-start' }}>
                                            <ActivityIndicator size="small" color={c.text} />
                                        </View>
                                    ) : undefined
                                }
                            />

                            {!!chatError && (
                                <Text accessibilityRole="alert" style={[styles.errorText, { color: c.danger, fontFamily: c.fonts.regular }]}>
                                    {chatError}
                                </Text>
                            )}

                            {loading && !contextMode && (
                                <View style={[styles.draftBanner, { backgroundColor: c.surface, borderColor: c.border }]}>
                                    <ActivityIndicator size="small" color={c.text} />
                                    <Text style={[styles.draftText, { color: c.sub, fontFamily: c.fonts.regular }]}>
                                        Preparing clip context — you can draft your question now.
                                    </Text>
                                </View>
                            )}

                            <View style={[styles.composerWrap, desktop && styles.dComposerWrap, { borderColor: c.border, backgroundColor: c.sheetBg }]}>
                                <View style={[styles.composerBox, styles.dComposerBox, { backgroundColor: c.sheetBg, borderColor: c.rail }]}>
                                    <TextInput
                                        value={input}
                                        onChangeText={setInput}
                                        placeholder={
                                            contextMode
                                                ? 'Describe the claim or moment…'
                                                : `Ask about ${stamp(moment)} or the full clip…`
                                        }
                                        placeholderTextColor={c.faint}
                                        style={[styles.input, { color: c.text, fontFamily: c.fonts.regular }]}
                                        maxLength={4000}
                                        multiline
                                        accessibilityLabel={contextMode ? 'Your description and question' : 'Question about this video'}
                                    />
                                    <Pressable
                                        disabled={sendDisabled}
                                        onPress={() => send(input)}
                                        accessibilityRole="button"
                                        accessibilityLabel="Send question"
                                        style={({ pressed }) => [
                                            styles.sendBtn,
                                            {
                                                backgroundColor: c.heroBg,
                                                opacity: sendDisabled ? 0.3 : pressed ? 0.8 : 1,
                                            },
                                        ]}
                                    >
                                        <Ionicons name="arrow-up" size={18} color={c.heroInk} />
                                    </Pressable>
                                </View>
                            </View>
                        </View>
                    ) : loading ? (
                        <ScrollView contentContainerStyle={[styles.scroll, desktop ? styles.dScroll : styles.mScroll]} showsVerticalScrollIndicator={false}>
                            <AnalysisSkeleton
                                tab={tab}
                                moment={moment}
                                colors={c}
                                onJumpToAsk={() => setTab('ask')}
                            />
                        </ScrollView>
                    ) : (
                        <ScrollView contentContainerStyle={[styles.scroll, desktop ? styles.dScroll : styles.mScroll]} showsVerticalScrollIndicator={false}>
                            {analysis && (tab === 'understand' ? desktopSummary(analysis) : desktopClaims(analysis))}
                        </ScrollView>
                    )}
                </KeyboardAvoidingView>
                </Animated.View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    // ---- Desktop column ----
    dHeader: {
        paddingHorizontal: 32,
        paddingTop: 28,
        paddingBottom: 18,
        gap: 14,
    },
    dHeaderMark: {
        width: 36,
        height: 36,
    },
    dBrand: {
        fontSize: 20,
        lineHeight: 24,
        letterSpacing: -0.5,
    },
    dClipSub: {
        fontSize: 13.5,
        lineHeight: 18,
    },
    dTabs: {
        flexDirection: 'row',
        gap: 28,
        paddingHorizontal: 32,
        borderBottomWidth: 1,
    },
    dTab: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingTop: 6,
        paddingBottom: 12,
        borderBottomWidth: 2,
        marginBottom: -1,
    },
    dTabLabel: {
        fontSize: 15,
        lineHeight: 20,
        letterSpacing: -0.15,
    },
    mTabs: {
        paddingHorizontal: 20,
        gap: 24,
    },
    mTabLabel: {
        fontSize: 16,
        lineHeight: 21,
    },
    mAskTitle: {
        fontSize: 23,
        lineHeight: 29,
        letterSpacing: -0.6,
    },
    qRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 14,
        paddingVertical: 16,
        paddingHorizontal: 4,
    },
    qNum: {
        width: 22,
        fontSize: 13,
        lineHeight: 24,
        fontVariant: ['tabular-nums'],
    },
    qText: {
        flex: 1,
        fontSize: 17,
        lineHeight: 24,
        letterSpacing: -0.25,
    },
    mOpen: {
        flexDirection: 'column',
        gap: 18,
    },
    mOpenLead: {
        fontSize: 24,
        lineHeight: 31,
        letterSpacing: -0.6,
    },
    mStack: {
        gap: 30,
    },
    mPull: {
        fontSize: 18,
        lineHeight: 26,
        letterSpacing: -0.25,
    },
    mTile: {
        gap: 14,
        paddingHorizontal: 14,
        paddingTop: 14,
        paddingBottom: 14,
        borderRadius: 16,
    },
    mTileLabel: {
        fontSize: 14,
        lineHeight: 18,
    },
    mQuizRow: {
        flexDirection: 'column',
    },
    mQuizTile: {
        minHeight: 0,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        paddingVertical: 14,
    },
    mQuizHead: {
        minWidth: 26,
        gap: 8,
    },
    mQuizLetter: {
        fontSize: 24,
        lineHeight: 28,
    },
    mHero: {
        paddingHorizontal: 22,
        paddingTop: 22,
        paddingBottom: 22,
        gap: 18,
    },
    sStatus: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    sHero: {
        borderRadius: 22,
        padding: 22,
        gap: 12,
    },
    sScale: {
        flexDirection: 'row',
        gap: 6,
    },
    sTiles: {
        flexDirection: 'row',
        gap: 10,
    },
    sMoment: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        paddingVertical: 4,
    },
    mFlip: {
        flexBasis: 140,
        minHeight: 150,
    },
    mFlipTerm: {
        fontSize: 19,
        lineHeight: 24,
    },
    mScroll: {
        paddingHorizontal: 20,
        paddingTop: 20,
        paddingBottom: 48,
        gap: 0,
    },
    rWrap: {
        gap: 22,
        marginBottom: 40,
    },
    rTitle: {
        fontSize: 24,
        lineHeight: 30,
        letterSpacing: -0.6,
    },
    rActions: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
    },
    rPrimary: {
        minHeight: 48,
        paddingHorizontal: 22,
        borderRadius: 999,
        alignItems: 'center',
        justifyContent: 'center',
    },
    rSecondary: {
        minHeight: 48,
        paddingHorizontal: 20,
        borderRadius: 999,
        borderWidth: 1.5,
        alignItems: 'center',
        justifyContent: 'center',
    },
    rPrimaryText: {
        fontSize: 15.5,
    },
    rRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: 56,
        paddingHorizontal: 4,
    },
    dScroll: {
        paddingHorizontal: 32,
        paddingTop: 28,
        paddingBottom: 56,
    },
    dOpen: {
        flexDirection: 'row',
        alignItems: 'stretch',
        gap: 28,
    },
    dOpenText: {
        flex: 1,
        justifyContent: 'space-between',
        gap: 20,
        paddingTop: 4,
    },
    dOpenLead: {
        fontSize: 30,
        lineHeight: 39,
        letterSpacing: -0.9,
    },
    dPoster: {
        width: 180,
        aspectRatio: 9 / 16,
        borderRadius: 20,
        overflow: 'hidden',
        shadowColor: '#07080C',
        shadowOffset: { width: 0, height: 14 },
        shadowOpacity: 0.18,
        shadowRadius: 28,
        transform: [{ rotate: '-2deg' }],
    },
    dPosterEmpty: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    dPosterFade: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: '45%',
    },
    dPosterChip: {
        position: 'absolute',
        top: 12,
        left: 12,
        borderRadius: 999,
        paddingHorizontal: 9,
        paddingVertical: 3,
    },
    dPosterChipText: {
        fontSize: 12.5,
        fontVariant: ['tabular-nums'],
    },
    dScrub: {
        position: 'absolute',
        left: 14,
        right: 14,
        bottom: 12,
        height: 26,
        justifyContent: 'center',
    },
    dNow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 14,
        borderRadius: 16,
        paddingHorizontal: 16,
        paddingVertical: 14,
    },
    dNowStamp: {
        fontSize: 15,
        lineHeight: 22,
        fontVariant: ['tabular-nums'],
    },
    dFlips: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
    },
    dFlip: {
        flexGrow: 1,
        flexBasis: 200,
        minHeight: 132,
    },
    dFlipFace: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        borderWidth: 1.5,
        borderRadius: 18,
        padding: 18,
        justifyContent: 'space-between',
        backfaceVisibility: 'hidden',
    },
    dFlipBack: {
        justifyContent: 'flex-start',
        gap: 8,
    },
    dFlipTerm: {
        fontSize: 22,
        lineHeight: 27,
        letterSpacing: -0.5,
    },
    dFlipHint: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    dHero: {
        position: 'relative',
        overflow: 'hidden',
        borderRadius: 22,
        paddingHorizontal: 30,
        paddingTop: 30,
        paddingBottom: 26,
        gap: 26,
    },
    dHeroLead: {
        fontSize: 27,
        lineHeight: 36,
        letterSpacing: -0.75,
    },
    dQuoteMark: {
        fontSize: 64,
        lineHeight: 52,
        height: 34,
        marginBottom: -14,
    },
    dTrackWrap: {
        gap: 16,
    },
    dTrack: {
        position: 'relative',
        height: 26,
        justifyContent: 'center',
    },
    dTrackLine: {
        position: 'absolute',
        left: 0,
        right: 0,
        height: 2,
        borderRadius: 1,
    },
    dTrackHit: {
        position: 'absolute',
        top: 0,
        width: 26,
        height: 26,
        marginLeft: -13,
        alignItems: 'center',
        justifyContent: 'center',
    },
    dTrackDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        borderWidth: 2,
    },
    dTrackDotOn: {
        width: 16,
        height: 16,
        borderRadius: 8,
        borderWidth: 2,
    },
    dTrackCaption: {
        fontSize: 14.5,
        lineHeight: 21,
        minHeight: 42,
    },
    dPull: {
        fontSize: 20,
        lineHeight: 29,
        letterSpacing: -0.35,
    },
    dTiles: {
        flexDirection: 'row',
        gap: 10,
    },
    dTile: {
        flex: 1,
        gap: 22,
        borderRadius: 18,
        paddingHorizontal: 18,
        paddingTop: 18,
        paddingBottom: 16,
    },
    dTileIcon: {
        width: 36,
        height: 36,
        borderRadius: 11,
        alignItems: 'center',
        justifyContent: 'center',
    },
    dTileLabel: {
        fontSize: 15.5,
        lineHeight: 20,
        letterSpacing: -0.2,
    },
    dTileHint: {
        fontSize: 13.5,
        lineHeight: 18,
    },
    dTermRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 20,
        paddingVertical: 14,
    },
    dTermName: {
        width: 150,
        fontSize: 15.5,
        lineHeight: 22,
    },
    dQuizRow: {
        flexDirection: 'row',
        alignItems: 'stretch',
        gap: 10,
    },
    dQuizTile: {
        flex: 1,
        minHeight: 128,
        gap: 14,
        padding: 16,
        borderWidth: 1.5,
        borderRadius: 18,
    },
    dQuizHead: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    dQuizLetter: {
        fontSize: 30,
        lineHeight: 32,
        letterSpacing: -0.8,
    },
    dScale: {
        flexDirection: 'row',
        gap: 6,
    },
    dScaleStep: {
        flex: 1,
        gap: 10,
    },
    dScaleBar: {
        height: 6,
        borderRadius: 3,
    },
    dScaleLabel: {
        fontSize: 13.5,
        lineHeight: 18,
    },
    dStack: {
        gap: 36,
    },
    dLead: {
        fontSize: 26,
        lineHeight: 35,
        letterSpacing: -0.7,
    },
    dHeading: {
        fontSize: 17,
        lineHeight: 22,
        letterSpacing: -0.3,
        marginBottom: 14,
    },
    dBody: {
        fontSize: 16,
        lineHeight: 25,
    },
    dBodySmall: {
        fontSize: 15,
        lineHeight: 22,
    },
    dRailWrap: {
        position: 'relative',
    },
    dRailLine: {
        position: 'absolute',
        left: 59.5,
        top: 23,
        bottom: 23,
        width: 1,
    },
    dMoment: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
        paddingVertical: 12,
        paddingHorizontal: 10,
        marginHorizontal: -10,
        borderRadius: 12,
    },
    dStamp: {
        width: 40,
        textAlign: 'right',
        fontSize: 13.5,
        lineHeight: 22,
        fontVariant: ['tabular-nums'],
    },
    dDotCell: {
        width: 16,
        height: 22,
        alignItems: 'center',
        justifyContent: 'center',
    },
    dDot: {
        width: 9,
        height: 9,
        borderRadius: 4.5,
        borderWidth: 1.5,
    },
    dDotNow: {
        width: 13,
        height: 13,
        borderRadius: 6.5,
        borderWidth: 1.5,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 6,
    },
    dMomentText: {
        flex: 1,
        fontSize: 15.5,
        lineHeight: 22,
    },
    dQuestion: {
        fontSize: 18,
        lineHeight: 26,
        letterSpacing: -0.3,
        marginBottom: 14,
    },
    dPrimary: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        minHeight: 54,
        paddingHorizontal: 22,
        borderRadius: 14,
    },
    dPrimaryText: {
        fontSize: 15.5,
    },
    dOutline: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 16,
        paddingVertical: 14,
    },
    dAnswer: {
        alignSelf: 'stretch',
        paddingHorizontal: 0,
        paddingVertical: 4,
        maxWidth: '100%',
    },
    dChat: {
        fontSize: 16,
        lineHeight: 25,
    },
    dAskTitle: {
        fontSize: 26,
        lineHeight: 33,
        letterSpacing: -0.7,
    },
    dComposerWrap: {
        paddingHorizontal: 32,
        paddingTop: 16,
        paddingBottom: 28,
    },
    dComposerBox: {
        borderRadius: 18,
        borderWidth: 1,
    },
    dNumeral: {
        width: 22,
        fontSize: 22,
        lineHeight: 25,
        fontVariant: ['tabular-nums'],
    },
    backdrop: {
        flex: 1,
        backgroundColor: 'rgba(6, 8, 14, 0.56)',
        justifyContent: 'flex-end',
        alignItems: 'center',
    },
    desktopBackdrop: {
        justifyContent: 'center',
        backgroundColor: 'rgba(6, 8, 14, 0.5)',
    },
    sheet: {
        borderTopLeftRadius: 22,
        borderTopRightRadius: 22,
        overflow: 'hidden',
    },
    desktopSheet: {
        borderRadius: 24,
        borderWidth: 1,
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 28 },
        shadowOpacity: 0.28,
        shadowRadius: 60,
        elevation: 24,
    },
    grip: {
        width: 36,
        height: 4,
        borderRadius: 2,
        alignSelf: 'center',
        marginTop: 8,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 14,
        paddingBottom: 12,
        gap: 12,
    },
    headerMark: {
        width: 32,
        height: 32,
        alignItems: 'center',
        justifyContent: 'center',
    },
    brand: {
        fontSize: 17,
        lineHeight: 20,
        letterSpacing: -0.4,
    },
    clipSubRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
    },
    clipSubText: {
        fontSize: 12,
        lineHeight: 16,
        flexShrink: 1,
    },
    clipDot: {
        fontSize: 12,
    },
    clipTime: {
        fontSize: 11.5,
    },
    closeBtn: {
        width: 34,
        height: 34,
        borderRadius: 17,
        alignItems: 'center',
        justifyContent: 'center',
    },
    tabsTrack: {
        flexDirection: 'row',
        padding: 3,
        marginHorizontal: 20,
        marginBottom: 12,
        borderRadius: 12,
        borderWidth: 1,
        gap: 3,
    },
    tabItem: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        minHeight: 36,
        borderRadius: 9,
        paddingHorizontal: 8,
    },
    tabItemActive: {
        borderWidth: 1,
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 3,
        elevation: 1,
    },
    tabLabel: {
        fontSize: 12.5,
    },
    scroll: {
        paddingHorizontal: 20,
        paddingTop: 4,
        paddingBottom: 32,
        gap: 16,
        flexGrow: 1,
    },
    skeletonContainer: {
        gap: 28,
    },
    statusStrip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingHorizontal: 14,
        paddingVertical: 12,
        borderRadius: 13,
        borderWidth: 1,
    },
    statusDot: {
        width: 7,
        height: 7,
        borderRadius: 3.5,
    },
    statusText: {
        flex: 1,
        fontSize: 13,
    },
    statusTimer: {
        fontSize: 11.5,
    },
    skeletonGroup: {
        gap: 16,
    },
    skeletonLines: {
        gap: 10,
        paddingHorizontal: 2,
    },
    skeletonChips: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    skeletonMoments: {
        gap: 4,
    },
    momentSkeletonRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    waitShortcut: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingHorizontal: 14,
        paddingVertical: 13,
        borderRadius: 13,
        borderWidth: 1,
        marginTop: 4,
    },
    waitShortcutText: {
        flex: 1,
        fontSize: 13,
    },
    sectionBlock: {
        gap: 8,
    },
    sectionLabel: {
        fontSize: 10.5,
        lineHeight: 14,
        letterSpacing: 1.1,
    },
    summaryLead: {
        fontSize: 15,
        lineHeight: 23,
    },
    body: {
        fontSize: 14,
        lineHeight: 21,
    },
    cardBlock: {
        padding: 15,
        borderRadius: 14,
        borderWidth: 1,
        gap: 8,
    },
    actionRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    actionChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 9,
        borderRadius: 10,
        borderWidth: 1,
    },
    actionChipText: {
        fontSize: 12.5,
    },
    groupedList: {
        borderRadius: 14,
        borderWidth: 1,
        overflow: 'hidden',
    },
    momentRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
        padding: 14,
    },
    timePill: {
        minWidth: 44,
        paddingHorizontal: 7,
        paddingVertical: 4,
        borderRadius: 7,
        alignItems: 'center',
    },
    timeText: {
        fontSize: 11.5,
    },
    momentKind: {
        fontSize: 9.5,
        letterSpacing: 1,
    },
    termRow: {
        padding: 14,
        gap: 4,
    },
    termTitle: {
        fontSize: 14.5,
        lineHeight: 20,
    },
    quizQuestion: {
        fontSize: 14.5,
        lineHeight: 21,
    },
    quizOption: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingHorizontal: 13,
        paddingVertical: 11,
        borderRadius: 11,
        borderWidth: 1,
    },
    verdictPill: {
        alignSelf: 'flex-start',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 7,
        paddingHorizontal: 11,
        paddingVertical: 6,
        borderRadius: 99,
    },
    verdictText: {
        fontSize: 12,
    },
    claimText: {
        fontSize: 15.5,
        lineHeight: 23,
    },
    verifyBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingVertical: 13,
        paddingHorizontal: 16,
        borderRadius: 12,
    },
    recoveryCard: {
        padding: 20,
        borderRadius: 16,
        borderWidth: 1,
        gap: 10,
    },
    recoveryIconWrap: {
        width: 40,
        height: 40,
        borderRadius: 11,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    recoveryTitle: {
        fontSize: 18,
        lineHeight: 24,
        letterSpacing: -0.3,
    },
    recoveryActions: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
        marginTop: 6,
    },
    primaryBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 7,
        paddingVertical: 11,
        paddingHorizontal: 16,
        borderRadius: 11,
        minHeight: 42,
    },
    primaryBtnText: {
        fontSize: 13,
    },
    secondaryBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 11,
        paddingHorizontal: 15,
        borderRadius: 11,
        borderWidth: 1,
        minHeight: 42,
    },
    secondaryBtnText: {
        fontSize: 13,
    },
    starterRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 13,
        borderRadius: 13,
        borderWidth: 1,
    },
    starterIconWrap: {
        width: 32,
        height: 32,
        borderRadius: 9,
        alignItems: 'center',
        justifyContent: 'center',
    },
    starterRowText: {
        flex: 1,
        fontSize: 13.5,
    },
    contextModeBar: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginHorizontal: 20,
        marginBottom: 8,
        paddingHorizontal: 12,
        paddingVertical: 9,
        borderRadius: 10,
        borderWidth: 1,
    },
    contextModeText: {
        flex: 1,
        fontSize: 12,
    },
    askTitle: {
        fontSize: 19,
        lineHeight: 24,
        letterSpacing: -0.4,
    },
    promptRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 14,
        paddingVertical: 13,
        borderRadius: 13,
        borderWidth: 1,
    },
    promptText: {
        flex: 1,
        fontSize: 13.5,
        lineHeight: 19,
    },
    bubble: {
        gap: 6,
        padding: 14,
        borderRadius: 15,
        maxWidth: '94%',
    },
    userBubble: {
        alignSelf: 'flex-end',
    },
    aiBubble: {
        alignSelf: 'flex-start',
        borderWidth: 1,
        width: '100%',
        maxWidth: '100%',
    },
    aiSpeakerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 2,
    },
    speaker: {
        fontSize: 11.5,
    },
    sourcePill: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        paddingHorizontal: 11,
        paddingVertical: 8,
        borderRadius: 9,
        borderWidth: 1,
    },
    sourceText: {
        flex: 1,
        fontSize: 12,
    },
    errorText: {
        fontSize: 12.5,
        paddingHorizontal: 20,
        paddingBottom: 6,
    },
    draftBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 9,
        marginHorizontal: 20,
        marginBottom: 8,
        paddingHorizontal: 12,
        paddingVertical: 9,
        borderRadius: 10,
        borderWidth: 1,
    },
    draftText: {
        flex: 1,
        fontSize: 12,
    },
    composerWrap: {
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderTopWidth: StyleSheet.hairlineWidth,
    },
    composerBox: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: 8,
        borderRadius: 16,
        borderWidth: 1,
        paddingLeft: 14,
        paddingRight: 6,
        paddingVertical: 6,
    },
    input: {
        flex: 1,
        minHeight: 34,
        maxHeight: 110,
        paddingVertical: 6,
        fontSize: 14,
    },
    sendBtn: {
        width: 34,
        height: 34,
        borderRadius: 17,
        alignItems: 'center',
        justifyContent: 'center',
    },
});
