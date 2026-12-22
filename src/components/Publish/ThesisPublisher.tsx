import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { decode } from 'base64-arraybuffer';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../lib/supabase/hooks/useAuth';
import { supabase } from '../../lib/supabase/client';
import { generateDebateSeed, type DebateSeed } from '../../lib/ai/client';
import { usePalette } from '../../design-system/palette';
import { LOGO_ICE, LOGO_INK, navigationColors } from '../Navigation/navigationColors';
import { SafeAreaView } from '../UI/SafeAreaView';
import { Avatar } from '../UI/Avatar';
import { OrvelisMark } from '../UI/OrvelisMark';
import { TechIcon } from '../UI/TechIcon';

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const IMAGE_TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };

async function uploadImage(image: ImagePicker.ImagePickerAsset, userId: string): Promise<string> {
    let body: Blob | ArrayBuffer;
    let mime = image.mimeType || 'image/jpeg';
    let size: number;
    if (Platform.OS === 'web') {
        body = await (await fetch(image.uri)).blob();
        mime = body.type || mime;
        size = body.size;
    } else {
        body = decode(await FileSystem.readAsStringAsync(image.uri, { encoding: 'base64' }));
        size = body.byteLength;
    }
    const extension = IMAGE_TYPES[mime];
    if (!extension) throw new Error('Use a JPG, PNG, WebP or GIF image.');
    if (size > MAX_IMAGE_BYTES) throw new Error('Choose an image smaller than 10 MB.');
    const path = `${userId}/${Date.now()}.${extension}`;
    const bucket = supabase.storage.from('posts');
    const { error } = await bucket.upload(path, body, { contentType: mime });
    if (error) throw new Error('The image couldn’t be uploaded. Please try again.');
    return bucket.getPublicUrl(path).data.publicUrl;
}

