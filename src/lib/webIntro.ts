import { Platform } from 'react-native';

/** The opening animation inlined into the web page (web-intro/intro.js). Absent on native and in dev. */
interface DatariotIntro {
    start(options?: { fadeIn?: boolean; waiting?: boolean }): void;
    release(): void;
    cancel(): void;
    playOnReturn(): void;
}

const intro = (): DatariotIntro | undefined => Platform.OS === 'web' && typeof window !== 'undefined'
    ? (window as unknown as { DatariotIntro?: DatariotIntro }).DatariotIntro : undefined;

export const webIntro = {
    /** Sign in was pressed: the logo looks around while the server checks the password. */
    signInStarted: () => {
        if (!intro()) return;
        (document.activeElement as HTMLElement | null)?.blur?.();
        intro()?.start({ fadeIn: true, waiting: true });
    },
    /** The feed may open. */
    signInSucceeded: () => intro()?.release(),
    /** Back to the form, with its message. */
    signInFailed: () => intro()?.cancel(),
    /** Google sign-in leaves the page, so the animation waits for the return. */
    leavingForSignIn: () => intro()?.playOnReturn(),
};
