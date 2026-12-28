import { Platform } from 'react-native';
import { supabase } from '../supabase/client';

const ENDPOINT = Platform.OS === 'web' ? '/api/upload' : 'https://datariot.xyz/api/upload';
const FAILED = 'The video could not be uploaded. Please try again.';
const MESSAGES: Record<string, string> = {
    SIGN_IN_REQUIRED: 'Sign in again to upload your video.',
    INVALID_VIDEO: 'Use an MP4, MOV or WebM video.',
    VIDEO_TOO_LARGE: 'Choose a video smaller than 50 MB.',
    MEMBER_LIMIT: 'You have reached your limit of 2 GB of videos.',
    DAILY_LIMIT: 'You have reached today’s upload limit of 500 MB. Try again tomorrow.',
    TOO_MANY_UPLOADS: 'Too many uploads in a row. Try again in an hour.',
    STORAGE_FULL: 'Video storage is full right now, so new uploads are closed.',
    UPLOADS_PAUSED: 'Video uploads are paused right now. Please try again later.',
};

/** Puts one video into Datariot's Cloudflare storage and returns its public address. Safe to repeat with the same file name. */
export async function uploadVideo(file: string, body: Blob | ArrayBuffer, type: string, memberToken?: string): Promise<string> {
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
    if (link.upload) {
        const sent = await fetch(link.upload.url, { method: 'PUT', headers: link.upload.headers, body }).catch(() => null);
        if (!sent?.ok) throw new Error(FAILED);
    }
    return link.url;
}
