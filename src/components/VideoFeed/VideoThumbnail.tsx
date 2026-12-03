import React, { memo, useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { VideoView, useVideoPlayer } from 'expo-video';
import { usePalette } from '../../design-system/palette';
import { encodeVideoUrl } from '../../lib/utils/url';
import { PosterArt } from '../UI/PosterArt';

export interface VideoThumbnailProps {
    thumbnailUrl?: string | null;
    videoUrl?: string | null;
    title?: string;
    style?: any;
    resizeMode?: 'cover' | 'contain';
    keyTimeSeconds?: number;
    preview?: boolean;
    onDuration?: (seconds: number) => void;
    onError?: () => void;
}

function VideoStill({ url, time = 1.0, resizeMode = 'cover' }: { url: string; time?: number; resizeMode?: 'cover' | 'contain' }) {
    const encoded = encodeVideoUrl(url) || url;
    const player = useVideoPlayer(encoded, instance => {
        instance.muted = true;
        instance.loop = false;
        instance.pause();
        instance.currentTime = time;
    });

    useEffect(() => {
        if (player.duration > 0 && (!time || time === 1.0)) {
            player.currentTime = Math.min(Math.max(1.0, player.duration * 0.15), Math.max(0.1, player.duration - 0.2));
        }
    }, [player, time]);

    return (
        <VideoView
            player={player}
            nativeControls={false}
            contentFit={resizeMode}
            style={StyleSheet.absoluteFill}
        />
    );
}

export const VideoThumbnail = memo(({
    thumbnailUrl,
    videoUrl,
    title = 'video',
    style,
    resizeMode = 'cover',
    keyTimeSeconds = 1.0,
    onError,
}: VideoThumbnailProps) => {
    const p = usePalette();
    const [failedImage, setFailedImage] = useState(false);
    const hasRealThumb = !!thumbnailUrl && !/picsum\.photos|pravatar\.cc/.test(thumbnailUrl);

    useEffect(() => {
        setFailedImage(false);
    }, [thumbnailUrl]);

    return (
        <View style={[styles.container, style]}>
            <PosterArt seed={title} isDark={p.isDark} glyph={false} />
            {hasRealThumb && !failedImage ? (
                <Image
                    source={{ uri: thumbnailUrl! }}
                    style={StyleSheet.absoluteFill}
                    resizeMode={resizeMode}
                    onError={() => {
                        setFailedImage(true);
                        if (!videoUrl) onError?.();
                    }}
                />
            ) : videoUrl ? (
                <VideoStill url={videoUrl} time={keyTimeSeconds} resizeMode={resizeMode} />
            ) : null}
        </View>
    );
});
VideoThumbnail.displayName = 'VideoThumbnail';

const styles = StyleSheet.create({
    container: {
        ...(StyleSheet.absoluteFill as any),
        overflow: 'hidden',
    },
});
