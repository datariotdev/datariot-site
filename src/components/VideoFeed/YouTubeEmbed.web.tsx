/** @jsxImportSource react */
import React from 'react';
import { youtubeVideoId } from '../../lib/utils/youtube';
import { YouTubePlayer } from '../VideoPlayer/YouTubePlayer.web';

interface Props { sourceUrl: string; title: string; onError: () => void }

/** The official YouTube player with its own controls; opened by a tap, so it starts with sound. */
export default function YouTubeEmbed({ sourceUrl, onError }: Props) {
    const id = youtubeVideoId(sourceUrl);
    if (!id) throw new Error('Invalid YouTube source');
    return <YouTubePlayer videoId={id} playing active muted={false} onError={onError} />;
}
