import { useCallback } from 'react';
import { useRouter } from 'expo-router';
import { useAuth } from './useAuth';

/** Runs an action for a signed-in viewer, or takes a guest to sign-in instead of ignoring the tap. */
export function useMemberAction() {
    const router = useRouter();
    const { user, loading } = useAuth();
    return useCallback((action: () => void) => {
        if (user) action();
        else if (!loading) router.push('/auth/login');
    }, [user, loading, router]);
}
