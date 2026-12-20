import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { InlineVideo } from '../VideoPlayer/InlineVideo';

const ICE = '#D9E4FF';
const INK = '#07080C';

/** A video message: the first frame as a tile, tap to play with sound, tap again to pause. */
export function ChatVideo({ url }: { url: string }) {
    const [playing, setPlaying] = useState(false);
    const [failed, setFailed] = useState(false);

    if (failed) {
        return (
            <View style={[styles.tile, styles.failed]}>
                <Feather name="video-off" size={20} color="rgba(255,255,255,0.7)" />
                <Text style={styles.failedText}>Video unavailable</Text>
            </View>
        );
    }

    return (
        <Pressable accessibilityRole="button" accessibilityLabel={playing ? 'Pause video' : 'Play video'}
            onPress={() => setPlaying(value => !value)} style={styles.tile}>
            <InlineVideo url={url} playing={playing} muted={!playing} contentFit="cover" onError={() => setFailed(true)} />
            {!playing && (
                <View style={styles.playWrap} pointerEvents="none">
                    <View style={styles.play}>
                        <Feather name="play" size={20} color={INK} style={styles.playIcon} />
                    </View>
                </View>
            )}
        </Pressable>
    );
}

const styles = StyleSheet.create({
    tile: { width: 220, aspectRatio: 3 / 4, borderRadius: 18, overflow: 'hidden', backgroundColor: '#1A1D24' },
    playWrap: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' },
    play: { width: 50, height: 50, borderRadius: 25, backgroundColor: ICE, alignItems: 'center', justifyContent: 'center' },
    playIcon: { marginLeft: 3 },
    failed: { alignItems: 'center', justifyContent: 'center', gap: 8, aspectRatio: 16 / 9 },
    failedText: { fontFamily: 'Inter_500Medium', fontSize: 13, color: 'rgba(255,255,255,0.7)' },
});
