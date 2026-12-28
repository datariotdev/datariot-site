import type { BackupAccount } from '../auth/backupAccount';
import type { Social } from './social';

/**
 * Google sign-in, likes and comments on the backup clips while the main service is offline.
 * Access is decided by firebase/firestore.rules; these values are public by design.
 */
const config = {
    apiKey: 'AIzaSyDlrbETNpLOB_wFQAhSEnutGiD1uWciVQQ',
    authDomain: 'datariot.firebaseapp.com',
    projectId: 'datariot',
    appId: '1:637702636847:web:5b2f396c96e5c9cef78dda',
};
const CLIP = /^da7a0000-0000-4000-8000-\d{12}$/;
const COMMENTS = 100;
const OFFLINE = 'This is temporarily offline. Please try again later.';

async function start() {
    const [{ initializeApp }, auth, store] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore/lite')]);
    const app = initializeApp(config);
    const session = auth.initializeAuth(app, {
        persistence: [auth.indexedDBLocalPersistence, auth.browserLocalPersistence],
        popupRedirectResolver: auth.browserPopupRedirectResolver,
    });
    await session.authStateReady();
    return { auth, store, session, db: store.getFirestore(app) };
}
let started: ReturnType<typeof start> | undefined;
const sdk = () => started ??= start().catch(error => { started = undefined; throw error; });

const code = (error: unknown) => (error as { code?: string })?.code ?? '';

async function member() {
    const kit = await sdk();
    if (!kit.session.currentUser) throw new Error('Sign out and sign in again to like, comment and publish.');
    return { ...kit, user: kit.session.currentUser };
}

export const social: Social = {
    available: true,

    async prepare() { await sdk().catch(() => {}); },

    async signInWithGoogle() {
        const { auth, session } = await sdk().catch(() => { throw new Error(OFFLINE); });
        const provider = new auth.GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account' });
        try {
            const { user } = await auth.signInWithPopup(session, provider);
            // Comments are public, so only the first name is shown, never the full name or the email.
            // A name the member chose on the edit screen stays as they wrote it.
            const full = user.providerData.find(info => info.providerId === 'google.com')?.displayName;
            const chosen = user.displayName && user.displayName !== full ? user.displayName : null;
            const username = chosen ?? (full?.trim().split(/\s+/)[0].slice(0, 40) || 'Member');
            if (user.displayName !== username) await auth.updateProfile(user, { displayName: username });
            return { id: user.uid, email: user.email ?? '', username, google: true, social: true } satisfies BackupAccount;
        } catch (error) {
            if (code(error) === 'auth/popup-blocked') throw new Error('Your browser blocked the Google window. Allow pop-ups for datariot.xyz and try again.');
            if (/popup-closed|cancelled-popup/.test(code(error))) throw new Error('Google sign-in was closed before it finished.');
            throw new Error(OFFLINE);
        }
    },

    async link(email, password, username) {
        try {
            const { auth, session } = await sdk();
            const { user } = await auth.signInWithEmailAndPassword(session, email, password)
                .catch(error => {
                    if (!/invalid-credential|user-not-found/.test(code(error))) throw error;
                    return auth.createUserWithEmailAndPassword(session, email, password);
                });
            if (!user.displayName) await auth.updateProfile(user, { displayName: username });
            return true;
        } catch (error) {
            console.warn('[social] No likes and comments for this account:', code(error) || error);
            return false;
        }
    },

    async rename(name) {
        const { auth, session } = await sdk().catch(() => { throw new Error(OFFLINE); });
        // Accounts without likes and comments have no name here to change.
        if (!session.currentUser) return;
        await auth.updateProfile(session.currentUser, { displayName: name.slice(0, 40) }).catch(() => { throw new Error(OFFLINE); });
    },

    async signOut() {
        const kit = await sdk().catch(() => null);
        await kit?.session.signOut();
    },

    async me() { return (await sdk()).session.currentUser?.uid ?? null; },

    async token() {
        const { user } = await member();
        return user.getIdToken().catch(() => { throw new Error(OFFLINE); });
    },

    covers: clipId => !!clipId && CLIP.test(clipId),

    async likes() {
        const { store, session, db } = await sdk();
        const uid = session.currentUser?.uid;
        const [counts, mine] = await Promise.all([
            fetch('/api/likes').then(r => (r.ok ? r.json() : {})).catch(() => ({})) as Promise<Record<string, number>>,
            uid ? store.getDocs(store.query(store.collection(db, 'likes'), store.where('uid', '==', uid)))
                .then(found => new Set(found.docs.map(like => like.get('clip') as string))) : new Set<string>(),
        ]);
        return { counts, mine };
    },

    async setLike(clipId, liked) {
        try {
            const { store, db, user } = await member();
            const like = store.doc(db, 'likes', `${user.uid}_${clipId}`);
            const batch = store.writeBatch(db);
            if (liked) batch.set(like, { uid: user.uid, clip: clipId, at: store.serverTimestamp() });
            else batch.delete(like);
            batch.set(store.doc(db, 'clips', clipId), { likes: store.increment(liked ? 1 : -1) }, { merge: true });
            await batch.commit();
            return { error: null };
        } catch (error) {
            return { error };
        }
    },

    async comments(clipId, viewerId) {
        const { store, session, db } = await sdk();
        const found = await store.getDocs(store.query(store.collection(db, 'clips', clipId, 'comments'), store.orderBy('at', 'desc'), store.limit(COMMENTS)));
        const uid = session.currentUser?.uid;
        return found.docs.map(item => {
            const { uid: author, name, text, at, parent } = item.data();
            return { id: item.id, user_id: author === uid && viewerId ? viewerId : author, name, text, created_at: at.toDate().toISOString(), parent_id: parent, likes_count: 0 };
        });
    },

    async addComment(clipId, text, parent) {
        const { store, db, user } = await member();
        await store.addDoc(store.collection(db, 'clips', clipId, 'comments'), {
            uid: user.uid, name: user.displayName || 'Member', text: text.slice(0, 1000), at: store.serverTimestamp(), parent,
        });
    },

    async removeComment(clipId, id) {
        const { store, db } = await member();
        await store.deleteDoc(store.doc(db, 'clips', clipId, 'comments', id));
    },
};
