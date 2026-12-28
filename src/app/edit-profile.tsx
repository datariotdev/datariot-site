import { LOGO_ICE, LOGO_INK, navigationColors } from '../components/Navigation/navigationColors';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Image,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
    useWindowDimensions,
} from 'react-native';
import { useRouter, useNavigation } from 'expo-router';
import { Ionicons, Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { decode } from 'base64-arraybuffer';
import { usePalette } from '@/design-system/palette';
import { useTheme } from '@/components/Theme/ThemeProvider';
import { useAuth } from '@/lib/supabase/hooks/useAuth';
import { supabase } from '@/lib/supabase/client';
import { validateUsernameFormat } from '@/lib/utils/authValidation';
import { backupStore } from '@/lib/auth/backupAccount';

type ImageKind = 'avatar';
type ProfileImage = { uri: string; asset?: ImagePicker.ImagePickerAsset };

interface InitialProfile {
    username: string;
    displayName: string;
    bio: string;
    avatarUri: string | null;
}

const PROFILE_FIELDS = 'username, display_name, bio, avatar_url';

const BIO_SUGGESTIONS = [
    'Tech & AI',
    'Builder',
    'Philosophy',
    'Markets & Macro',
    'Curious Mind',
];

function errorMessage(error: unknown, fallback: string): string {
    return error && typeof error === 'object' && 'message' in error && typeof error.message === 'string'
        ? error.message
        : fallback;
}

async function uploadImage(image: ProfileImage | null, kind: ImageKind, userId: string): Promise<string | null> {
    if (!image) return null;
    if (!image.asset) return image.uri ?? null;

    const { asset } = image;
    const mimeType = asset.mimeType?.startsWith('image/') ? asset.mimeType : undefined;
    const extension = mimeType?.split('/')[1] || asset.uri.match(/\.([a-z0-9]+)(?:\?|$)/i)?.[1] || 'jpeg';
    const contentType = mimeType || `image/${extension.toLowerCase() === 'jpg' ? 'jpeg' : extension.toLowerCase()}`;
    const path = `${userId}/${kind}_${Date.now()}.${extension}`;
    const bytes = Platform.OS === 'web'
        ? await (asset.file || await (await fetch(asset.uri)).blob()).arrayBuffer()
        : decode(await FileSystem.readAsStringAsync(asset.uri, { encoding: 'base64' }));

    const bucket = supabase.storage.from('avatars');
    const { error } = await bucket.upload(path, bytes, { contentType });
    if (error) throw error;
    return bucket.getPublicUrl(path).data.publicUrl as string;
}

const AVATAR_SIZE = 320;
/** A small square copy that fits in the browser's own storage, for accounts made while the photo storage is offline. */
async function pictureForDevice(asset: ImagePicker.ImagePickerAsset): Promise<string> {
    if (Platform.OS !== 'web') throw new Error('Photos can be added on datariot.xyz until early January.');
    const picture = await createImageBitmap(asset.file ?? await (await fetch(asset.uri)).blob())
        .catch(() => { throw new Error('Couldn’t read this picture. Try a JPG or PNG.'); });
    const side = Math.min(picture.width, picture.height);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = AVATAR_SIZE;
    const context = canvas.getContext('2d')!;
    context.fillStyle = '#FFFFFF';
    context.fillRect(0, 0, AVATAR_SIZE, AVATAR_SIZE);
    context.drawImage(picture, (picture.width - side) / 2, (picture.height - side) / 2, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE);
    picture.close();
    return canvas.toDataURL('image/jpeg', 0.85);
}

/** Google gives a name, not a username, so suggest one that can be saved. */
function usernameFor(current: string, email = ''): string {
    if (validateUsernameFormat(current).valid) return current;
    const suggestion = email.split('@')[0].replace(/[^a-zA-Z0-9]+/g, '_').slice(0, 20).replace(/^_+|_+$/g, '');
    return validateUsernameFormat(suggestion).valid ? suggestion : current;
}

function EditProfile() {
    const router = useRouter();
    const navigation = useNavigation();
    const p = usePalette();
    const { ink } = navigationColors(p.isDark);
    const { mode } = useTheme();
    const { user } = useAuth();
    const userId = user?.id;
    const standIn = user?.app_metadata?.provider === 'backup';
    const { width } = useWindowDimensions();
    const isDesktop = width >= 880;

    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [saveError, setSaveError] = useState('');
    const [saveSuccess, setSaveSuccess] = useState(false);
    const [saving, setSaving] = useState(false);
    const [picking, setPicking] = useState(false);
    const [retry, setRetry] = useState(0);

    const [username, setUsername] = useState('');
    const [displayName, setDisplayName] = useState('');
    const [bio, setBio] = useState('');
    const [avatar, setAvatar] = useState<ProfileImage | null>(null);

    const [initialState, setInitialState] = useState<InitialProfile | null>(null);
    const [focusedField, setFocusedField] = useState<'displayName' | 'username' | 'bio' | null>(null);

    const busy = useRef(false);

    // Load initial profile data
    useEffect(() => {
        let active = true;
        setLoading(true);
        setLoadError('');
        setSaveError('');
        setSaveSuccess(false);

        async function loadProfile() {
            try {
                if (!userId || !supabase) throw new Error('Sign in to edit your profile.');

                const own = backupStore.user();
                const profileRes = own?.id === userId
                    ? { data: { ...own.user_metadata, username: usernameFor(own.user_metadata.username, own.email) }, error: null }
                    : await supabase.from('profiles').select(PROFILE_FIELDS).eq('id', userId).maybeSingle();

                if (profileRes.error) throw profileRes.error;
                if (!active) return;

                const data = profileRes.data;
                const loadedInitial: InitialProfile = {
                    username: data?.username || '',
                    displayName: data?.display_name || '',
                    bio: data?.bio || '',
                    avatarUri: data?.avatar_url || null,
                };

                setInitialState(loadedInitial);
                setUsername(loadedInitial.username);
                setDisplayName(loadedInitial.displayName);
                setBio(loadedInitial.bio);
                setAvatar(loadedInitial.avatarUri ? { uri: loadedInitial.avatarUri } : null);
            } catch (error) {
                if (active) setLoadError(errorMessage(error, 'Couldn’t load your profile.'));
            } finally {
                if (active) setLoading(false);
            }
        }

        void loadProfile();
        return () => { active = false; };
    }, [userId, retry]);

    // Validation
    const usernameValidation = useMemo(() => {
        if (!username.trim()) {
            return { valid: false, error: 'Username is required' };
        }
        return validateUsernameFormat(username);
    }, [username]);

    const isDirty = useMemo(() => {
        if (!initialState) return false;
        const currentAvatarUri = avatar?.uri || null;
        return (
            username.trim() !== initialState.username.trim() ||
            displayName.trim() !== initialState.displayName.trim() ||
            bio.trim() !== initialState.bio.trim() ||
            currentAvatarUri !== initialState.avatarUri
        );
    }, [initialState, username, displayName, bio, avatar]);

    const canSave = !loading && !saving && isDirty && usernameValidation.valid && displayName.trim().length > 0;

    const pickAvatar = async () => {
        if (busy.current) return;
        busy.current = true;
        setPicking(true);
        setSaveSuccess(false);
        try {
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'],
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.85,
            });
            const asset = result.assets?.[0];
            if (asset) {
                setAvatar({ uri: asset.uri, asset });
                setSaveError('');
            }
        } catch (error) {
            setSaveError(errorMessage(error, 'Couldn’t open image picker.'));
        } finally {
            busy.current = false;
            setPicking(false);
        }
    };

    const removeAvatar = () => {
        setAvatar(null);
        setSaveError('');
        setSaveSuccess(false);
    };

    const handleReset = () => {
        if (!initialState) return;
        setUsername(initialState.username);
        setDisplayName(initialState.displayName);
        setBio(initialState.bio);
        setAvatar(initialState.avatarUri ? { uri: initialState.avatarUri } : null);
        setSaveError('');
        setSaveSuccess(false);
    };

    const goBack = useCallback(() => {
        if (!busy.current) {
            if (router.canGoBack()) router.back();
            else router.replace('/(tabs)/profile');
        }
    }, [router]);

    const saveProfile = useCallback(async () => {
        if (busy.current || loading || !userId || !supabase) return;

        const validation = validateUsernameFormat(username);
        if (!validation.valid) {
            setSaveError(validation.error || 'Please enter a valid username.');
            return;
        }

        busy.current = true;
        setSaving(true);
        setSaveError('');
        setSaveSuccess(false);
        let saved = false;

        try {
            let avatarUrl: string | null = null;
            if (avatar?.asset) {
                avatarUrl = standIn ? await pictureForDevice(avatar.asset) : await uploadImage(avatar, 'avatar', userId);
                if (avatarUrl) setAvatar({ uri: avatarUrl });
            } else if (avatar?.uri) {
                avatarUrl = avatar.uri;
            }

            const cleanUser = validation.cleanedUsername || username.trim();
            const cleanDisplay = displayName.trim();
            const cleanBio = bio.trim();

            if (standIn) await backupStore.saveProfile({ username: cleanUser, display_name: cleanDisplay, bio: cleanBio, avatar_url: avatarUrl });
            const { error } = standIn ? { error: null } : await supabase.from('profiles').upsert({
                id: userId,
                username: cleanUser,
                display_name: cleanDisplay,
                bio: cleanBio,
                avatar_url: avatarUrl,
                updated_at: new Date().toISOString(),
            }).select('id').single();

            if (error) throw error;

            saved = true;
            setInitialState({
                username: cleanUser,
                displayName: cleanDisplay,
                bio: cleanBio,
                avatarUri: avatarUrl,
            });
            setSaveSuccess(true);
        } catch (error) {
            setSaveError(errorMessage(error, 'Couldn’t save profile changes. Please try again.'));
        } finally {
            busy.current = false;
            setSaving(false);
        }

        if (saved) {
            setTimeout(() => {
                if (navigation.isFocused()) goBack();
            }, 600);
        }
    }, [loading, userId, standIn, username, displayName, bio, avatar, navigation, goBack]);

    // Keyboard shortcut on web: Cmd+S / Ctrl+S to save
    useEffect(() => {
        if (Platform.OS !== 'web' || typeof window === 'undefined') return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
                e.preventDefault();
                if (canSave) void saveProfile();
            } else if (e.key === 'Escape') {
                goBack();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [canSave, saveProfile, goBack]);

    const addSuggestionToBio = (tag: string) => {
        setBio(prev => {
            const trimmed = prev.trim();
            if (!trimmed) return tag;
            if (trimmed.includes(tag)) return prev;
            if (trimmed.length + tag.length + 3 > 160) return prev;
            return `${trimmed} · ${tag}`;
        });
        setSaveSuccess(false);
    };

    const initialLetter = (displayName.trim()[0] || username.trim()[0] || user?.email?.[0] || 'U').toUpperCase();

    return (
        <View style={[styles.root, { backgroundColor: p.bg }]}>
            <StatusBar style={p.isDark ? 'light' : 'dark'} />
            <SafeAreaView style={styles.safeArea}>
                <View style={styles.shell}>
                    {/* Top Navigation Bar */}
                    <View style={[styles.toolbar, { borderBottomColor: p.border }]}>
                        <View style={styles.toolbarLeft}>
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel="Go back"
                                onPress={goBack}
                                disabled={saving || picking}
                                style={({ pressed }) => [
                                    styles.backButton,
                                    { borderColor: p.border, backgroundColor: p.card },
                                    pressed && { opacity: 0.7 },
                                ]}
                            >
                                <Ionicons name="arrow-back" size={18} color={p.text} />
                            </Pressable>
                            <View style={styles.breadcrumbContainer}>
                                <Text style={[styles.breadcrumb, { color: p.text, fontFamily: p.fonts.medium }]}>
                                    datariot
                                    <Text style={{ color: p.faint, fontFamily: p.fonts.regular }}> / profile / </Text>
                                    <Text style={{ color: p.sub, fontFamily: p.fonts.medium }}>edit</Text>
                                </Text>
                            </View>
                        </View>

                        <View style={styles.toolbarRight}>
                            {/* Unsaved / Saved status indicator */}
                            <View style={[styles.statusBadge, { backgroundColor: p.soft }]}>
                                {saving ? (
                                    <View style={styles.statusRow}>
                                        <ActivityIndicator size="small" color={p.accent} />
                                        <Text style={[styles.statusText, { color: p.sub, fontFamily: p.fonts.medium }]}>Saving...</Text>
                                    </View>
                                ) : saveSuccess ? (
                                    <View style={styles.statusRow}>
                                        <Ionicons name="checkmark-circle" size={14} color="#10B981" />
                                        <Text style={[styles.statusText, { color: '#10B981', fontFamily: p.fonts.medium }]}>Saved</Text>
                                    </View>
                                ) : isDirty ? (
                                    <View style={styles.statusRow}>
                                        <View style={[styles.statusDot, { backgroundColor: '#F59E0B' }]} />
                                        <Text style={[styles.statusText, { color: p.sub, fontFamily: p.fonts.medium }]}>Unsaved changes</Text>
                                    </View>
                                ) : (
                                    <View style={styles.statusRow}>
                                        <Ionicons name="checkmark" size={13} color={p.faint} />
                                        <Text style={[styles.statusText, { color: p.faint, fontFamily: p.fonts.regular }]}>Up to date</Text>
                                    </View>
                                )}
                            </View>

                            {/* Discard button */}
                            {isDirty && (
                                <Pressable
                                    accessibilityRole="button"
                                    accessibilityLabel="Discard changes"
                                    onPress={handleReset}
                                    disabled={saving}
                                    style={({ pressed }) => [
                                        styles.discardButton,
                                        { borderColor: p.border },
                                        pressed && { opacity: 0.6 },
                                    ]}
                                >
                                    <Text style={[styles.discardText, { color: p.sub, fontFamily: p.fonts.medium }]}>Reset</Text>
                                </Pressable>
                            )}

                            {/* Save button */}
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel="Save profile"
                                disabled={!canSave}
                                onPress={() => { void saveProfile(); }}
                                style={({ pressed }) => [
                                    styles.saveButton,
                                    {
                                        backgroundColor: canSave
                                            ? LOGO_ICE
                                            : p.soft,
                                    },
                                    !canSave && styles.saveButtonDisabled,
                                    pressed && canSave && { opacity: 0.85 },
                                ]}
                            >
                                {saving ? (
                                    <ActivityIndicator size="small" color={ink} />
                                ) : (
                                    <View style={styles.saveContent}>
                                        <Ionicons
                                            name="cloud-upload-outline"
                                            size={15}
                                            color={canSave ? LOGO_INK : p.faint}
                                        />
                                        <Text
                                            style={[
                                                styles.saveText,
                                                {
                                                    color: canSave ? LOGO_INK : p.faint,
                                                    fontFamily: p.fonts.semibold,
                                                },
                                            ]}
                                        >
                                            Save changes
                                        </Text>
                                        {Platform.OS === 'web' && isDesktop && canSave && (
                                            <View style={[styles.shortcutTag, { backgroundColor: p.isDark ? 'rgba(7,8,12,0.15)' : 'rgba(255,255,255,0.25)' }]}>
                                                <Text style={[styles.shortcutText, { color: LOGO_INK, fontFamily: p.fonts.tech }]}>⌘S</Text>
                                            </View>
                                        )}
                                    </View>
                                )}
                            </Pressable>
                        </View>
                    </View>

                    {/* Main Content Area */}
                    {loading ? (
                        <View style={styles.centerContainer}>
                            <ActivityIndicator size="large" color={p.accent} />
                            <Text style={[styles.loadingText, { color: p.sub, fontFamily: p.fonts.medium }]}>Loading profile studio...</Text>
                        </View>
                    ) : loadError ? (
                        <View style={styles.centerContainer}>
                            <View style={[styles.errorCard, { borderColor: p.danger, backgroundColor: p.card }]}>
                                <Ionicons name="alert-circle-outline" size={32} color={p.danger} />
                                <Text style={[styles.errorTitle, { color: p.text, fontFamily: p.fonts.semibold }]}>Couldn’t load profile</Text>
                                <Text style={[styles.errorSubtitle, { color: p.sub, fontFamily: p.fonts.regular }]}>{loadError}</Text>
                                <Pressable
                                    accessibilityRole="button"
                                    onPress={() => setRetry(val => val + 1)}
                                    style={[styles.retryButton, { backgroundColor: p.accent }]}
                                >
                                    <Text style={[styles.retryText, { color: p.onAccent, fontFamily: p.fonts.semibold }]}>Try again</Text>
                                </Pressable>
                            </View>
                        </View>
                    ) : (
                        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                            <ScrollView
                                keyboardShouldPersistTaps="handled"
                                contentContainerStyle={[styles.scrollContent, isDesktop && styles.desktopScrollContent]}
                                showsVerticalScrollIndicator={false}
                            >
                                {/* Header Intro */}
                                <View style={styles.introHeader}>
                                    <Text style={[styles.introEyebrow, { color: p.faint, fontFamily: p.fonts.tech }]}>CUSTOMIZE IDENTITY</Text>
                                    <Text style={[styles.introHeadline, { color: p.text, fontFamily: p.fonts.bold }]}>Profile Studio</Text>
                                    <Text style={[styles.introSubtitle, { color: p.sub, fontFamily: p.fonts.regular }]}>
                                        Shape how thinkers, debaters, and creators experience your profile on Datariot.
                                    </Text>
                                </View>

                                {/* Inline Save Error Alert */}
                                {!!saveError && (
                                    <View style={[styles.alertBanner, { borderColor: p.danger, backgroundColor: p.card }]}>
                                        <Ionicons name="warning-outline" size={18} color={p.danger} />
                                        <Text style={[styles.alertText, { color: p.text, fontFamily: p.fonts.regular }]}>{saveError}</Text>
                                        <Pressable onPress={() => setSaveError('')}>
                                            <Ionicons name="close" size={16} color={p.sub} />
                                        </Pressable>
                                    </View>
                                )}

                                {/* Centered Edit Form */}
                                <View style={[styles.formContainer, isDesktop && styles.desktopFormContainer]}>
                                    <View style={styles.formColumn}>
                                        {/* Section 1: Details */}
                                        <View style={[styles.formCard, { borderColor: p.border, backgroundColor: p.card }]}>
                                            <View style={styles.formCardHeader}>
                                                <View style={[styles.cardHeaderIcon, { backgroundColor: p.soft }]}>
                                                    <Ionicons name="person-outline" size={17} color={p.text} />
                                                </View>
                                                <View>
                                                    <Text style={[styles.cardTitle, { color: p.text, fontFamily: p.fonts.semibold }]}>Identity Details</Text>
                                                    <Text style={[styles.cardSubtitle, { color: p.sub, fontFamily: p.fonts.regular }]}>How you appear in debates and feeds</Text>
                                                </View>
                                            </View>

                                            {/* Display Name Input */}
                                            <View style={styles.fieldGroup}>
                                                <View style={styles.fieldHeader}>
                                                    <Text style={[styles.fieldLabel, { color: p.text, fontFamily: p.fonts.medium }]}>Display Name</Text>
                                                    <Text style={[styles.charCount, { color: displayName.length > 45 ? p.danger : p.faint, fontFamily: p.fonts.tech }]}>
                                                        {displayName.length} / 50
                                                    </Text>
                                                </View>
                                                <View
                                                    style={[
                                                        styles.inputWrapper,
                                                        {
                                                            backgroundColor: p.cardHigh,
                                                            borderColor: focusedField === 'displayName'
                                                                ? ink
                                                                : p.border,
                                                        },
                                                    ]}
                                                >
                                                    <TextInput
                                                        accessibilityLabel="Display Name"
                                                        value={displayName}
                                                        onChangeText={text => {
                                                            if (text.length <= 50) {
                                                                setDisplayName(text);
                                                                setSaveSuccess(false);
                                                            }
                                                        }}
                                                        onFocus={() => setFocusedField('displayName')}
                                                        onBlur={() => setFocusedField(null)}
                                                        placeholder="Your public name or alias"
                                                        placeholderTextColor={p.faint}
                                                        editable={!saving}
                                                        style={[styles.textInput, { color: p.text, fontFamily: p.fonts.regular }]}
                                                    />
                                                    {!!displayName && (
                                                        <Pressable
                                                            onPress={() => { setDisplayName(''); setSaveSuccess(false); }}
                                                            hitSlop={8}
                                                            style={styles.clearIcon}
                                                        >
                                                            <Ionicons name="close-circle" size={17} color={p.faint} />
                                                        </Pressable>
                                                    )}
                                                </View>
                                                <Text style={[styles.fieldHint, { color: p.faint, fontFamily: p.fonts.regular }]}>
                                                    Your name displayed on thesis publications and comments.
                                                </Text>
                                            </View>

                                            {/* Username Input */}
                                            <View style={styles.fieldGroup}>
                                                <View style={styles.fieldHeader}>
                                                    <Text style={[styles.fieldLabel, { color: p.text, fontFamily: p.fonts.medium }]}>Username</Text>
                                                    <Text style={[styles.charCount, { color: username.length > 18 ? p.danger : p.faint, fontFamily: p.fonts.tech }]}>
                                                        {username.length} / 20
                                                    </Text>
                                                </View>
                                                <View
                                                    style={[
                                                        styles.inputWrapper,
                                                        {
                                                            backgroundColor: p.cardHigh,
                                                            borderColor: !usernameValidation.valid && username.length > 0
                                                                ? p.danger
                                                                : focusedField === 'username'
                                                                    ? ink
                                                                    : p.border,
                                                        },
                                                    ]}
                                                >
                                                    <View style={[styles.prefixBadge, { backgroundColor: p.soft }]}>
                                                        <Text style={[styles.prefixText, { color: p.sub, fontFamily: p.fonts.tech }]}>@</Text>
                                                    </View>
                                                    <TextInput
                                                        accessibilityLabel="Username"
                                                        value={username}
                                                        onChangeText={text => {
                                                            const sanitized = text.toLowerCase().replace(/[^a-z0-9_]/g, '');
                                                            if (sanitized.length <= 20) {
                                                                setUsername(sanitized);
                                                                setSaveSuccess(false);
                                                            }
                                                        }}
                                                        onFocus={() => setFocusedField('username')}
                                                        onBlur={() => setFocusedField(null)}
                                                        placeholder="username"
                                                        placeholderTextColor={p.faint}
                                                        autoCapitalize="none"
                                                        autoCorrect={false}
                                                        editable={!saving}
                                                        style={[styles.textInput, { color: p.text, fontFamily: p.fonts.regular }]}
                                                    />
                                                    {usernameValidation.valid && (
                                                        <Ionicons name="checkmark-circle" size={18} color="#10B981" style={{ marginRight: 10 }} />
                                                    )}
                                                </View>
                                                {!usernameValidation.valid && username.length > 0 ? (
                                                    <Text style={[styles.fieldError, { color: p.danger, fontFamily: p.fonts.regular }]}>
                                                        {usernameValidation.error}
                                                    </Text>
                                                ) : (
                                                    <Text style={[styles.fieldHint, { color: p.faint, fontFamily: p.fonts.regular }]}>
                                                        Unique handle. Only lowercase letters, digits, and underscores (3–20 characters).
                                                    </Text>
                                                )}
                                            </View>

                                            {/* Bio Input */}
                                            <View style={styles.fieldGroup}>
                                                <View style={styles.fieldHeader}>
                                                    <Text style={[styles.fieldLabel, { color: p.text, fontFamily: p.fonts.medium }]}>Bio & Thesis</Text>
                                                    <Text style={[styles.charCount, { color: bio.length > 150 ? p.danger : p.faint, fontFamily: p.fonts.tech }]}>
                                                        {bio.length} / 160
                                                    </Text>
                                                </View>
                                                <View
                                                    style={[
                                                        styles.inputWrapper,
                                                        styles.bioWrapper,
                                                        {
                                                            backgroundColor: p.cardHigh,
                                                            borderColor: focusedField === 'bio'
                                                                ? ink
                                                                : p.border,
                                                        },
                                                    ]}
                                                >
                                                    <TextInput
                                                        accessibilityLabel="Bio"
                                                        value={bio}
                                                        onChangeText={text => {
                                                            if (text.length <= 160) {
                                                                setBio(text);
                                                                setSaveSuccess(false);
                                                            }
                                                        }}
                                                        onFocus={() => setFocusedField('bio')}
                                                        onBlur={() => setFocusedField(null)}
                                                        placeholder="What questions drive your thinking? Share your thesis, current focus, or perspective..."
                                                        placeholderTextColor={p.faint}
                                                        multiline
                                                        textAlignVertical="top"
                                                        editable={!saving}
                                                        style={[styles.bioInput, { color: p.text, fontFamily: p.fonts.regular }]}
                                                    />
                                                </View>
                                                <Text style={[styles.fieldHint, { color: p.faint, fontFamily: p.fonts.regular }]}>
                                                    Brief introduction shown on your profile card and debate headers.
                                                </Text>

                                                {/* Bio Suggestion Chips */}
                                                <View style={styles.chipsContainer}>
                                                    <Text style={[styles.chipsTitle, { color: p.faint, fontFamily: p.fonts.tech }]}>QUICK ADD:</Text>
                                                    <View style={styles.chipsRow}>
                                                        {BIO_SUGGESTIONS.map(tag => (
                                                            <Pressable
                                                                key={tag}
                                                                onPress={() => addSuggestionToBio(tag)}
                                                                style={({ pressed }) => [
                                                                    styles.chipPill,
                                                                    { backgroundColor: p.soft, borderColor: p.border },
                                                                    pressed && { opacity: 0.6 },
                                                                ]}
                                                            >
                                                                <Text style={[styles.chipText, { color: p.sub, fontFamily: p.fonts.medium }]}>+ {tag}</Text>
                                                            </Pressable>
                                                        ))}
                                                    </View>
                                                </View>
                                            </View>
                                        </View>

                                        {/* Section 2: Media Management */}
                                        <View style={[styles.formCard, { borderColor: p.border, backgroundColor: p.card }]}>
                                            <View style={styles.formCardHeader}>
                                                <View style={[styles.cardHeaderIcon, { backgroundColor: p.soft }]}>
                                                    <Ionicons name="image-outline" size={17} color={p.text} />
                                                </View>
                                                <View>
                                                    <Text style={[styles.cardTitle, { color: p.text, fontFamily: p.fonts.semibold }]}>Profile Photo</Text>
                                                    <Text style={[styles.cardSubtitle, { color: p.sub, fontFamily: p.fonts.regular }]}>Your public profile avatar</Text>
                                                </View>
                                            </View>

                                            {/* Avatar Controls Row */}
                                            <View style={[styles.mediaRow, { borderBottomWidth: 0 }]}>
                                                <View style={[styles.mediaThumb, { backgroundColor: p.cardHigh, borderColor: p.border }]}>
                                                    {avatar ? (
                                                        <Image source={{ uri: avatar.uri }} style={StyleSheet.absoluteFill} />
                                                    ) : (
                                                        <Text style={[styles.mediaThumbLetter, { color: p.accent, fontFamily: p.fonts.semibold }]}>{initialLetter}</Text>
                                                    )}
                                                </View>
                                                <View style={styles.mediaDetails}>
                                                    <Text style={[styles.mediaTitle, { color: p.text, fontFamily: p.fonts.medium }]}>Avatar</Text>
                                                    <Text style={[styles.mediaSub, { color: p.faint, fontFamily: p.fonts.regular }]}>Square photo, 400×400px recommended</Text>
                                                </View>
                                                <View style={styles.mediaActions}>
                                                    <Pressable
                                                        onPress={pickAvatar}
                                                        disabled={picking || saving}
                                                        style={({ pressed }) => [styles.actionButtonOutline, { borderColor: p.border, backgroundColor: p.soft }, pressed && { opacity: 0.7 }]}
                                                    >
                                                        <Ionicons name="cloud-upload-outline" size={14} color={p.text} />
                                                        <Text style={[styles.actionButtonText, { color: p.text, fontFamily: p.fonts.medium }]}>
                                                            {avatar ? 'Change' : 'Upload'}
                                                        </Text>
                                                    </Pressable>
                                                    {avatar && (
                                                        <Pressable
                                                            onPress={removeAvatar}
                                                            style={({ pressed }) => [styles.actionIconButton, pressed && { opacity: 0.7 }]}
                                                        >
                                                            <Ionicons name="trash-outline" size={15} color={p.danger} />
                                                        </Pressable>
                                                    )}
                                                </View>
                                            </View>
                                        </View>
                                    </View>
                                </View>
                            </ScrollView>
                        </KeyboardAvoidingView>
                    )}
                </View>
            </SafeAreaView>
        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
    },
    safeArea: {
        flex: 1,
    },
    shell: {
        flex: 1,
        width: '100%',
    },
    toolbar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderBottomWidth: 1,
        zIndex: 10,
    },
    toolbarLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        flexShrink: 1,
    },
    backButton: {
        width: 38,
        height: 38,
        borderRadius: 12,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    breadcrumbContainer: {
        flexShrink: 1,
    },
    breadcrumb: {
        fontSize: 14,
        letterSpacing: -0.2,
    },
    toolbarRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    statusBadge: {
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 10,
    },
    statusRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    statusDot: {
        width: 7,
        height: 7,
        borderRadius: 4,
    },
    statusText: {
        fontSize: 12,
    },
    discardButton: {
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 10,
        borderWidth: 1,
    },
    discardText: {
        fontSize: 13,
    },
    saveButton: {
        minHeight: 38,
        paddingHorizontal: 16,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    saveButtonDisabled: {
        opacity: 0.55,
    },
    saveContent: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 7,
    },
    saveText: {
        fontSize: 13,
    },
    shortcutTag: {
        paddingHorizontal: 5,
        paddingVertical: 2,
        borderRadius: 4,
        marginLeft: 2,
    },
    shortcutText: {
        fontSize: 10,
    },
    centerContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
    },
    loadingText: {
        fontSize: 14,
        marginTop: 14,
    },
    errorCard: {
        maxWidth: 400,
        width: '100%',
        padding: 24,
        borderRadius: 20,
        borderWidth: 1,
        alignItems: 'center',
        gap: 10,
    },
    errorTitle: {
        fontSize: 17,
        textAlign: 'center',
    },
    errorSubtitle: {
        fontSize: 13,
        textAlign: 'center',
        lineHeight: 18,
    },
    retryButton: {
        marginTop: 8,
        paddingHorizontal: 18,
        paddingVertical: 10,
        borderRadius: 12,
    },
    retryText: {
        fontSize: 14,
    },
    scrollContent: {
        paddingHorizontal: 16,
        paddingTop: 20,
        paddingBottom: 48,
        maxWidth: 760,
        width: '100%',
        alignSelf: 'center',
    },
    desktopScrollContent: {
        paddingHorizontal: 28,
        paddingTop: 28,
    },
    introHeader: {
        marginBottom: 24,
        maxWidth: 720,
        width: '100%',
        alignSelf: 'center',
    },
    introEyebrow: {
        fontSize: 10,
        letterSpacing: 1.5,
        marginBottom: 6,
    },
    introHeadline: {
        fontSize: 28,
        letterSpacing: -0.6,
        lineHeight: 34,
    },
    introSubtitle: {
        fontSize: 14,
        lineHeight: 20,
        marginTop: 6,
        maxWidth: 620,
    },
    alertBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        padding: 12,
        borderRadius: 14,
        borderWidth: 1,
        marginBottom: 20,
        maxWidth: 720,
        width: '100%',
        alignSelf: 'center',
    },
    alertText: {
        flex: 1,
        fontSize: 13,
    },
    formContainer: {
        width: '100%',
    },
    desktopFormContainer: {
        maxWidth: 720,
        width: '100%',
        alignSelf: 'center',
    },
    formColumn: {
        flex: 1,
        gap: 20,
    },
    desktopFormColumn: {
        minWidth: 0,
    },
    formCard: {
        borderRadius: 22,
        borderWidth: 1,
        padding: 20,
        gap: 20,
    },
    formCardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingBottom: 4,
    },
    cardHeaderIcon: {
        width: 34,
        height: 34,
        borderRadius: 11,
        alignItems: 'center',
        justifyContent: 'center',
    },
    cardTitle: {
        fontSize: 16,
        letterSpacing: -0.3,
    },
    cardSubtitle: {
        fontSize: 12,
        marginTop: 2,
    },
    fieldGroup: {
        gap: 7,
    },
    fieldHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    fieldLabel: {
        fontSize: 13,
        letterSpacing: -0.1,
    },
    charCount: {
        fontSize: 11,
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1.5,
        borderRadius: 14,
        paddingHorizontal: 14,
        minHeight: 46,
        overflow: 'hidden',
    },
    textInput: {
        flex: 1,
        fontSize: 14,
        minHeight: 44,
        paddingVertical: 10,
    },
    clearIcon: {
        padding: 4,
    },
    prefixBadge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
        marginRight: 8,
    },
    prefixText: {
        fontSize: 13,
    },
    fieldHint: {
        fontSize: 11,
        lineHeight: 16,
        marginTop: 2,
    },
    fieldError: {
        fontSize: 12,
        marginTop: 2,
    },
    bioWrapper: {
        minHeight: 96,
        alignItems: 'flex-start',
        paddingVertical: 8,
    },
    bioInput: {
        flex: 1,
        width: '100%',
        minHeight: 80,
        fontSize: 14,
        lineHeight: 20,
    },
    chipsContainer: {
        marginTop: 10,
        gap: 6,
    },
    chipsTitle: {
        fontSize: 10,
        letterSpacing: 1,
    },
    chipsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 7,
    },
    chipPill: {
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 8,
        borderWidth: 1,
    },
    chipText: {
        fontSize: 12,
    },
    mediaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        paddingVertical: 10,
        borderBottomWidth: 1,
    },
    mediaThumb: {
        width: 48,
        height: 48,
        borderRadius: 24,
        borderWidth: 1,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
    },
    mediaThumbLetter: {
        fontSize: 20,
    },
    mediaDetails: {
        flex: 1,
        minWidth: 0,
    },
    mediaTitle: {
        fontSize: 14,
    },
    mediaSub: {
        fontSize: 11,
        marginTop: 2,
    },
    mediaActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    actionButtonOutline: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 10,
        borderWidth: 1,
    },
    actionButtonText: {
        fontSize: 12,
    },
    actionIconButton: {
        width: 32,
        height: 32,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
});

export default EditProfile;
