/** @jsxImportSource react */
import React, { useEffect, useRef, useState } from 'react';
import { View, ActivityIndicator, Platform } from 'react-native';
import { notify } from '../../lib/utils/dialog';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../../lib/supabase/hooks/useAuth';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SafeAreaView } from '../../components/UI/SafeAreaView';
import { usePalette } from '../../design-system/palette';
import { CreateStudio } from '../../components/Create/CreateStudio';
import { publishingOpen } from '../../lib/feed/memberClips';
import { getInsight } from '../../lib/insights';

function CreateScreen() {
    const { user, loading } = useAuth();
    const params = useLocalSearchParams<{ insight?: string; debateId?: string; side?: string; thesis?: string }>();
    const article = getInsight(typeof params.insight === 'string' ? params.insight : undefined);
    const p = usePalette();
    const insets = useSafeAreaInsets();
    const [picking, setPicking] = useState(false);
    const pickingRef = useRef(false);
    const background = p.isDark ? '#08090D' : '#F7F8FA';

    const standIn = user?.app_metadata?.provider === 'backup';
    const [clipsOpen, setClipsOpen] = useState(true);
    useEffect(() => {
        if (!standIn) return;
        let current = true;
        void publishingOpen().then(open => { if (current) setClipsOpen(open); });
        return () => { current = false; };
    }, [standIn]);

    /** Says so before any work goes into a clip or a thesis that cannot be published yet. */
    const paused = (kind: 'clip' | 'thesis' = 'clip') => {
        if (!standIn || (kind === 'clip' && clipsOpen)) return false;
        if (kind === 'thesis' && clipsOpen) notify('Debates are back in early January', 'You can publish a clip now.');
        else notify('Publishing is offline until early January', 'You can watch, like, save and comment on clips now.');
        return true;
    };

    const openEditor = (videoUri: string) => {
        if (!user) { router.push('/auth/login'); return; }
        if (paused()) return;
        // Carry the response context (an Insights article or a debate side) through the editor to publishing.
        const context: Record<string, string> = {};
        for (const key of ['insight', 'debateId', 'side', 'thesis'] as const) {
            const value = params[key];
            if (typeof value === 'string' && value) context[key] = value;
        }
        router.push({ pathname: '/editor', params: { ...context, videoUri } });
    };

    const pickVideo = async () => {
        if (!user) { router.push('/auth/login'); return; }
        if (paused() || pickingRef.current) return;
        pickingRef.current = true;
        setPicking(true);
        try {
            if (Platform.OS !== 'web') {
                const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
                if (status !== 'granted') {
                    notify('Permission needed', 'Allow access to your videos to choose a clip.');
                    return;
                }
            }
            const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['videos'], allowsEditing: true, quality: 1 });
            if (!result.canceled && result.assets?.[0]) openEditor(result.assets[0].uri);
        } catch {
            notify('Couldn’t open your videos', 'Please try again.');
        } finally {
            pickingRef.current = false;
            setPicking(false);
        }
    };

    return <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: background }}>
        <StatusBar style={p.isDark ? 'light' : 'dark'} />
        {loading ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={p.accent} /></View>
            : <CreateStudio onVideo={pickVideo} onVideoFile={openEditor} onThesis={() => { if (!paused('thesis')) router.push(user ? '/publish' : '/auth/login'); }}
                busy={picking} bottomInset={insets.bottom} signedIn={!!user} respondingTo={article?.title} />}
    </SafeAreaView>;
}

export default CreateScreen;
