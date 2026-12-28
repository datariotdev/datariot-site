import { Platform } from 'react-native';
import { supabase } from '../supabase/client';

const ENDPOINT = Platform.OS === 'web' ? '/api/upload' : 'https://datariot.xyz/api/upload';
const FAILED = 'The video could not be uploaded. Please try again.';
const MESSAGES: Record<string, string> = {
    SIGN_IN_REQUIRED: 'Sign in again to upload your video.',
    INVALID_VIDEO: 'Use an MP4, MOV or WebM video.',
    VIDEO_TOO_LARGE: 'Choose a video of up to 1 GB.',
    MEMBER_LIMIT: 'You have reached your limit of 2 GB of videos.',
    TOO_MANY_UPLOADS: 'Too many uploads in a row. Try again in an hour.',
    STORAGE_FULL: 'There is not enough video storage left for this file. Try a smaller one.',
    UPLOADS_PAUSED: 'Video uploads are paused right now. Please try again later.',
};

/** Sends the file and reports whole percents. A big video takes minutes, so the screen is kept awake meanwhile. */
async function send(url: string, headers: Record<string, string>, body: Blob | ArrayBuffer, onProgress?: (percent: number) => void) {
    const lock = await (globalThis.navigator as any)?.wakeLock?.request?.('screen').catch(() => null);
    try {
        return await new Promise<boolean>(resolve => {
            const request = new XMLHttpRequest();
            request.open('PUT', url);
            Object.entries(headers).forEach(([name, value]) => request.setRequestHeader(name, value));
            if (onProgress) request.upload.onprogress = event => { if (event.lengthComputable) onProgress(Math.floor(event.loaded / event.total * 100)); };
            request.onload = () => resolve(request.status >= 200 && request.status < 300);
            request.onerror = request.onabort = request.ontimeout = () => resolve(false);
            request.send(body);
        });
    } finally { void lock?.release?.().catch(() => {}); }
}

/** Puts one video into Datariot's Cloudflare storage and returns its public address. Safe to repeat with the same file name. */
export async function uploadVideo(file: string, body: Blob | ArrayBuffer, type: string, onProgress?: (percent: number) => void, memberToken?: string): Promise<string> {
    const token = memberToken ?? (await supabase.auth.getSession()).data.session?.access_token;
    if (!token) throw new Error(MESSAGES.SIGN_IN_REQUIRED);
    const size = body instanceof ArrayBuffer ? body.byteLength : body.size;
    const answer = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
        body: JSON.stringify({ file, type, size }),
    }).catch(() => null);
    const link = await answer?.json().catch(() => null);
    if (!answer?.ok || !link?.url) throw new Error(MESSAGES[link?.error] || FAILED);
    if (link.upload && !await send(link.upload.url, link.upload.headers, body, onProgress)) throw new Error(FAILED);
    return link.url;
}