/** Writes a new thesis for debate: text, an optional picture and optional opening arguments from Orvelis. */
export function ThesisPublisher({ initialText }: { initialText: string }) {
    const router = useRouter();
    const { user, loading } = useAuth();
    const p = usePalette();
    const ink = navigationColors(p.isDark).ink;
    const [text, setText] = useState(initialText);
    const [image, setImage] = useState<ImagePicker.ImagePickerAsset | null>(null);
    const [seed, setSeed] = useState<DebateSeed | null>(null);
    const [profile, setProfile] = useState<{ username: string | null; avatar_url: string | null } | null>(null);
    const [suggesting, setSuggesting] = useState(false);
    const [posting, setPosting] = useState(false);
    const [error, setError] = useState('');
    const sending = useRef(false);
    const userId = user?.id;

    useEffect(() => {
        if (!userId || !supabase) return;
        let alive = true;
        supabase.from('profiles').select('username, avatar_url').eq('id', userId).maybeSingle()
            .then(({ data }: { data: { username: string | null; avatar_url: string | null } | null }) => { if (alive) setProfile(data); });
        return () => { alive = false; };
    }, [userId]);

    const close = () => router.canGoBack() ? router.back() : router.replace('/create');
    const canPost = !posting && !suggesting && (!!text.trim() || !!image);

    const pickImage = async () => {
        setError('');
        try {
            const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
            if (!result.canceled && result.assets?.[0]) setImage(result.assets[0]);
        } catch {
            setError('Your photos couldn’t be opened. Check the permission and try again.');
        }
    };

    const suggest = async () => {
        if (!text.trim() || suggesting) return;
        setSuggesting(true);
        setError('');
        try {
            const result = await generateDebateSeed(text.trim());
            setText(result.thesis);
            setSeed(result);
        } catch (err) {
            console.warn('Orvelis suggestion failed:', err);
            setError('Orvelis couldn’t work on this right now. Try again in a minute.');
        } finally {
            setSuggesting(false);
        }
    };

    const post = async () => {
        if (!user || !canPost || sending.current) return;
        sending.current = true;
        setPosting(true);
        setError('');
        try {
            const imageUrl = image ? await uploadImage(image, user.id) : null;
            const { data, error: postError } = await supabase.from('posts')
                .insert({ user_id: user.id, content: text.trim(), image_url: imageUrl, is_published: true })
                .select('id').single();
            if (postError) throw new Error('The thesis couldn’t be posted. Please try again.');
            if (seed?.arguments.length) {
                const { error: seedError } = await supabase.from('comments').insert(seed.arguments.map(argument => ({
                    post_id: data.id, user_id: user.id, text: `AI_ORACLE:|${argument.side}:|${argument.text}`,
                })));
                // The thesis itself is live, so opening arguments that failed are not worth an error.
                if (seedError) console.warn('Opening arguments were not saved:', seedError.message);
            }
            router.replace({ pathname: '/debate/[id]', params: { id: data.id } });
        } catch (err) {
            setError(err instanceof Error ? err.message : 'The thesis couldn’t be posted. Please try again.');
        } finally {
            sending.current = false;
            setPosting(false);
        }
    };

    const header = (action?: React.ReactNode) => <View style={[s.header, { borderBottomColor: p.border }]}>
        <Pressable accessibilityRole="button" onPress={close} style={({ pressed }) => [s.cancel, pressed && { opacity: 0.6 }]}>
            <Text style={{ color: p.sub, fontFamily: p.fonts.medium, fontSize: 16 }}>Cancel</Text>
        </Pressable>
        {action}
    </View>;

    if (!user) return <SafeAreaView style={[s.root, { backgroundColor: p.bg }]} edges={['top']}>
        <Stack.Screen options={{ headerShown: false }} />
        {header()}
        <View style={s.guest}>
            {loading ? <ActivityIndicator color={ink} /> : <>
                <Text accessibilityRole="header" style={{ color: p.text, fontFamily: p.fonts.semibold, fontSize: 23, textAlign: 'center' }}>Sign in to start a debate</Text>
                <Text style={{ color: p.sub, fontFamily: p.fonts.regular, fontSize: 15, textAlign: 'center' }}>Put a thesis out there and let people argue it.</Text>
                <Pressable accessibilityRole="button" onPress={() => router.push('/auth/login')} style={({ pressed }) => [s.post, { marginTop: 8 }, pressed && { opacity: 0.8 }]}>
                    <Text style={[s.postText, { fontFamily: p.fonts.semibold }]}>Sign in</Text>
                </Pressable>
            </>}
        </View>
    </SafeAreaView>;

    return <SafeAreaView style={[s.root, { backgroundColor: p.bg }]} edges={['top']}>
        <Stack.Screen options={{ headerShown: false }} />
        {header(<Pressable accessibilityRole="button" accessibilityLabel="Post thesis" accessibilityState={{ disabled: !canPost }} disabled={!canPost}
            onPress={() => { void post(); }} style={({ pressed }) => [s.post, !canPost && !posting && { opacity: 0.45 }, pressed && { opacity: 0.8 }]}>
            {posting ? <ActivityIndicator size="small" color={LOGO_INK} /> : <Text style={[s.postText, { fontFamily: p.fonts.semibold }]}>Post</Text>}
        </Pressable>)}
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.root}>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
                <View style={s.author}>
                    <Avatar uri={profile?.avatar_url} name={profile?.username || user.email || ''} size={40} />
                    <Text style={{ color: p.text, fontFamily: p.fonts.semibold, fontSize: 16 }}>{profile?.username ? `@${profile.username}` : 'You'}</Text>
                </View>
                <TextInput accessibilityLabel="Your thesis" value={text} onChangeText={setText} multiline autoFocus maxLength={1000}
                    placeholder="State your thesis…" placeholderTextColor={p.faint}
                    style={[s.input, { color: p.text, fontFamily: p.fonts.regular }, Platform.OS === 'web' && ({ outlineStyle: 'none' } as object)]} />
                {image && <View style={[s.image, { backgroundColor: p.soft, aspectRatio: Math.max(0.8, Math.min(2, (image.width || 4) / (image.height || 3))) }]}>
                    <Image source={{ uri: image.uri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                    <Pressable accessibilityRole="button" accessibilityLabel="Remove image" hitSlop={8} onPress={() => setImage(null)} style={s.remove}>
                        <TechIcon name="close" size={16} color={LOGO_INK} strokeWidth={2} />
                    </Pressable>
                </View>}
                {seed && <View style={[s.seed, { backgroundColor: p.soft }]}>
                    <Text style={{ flex: 1, color: p.text, fontFamily: p.fonts.regular, fontSize: 14, lineHeight: 20 }}>
                        Orvelis will open the debate with {seed.arguments.length} {seed.arguments.length === 1 ? 'argument' : 'arguments'}.
                    </Text>
                    <Pressable accessibilityRole="button" hitSlop={8} onPress={() => setSeed(null)}>
                        <Text style={{ color: ink, fontFamily: p.fonts.semibold, fontSize: 14 }}>Remove</Text>
                    </Pressable>
                </View>}
                {!!error && <Text accessibilityRole="alert" style={{ color: p.danger, fontFamily: p.fonts.medium, fontSize: 14 }}>{error}</Text>}
                <View style={s.tools}>
                    <Pressable accessibilityRole="button" onPress={() => { void pickImage(); }}
                        style={({ pressed }) => [s.tool, { backgroundColor: p.soft }, pressed && { opacity: 0.7 }]}>
                        <Feather name="image" size={17} color={ink} />
                        <Text style={{ color: ink, fontFamily: p.fonts.medium, fontSize: 14 }}>{image ? 'Change image' : 'Add image'}</Text>
                    </Pressable>
                    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !text.trim() || suggesting }} disabled={!text.trim() || suggesting} onPress={() => { void suggest(); }}
                        style={({ pressed }) => [s.tool, { backgroundColor: p.soft }, !text.trim() && { opacity: 0.5 }, pressed && { opacity: 0.7 }]}>
                        {suggesting ? <ActivityIndicator size="small" color={ink} /> : <OrvelisMark size={18} color={ink} />}
                        <Text style={{ color: ink, fontFamily: p.fonts.medium, fontSize: 14 }}>{suggesting ? 'Sharpening…' : 'Sharpen with Orvelis'}</Text>
                    </Pressable>
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    </SafeAreaView>;
}

const s = StyleSheet.create({
    root: { flex: 1 },
    header: { minHeight: 60, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, borderBottomWidth: StyleSheet.hairlineWidth },
    cancel: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
    post: { minWidth: 76, minHeight: 40, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, borderRadius: 12, backgroundColor: LOGO_ICE },
    postText: { color: LOGO_INK, fontSize: 15 },
    guest: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 28 },
    content: { width: '100%', maxWidth: 720, alignSelf: 'center', padding: 20, paddingBottom: 60, gap: 18 },
    author: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    input: { minHeight: 130, fontSize: 19, lineHeight: 27, textAlignVertical: 'top', padding: 0 },
    image: { width: '100%', maxWidth: 480, borderRadius: 16, overflow: 'hidden' },
    remove: { position: 'absolute', top: 10, right: 10, width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: LOGO_ICE },
    seed: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12 },
    tools: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    tool: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 15, borderRadius: 12 },
});
