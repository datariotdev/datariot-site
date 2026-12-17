type WebKitVideo = HTMLVideoElement & {
    webkitEnterFullscreen?: () => void;
    webkitRequestFullscreen?: () => Promise<void> | void;
};
type FullscreenDocument = Document & { webkitFullscreenElement?: Element | null };

export function isVideoFullscreen() {
    if (typeof document === 'undefined') return false;
    const current = document.fullscreenElement ?? (document as FullscreenDocument).webkitFullscreenElement;
    return current?.tagName === 'VIDEO';
}

// Call directly from the press handler so the browser still has user activation.
// Keep the same media element and expose the browser's controls only while expanded.
export async function enterVideoFullscreen(video: WebKitVideo | null, onExit: (video: HTMLVideoElement) => void) {
    if (!video) throw new Error('Video unavailable');
    const hadControls = video.controls;
    const restore = () => {
        document.removeEventListener('fullscreenchange', changed);
        document.removeEventListener('webkitfullscreenchange', changed);
        video.removeEventListener('webkitendfullscreen', ended);
        video.controls = hadControls;
    };
    const ended = () => {
        restore();
        onExit(video);
    };
    const changed = () => {
        const current = document.fullscreenElement ?? (document as FullscreenDocument).webkitFullscreenElement;
        if (current !== video) ended();
    };
    video.controls = true;
    document.addEventListener('fullscreenchange', changed);
    document.addEventListener('webkitfullscreenchange', changed);
    video.addEventListener('webkitendfullscreen', ended);
    try {
        if (video.requestFullscreen && document.fullscreenEnabled !== false) await video.requestFullscreen();
        else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
        else if (video.webkitRequestFullscreen) await video.webkitRequestFullscreen();
        else throw new Error('Full screen is unavailable');
    } catch (error) {
        restore();
        throw error;
    }
}
