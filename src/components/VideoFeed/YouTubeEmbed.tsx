import React from 'react';
import { ActivityIndicator, Linking, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';
import { youtubeVideoId } from '../../lib/utils/youtube';

interface Props { sourceUrl: string; title: string; onError: () => void }

// YouTube refuses embeds that arrive without a referring page, so the frame is hosted on our origin.
const ORIGIN = 'https://datariot.xyz';

function page(id: string, title: string) {
    const safeTitle = title.replace(/[<>&"]/g, '');
    const src = `https://www.youtube-nocookie.com/embed/${id}?playsinline=1&autoplay=1&rel=0&modestbranding=1&cc_load_policy=1&cc_lang_pref=en`;
    return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body{margin:0;height:100%;background:#000}iframe{position:fixed;inset:0;width:100%;height:100%;border:0}</style></head>
<body><iframe src="${src}" title="${safeTitle} — YouTube player" allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></body></html>`;
}

/** YouTube's own embedded player; links out of it open in the YouTube app or browser. */
export default function YouTubeEmbed({ sourceUrl, title, onError }: Props) {
    const id = youtubeVideoId(sourceUrl);
    if (!id) throw new Error('Invalid YouTube source');
    const openOutside = (url: string) => { Linking.openURL(url).catch(() => {}); };
    return (
        <WebView
            source={{ html: page(id, title), baseUrl: ORIGIN }}
            style={styles.player}
            allowsFullscreenVideo
            allowsInlineMediaPlayback
            mediaPlaybackRequiresUserAction={false}
            startInLoadingState
            renderLoading={() => <ActivityIndicator style={StyleSheet.absoluteFill} size="large" color="#FFFFFF" />}
            onError={onError}
            onOpenWindow={event => openOutside(event.nativeEvent.targetUrl)}
            onShouldStartLoadWithRequest={request => {
                if (request.isTopFrame === false || request.url === 'about:blank' || request.url.startsWith(ORIGIN)) return true;
                if (/^https:\/\/(?:www\.|m\.)?youtube\.com\//.test(request.url)) openOutside(request.url);
                return false;
            }}
        />
    );
}

const styles = StyleSheet.create({ player: { flex: 1, backgroundColor: '#000' } });
