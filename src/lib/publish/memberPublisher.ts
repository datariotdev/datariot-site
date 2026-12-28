import { CLIPS_ENDPOINT, rememberPublished } from '../feed/memberClips';
import { social } from '../firebase/social';
import { readVideoFile, type UploadDetails } from './client';
import type { ExistingUpload } from './existingPublisher';
import { uploadVideo } from './mediaUpload';

const MESSAGES: Record<string, string> = {
    SIGN_IN_REQUIRED: 'Sign out and sign in again to publish.',
    INVALID_DETAILS: 'Check the title and the topic, then try again.',
    TOO_MANY_UPLOADS: 'Too many clips in a row. Try again in an hour.',
    UPLOADS_PAUSED: 'Publishing is paused right now. Please try again later.',
};

/** Publishes for someone who joined while the main database is offline. Retrying never uploads or publishes twice. */
export async function publishMemberClip(uri: string, details: UploadDetails, duration: number, progress: ExistingUpload, onProgress?: (percent: number) => void) {
    let token = await social.token();
    if (!progress.url) {
        const { body, mime, ext } = await readVideoFile(uri);
        progress.file ||= `${Date.now()}-${Math.random().toString(36).slice(2, 12).padEnd(6, '0')}.${ext}`;
        progress.url = await uploadVideo(progress.file, body, mime, onProgress, token);
        token = await social.token(); // A long upload can outlive the first one.
    }
    const response = await fetch(CLIPS_ENDPOINT, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
        body: JSON.stringify({ file: progress.file, title: details.title, description: details.description, category: details.category, tags: details.tags,
            sources: details.sources, language: details.language, duration, rights: details.rightsConfirmed }),
    }).catch(() => null);
    const answer = await response?.json().catch(() => null);
    if (!response?.ok || !answer?.clip) throw new Error(MESSAGES[answer?.error] || 'Your video arrived, but it was not published yet. Press publish again.');
    rememberPublished(answer.clip);
    return { videoId: answer.clip.id as string };
}
