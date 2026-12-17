/** @jsxImportSource react */
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Asset } from 'expo-asset';
import { usePalette } from '../../design-system/palette';
import { CARD_ASPECT, hexToRgb, startUploadRail } from './uploadRail';

interface Props {
    onVideo: () => void;
    /** Web only: a video file dropped onto the stage, as an object URL. */
    onVideoFile?: (uri: string) => void;
    busy?: boolean;
    signedIn?: boolean;
    compact?: boolean;
    /** The page colour behind the stage, so the rail melts into it. */
    pageColor: string;
}

// real Datariot clips from the feed (NASA science shorts), nine vertical cards side by side
const CLIPS = require('../../../assets/invite/clips.jpg');
const COUNT = 9;
const ICE = '#D9E4FF';
const INK = '#07090E';
const MONO = 'SpaceGrotesk_500Medium';
const STEPS = ['SELECT', 'TRIM', 'CAPTION', 'PUBLISH'];

/**
 * Upload by putting your clip into the feed: real clips flow past in 3D and part around an empty
 * screen. Tap the screen to pick a video, or on desktop drop a file onto the stage.
 */
export function UploadStage({ onVideo, onVideoFile, busy = false, signedIn = true, compact = false, pageColor }: Props) {
    const p = usePalette();
    const stage = useRef<any>(null);
    const canvas = useRef<HTMLCanvasElement | null>(null);
    const activeRef = useRef(false);
    const [dragging, setDragging] = useState(false);
    const [notice, setNotice] = useState('');
    const height = compact ? 400 : 470;
    const slotFill = compact ? 0.74 : 0.78;
    const slotH = Math.round(height * slotFill);
    const slotW = Math.round(slotH * CARD_ASPECT);
    const web = Platform.OS === 'web';
    const canDrop = web && !!onVideoFile;

    useEffect(() => { activeRef.current = dragging; }, [dragging]);

    useEffect(() => {
        if (!web || !canvas.current) return;
        const still = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        return startUploadRail(canvas.current, {
            bg: hexToRgb(pageColor),
            back: p.isDark ? [0.09, 0.10, 0.13] : [0.86, 0.89, 0.94],
            edge: p.isDark ? [0.855, 0.902, 0.969] : [0.027, 0.031, 0.047],
            edgeMix: p.isDark ? 0.45 : 0.55,
        }, { atlas: Asset.fromModule(CLIPS).uri, count: COUNT, still, slotFill, active: () => activeRef.current });
    }, [web, p.isDark, pageColor, slotFill]);

    // Drag and drop goes through the DOM node, which react-native-web hands back as the ref.
    useEffect(() => {
        if (!canDrop) return;
        const node = stage.current as HTMLElement | null;
        if (!node?.addEventListener) return;
        const isFile = (e: DragEvent) => Array.from(e.dataTransfer?.types || []).includes('Files');
        const over = (e: DragEvent) => { if (!isFile(e)) return; e.preventDefault(); setDragging(true); };
        const leave = (e: DragEvent) => { if (!node.contains(e.relatedTarget as Node | null)) setDragging(false); };
        const drop = (e: DragEvent) => {
            if (!isFile(e)) return;
            e.preventDefault();
            setDragging(false);
            const file = Array.from(e.dataTransfer?.files || []).find(item => item.type.startsWith('video/'));
            if (!file) { setNotice('NOT A VIDEO — TRY MP4, MOV OR WEBM'); return; }
            setNotice('');
            onVideoFile?.(URL.createObjectURL(file));
        };
        node.addEventListener('dragover', over);
        node.addEventListener('dragleave', leave);
        node.addEventListener('drop', drop);
        return () => {
            node.removeEventListener('dragover', over);
            node.removeEventListener('dragleave', leave);
            node.removeEventListener('drop', drop);
        };
    }, [canDrop, onVideoFile]);

    const faint = p.isDark ? 'rgba(217,228,255,0.5)' : 'rgba(7,8,12,0.45)';
    const text = p.isDark ? ICE : '#07080C';
    const status = busy ? 'OPENING' : !signedIn ? 'SIGN-IN REQUIRED' : dragging ? 'RECEIVING' : 'SLOT OPEN';
    const clear = pageColor + '00';

    return <View>
        <View ref={stage} style={[s.stage, { height }]}>
            {web ? React.createElement('canvas', { ref: canvas, style: { position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' } })
                : <View style={[s.nativeSlot, { width: slotW, height: slotH, marginLeft: -slotW / 2, marginTop: -slotH / 2 }]} />}
            {/* the rail melts into the page at both sides */}
            <LinearGradient pointerEvents="none" colors={[pageColor, clear]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={[s.fade, { left: 0 }]} />
            <LinearGradient pointerEvents="none" colors={[clear, pageColor]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={[s.fade, { right: 0 }]} />

            <View pointerEvents="none" style={[s.hud, compact && { paddingHorizontal: 18 }]}>
                <Text style={[s.mono, { color: text }]}>FEED <Text style={{ color: faint }}>/ NEXT SLOT</Text></Text>
                <View style={s.status}>
                    <View style={[s.dot, { backgroundColor: !signedIn ? faint : dragging || busy ? ICE : '#7CE3B0' }]} />
                    <Text accessibilityLiveRegion="polite" style={[s.mono, { color: !signedIn ? faint : text }]}>{status}</Text>
                </View>
            </View>

            <Pressable onPress={onVideo} disabled={busy} accessibilityRole="button"
                accessibilityLabel={signedIn ? 'Choose a video to upload' : 'Sign in to upload a video'}
                accessibilityState={{ disabled: busy, busy }}
                style={({ pressed, hovered }: any) => [s.slot, { width: slotW, height: slotH, marginLeft: -slotW / 2, marginTop: -slotH / 2, opacity: pressed ? 0.85 : 1 }]}>
                {({ hovered }: any) => <>
                    <View style={[s.plus, (hovered || dragging) && { transform: [{ scale: 1.08 }] }, dragging && { backgroundColor: '#FFFFFF' }]}>
                        {busy ? <ActivityIndicator color={INK} /> : <Feather name={!signedIn ? 'log-in' : dragging ? 'download' : 'plus'} size={24} color={INK} />}
                    </View>
                    <Text style={s.slotLabel}>{busy ? 'OPENING…' : !signedIn ? 'SIGN IN' : dragging ? 'RELEASE' : 'YOUR CLIP'}</Text>
                    <Text style={s.slotHint}>{dragging ? 'TO DROP IT IN' : canDrop && !compact ? 'TAP OR DROP A FILE' : 'TAP TO CHOOSE'}</Text>
                </>}
            </Pressable>
        </View>

        <View style={s.steps}>
            {STEPS.map((step, i) => <Text key={step} style={[s.mono, { color: i === 0 ? text : faint }]}>{i > 0 ? '→  ' : ''}{step}</Text>)}
        </View>
        {!!notice && <Text accessibilityLiveRegion="polite" style={[s.mono, s.notice]}>{notice}</Text>}
        {!signedIn && <Text style={[s.mono, s.notice, { color: faint }]}>YOU’LL CHOOSE YOUR CLIP AFTER SIGNING IN</Text>}
    </View>;
}

const s = StyleSheet.create({
    stage: { position: 'relative', width: '100%', overflow: 'hidden' },
    fade: { position: 'absolute', top: 0, bottom: 0, width: '16%' },
    nativeSlot: { position: 'absolute', left: '50%', top: '50%', borderRadius: 10, backgroundColor: '#090B11' },
    hud: { position: 'absolute', top: 6, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 4 },
    status: { flexDirection: 'row', alignItems: 'center', gap: 7 },
    dot: { width: 6, height: 6, borderRadius: 3 },
    mono: { fontFamily: MONO, fontSize: 10.5, letterSpacing: 1.4 },
    slot: { position: 'absolute', left: '50%', top: '50%', alignItems: 'center', justifyContent: 'center', gap: 6 },
    plus: { width: 58, height: 58, borderRadius: 29, backgroundColor: ICE, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
    slotLabel: { fontFamily: MONO, fontSize: 12, letterSpacing: 2, color: '#F4F7FF' },
    slotHint: { fontFamily: MONO, fontSize: 9, letterSpacing: 1.3, color: 'rgba(217,228,255,0.55)' },
    steps: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 14 },
    notice: { textAlign: 'center', color: '#FF9A92', marginTop: 10 },
});
