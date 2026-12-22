import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { InlineVideo } from '../VideoPlayer/InlineVideo';
import { supabase } from '../../lib/supabase/client';

const ICE = '#D9E4FF';
const INK = '#07080C';

// Chat media is private, so a message's stored address does not open on its own. Participants get a temporary link.
const LINK_SECONDS = 6 * 60 * 60;
const MARKER = '/chat-media/';

function useMediaUrl(stored: string) {
    const at = stored.indexOf(MARKER);
    const path = at < 0 ? null : decodeURIComponent(stored.slice(at + MARKER.length).split('?')[0]);
    const [signed, setSigned] = useState<{ path: string; url: string | null } | null>(null);
    useEffect(() => {
        if (!path || !supabase) return;
        let alive = true;
        supabase.storage.from('chat-media').createSignedUrl(path, LINK_SECONDS)
            .then(({ data }: { data: { signedUrl: string } | null }) => { if (alive) setSigned({ path, url: data?.signedUrl ?? null }); })
            .catch(() => { if (alive) setSigned({ path, url: null }); });
        return () => { alive = false; };
    }, [path]);
    if (!path) return { url: stored, failed: false };
    if (signed?.path !== path) return { url: null, failed: false };
    return { url: signed.url, failed: !signed.url };
}

/** A video message: the first frame as a tile, tap to play with sound, tap again to pause. */
export function ChatVideo({ url }: { url: string }) {
    const [playing, setPlaying] = useState(false);
    const [failed, setFailed] = useState(false);
    const media = useMediaUrl(url);

    if (failed || media.failed) {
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
            {media.url && <InlineVideo url={media.url} playing={playing} muted={!playing} contentFit="cover" onError={() => setFailed(true)} />}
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
