import { Platform } from 'react-native';
import { supabase } from '../supabase/client';

const ENDPOINT = Platform.OS === 'web' ? '/api/upload-url' : 'https://datariot.xyz/api/upload-url';
const MESSAGES: Record<string, string> = {
    SIGN_IN_REQUIRED: 'Sign in to publish your video.',
    FILE_TOO_LARGE: 'Choose a video smaller than 50 MB.',
    STORAGE_FULL: 'Datariot’s video storage is full right now. Please try again later.',
};

/** Sends a clip straight to Datariot's R2 bucket and returns its public address. */
export async function uploadToMediaStore(body: Blob | ArrayBuffer, mime: string): Promise<string> {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error(MESSAGES.SIGN_IN_REQUIRED);
    const size = 'byteLength' in body ? body.byteLength : body.size;
    const failed = 'The video could not be uploaded. Please try again.';
    try {
        const response = await fetch(ENDPOINT, {
            method: 'POST',
            headers: { 'content-type': 'application/json', authorization: `Bearer ${session.access_token}` },
            body: JSON.stringify({ mime, size }),
        });
        const link = await response.json();
        if (!response.ok) throw new Error(MESSAGES[link.error] || failed);
        const stored = await fetch(link.uploadUrl, { method: 'PUT', headers: link.headers, body });
        if (!stored.ok) throw new Error(failed);
        return link.publicUrl;
    } catch (error) {
        if (error instanceof Error && Object.values(MESSAGES).includes(error.message)) throw error;
        throw new Error(failed);
    }
}
