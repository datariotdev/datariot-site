import type { BackupAccount } from '../auth/backupAccount';

export interface SocialComment { id: string; user_id: string; name: string; text: string; created_at: string; parent_id: string | null; likes_count: number }
export interface Social {
    /** Google sign-in, likes and comments work without the main service on this platform. */
    available: boolean;
    /** Loads the SDK early, so the Google window opens straight from the tap. */
    prepare(): Promise<void>;
    signInWithGoogle(): Promise<BackupAccount>;
    /** Gives an email account made during the outage its own place in Firebase. */
    link(email: string, password: string, username: string): Promise<boolean>;
    /** Changes the name shown on new comments. */
    rename(name: string): Promise<void>;
    signOut(): Promise<void>;
    /** The id that signs this member's comments and clips. */
    me(): Promise<string | null>;
    /** A fresh proof of who is publishing, for Datariot's own server. */
    token(): Promise<string>;
    covers(clipId: string | null | undefined): boolean;
    likes(): Promise<{ counts: Record<string, number>; mine: Set<string> }>;
    setLike(clipId: string, liked: boolean): Promise<{ error: unknown }>;
    comments(clipId: string, viewerId?: string): Promise<SocialComment[]>;
    addComment(clipId: string, text: string, parent: string | null): Promise<void>;
    removeComment(clipId: string, id: string): Promise<void>;
}

const unavailable = async (): Promise<never> => { throw new Error('This is temporarily offline. Please try again later.'); };

/** The apps keep waiting for the main service; the website uses social.web.ts. */
export const social: Social = {
    available: false,
    prepare: async () => {},
    signInWithGoogle: unavailable,
    link: async () => false,
    rename: unavailable,
    signOut: async () => {},
    me: async () => null,
    token: unavailable,
    covers: () => false,
    likes: async () => ({ counts: {}, mine: new Set() }),
    setLike: unavailable,
    comments: unavailable,
    addComment: unavailable,
    removeComment: unavailable,
};
