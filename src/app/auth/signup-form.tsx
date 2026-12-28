import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, StyleSheet, KeyboardAvoidingView, ScrollView, Platform, Pressable, ActivityIndicator } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { SafeAreaView } from '@components/UI/SafeAreaView';
import { prepareGoogle, useAuth } from '@lib/supabase/hooks/useAuth';
import { theme } from '@design-system/theme';
import { LinearGradient } from 'expo-linear-gradient';
import { AntDesign, Feather } from '@expo/vector-icons';
import { useTheme } from '../../components/Theme/ThemeProvider';
import type { BackupAccount } from '../../lib/auth/backupAccount';
import {
    validateEmail,
    validateUsernameFormat,
    isUsernameAvailable,
    validatePassword,
} from '../../lib/utils/authValidation';

export default function SignupFormScreen() {
    const { signUp, enterBackup, signInWithGoogle, user } = useAuth();
    const router = useRouter();
    const { theme: currentTheme, mode } = useTheme();
    const isDark = mode === 'dark';

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [username, setUsername] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [loading, setLoading] = useState(false);
    const [googleLoading, setGoogleLoading] = useState(false);
    const busy = loading || googleLoading;
    const [error, setError] = useState('');
    const [emailTypoSuggestion, setEmailTypoSuggestion] = useState<string | null>(null);
    const [usernameChecking, setUsernameChecking] = useState(false);
    const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(null);
    const [needsVerification, setNeedsVerification] = useState(false);
    const [registeredEmail, setRegisteredEmail] = useState('');
    const [backup, setBackup] = useState<BackupAccount | null>(null);

    useEffect(prepareGoogle, []);

    const handleEmailChange = (text: string) => {
        setEmail(text);
        setError('');
        if (text.includes('@')) {
            const check = validateEmail(text);
            setEmailTypoSuggestion(check.suggestion || null);
        } else {
            setEmailTypoSuggestion(null);
        }
    };

    const handleUsernameChange = (text: string) => {
        setUsername(text);
        setError('');
        setUsernameAvailable(null);
    };

    const handleUsernameBlur = async () => {
        const trimmed = username.trim();
        if (!trimmed) return;

        const format = validateUsernameFormat(trimmed);
        if (!format.valid) {
            setError(format.error || 'That username isn\'t valid');
            setUsernameAvailable(false);
            return;
        }

        setUsernameChecking(true);
        const avail = await isUsernameAvailable(trimmed);
        setUsernameChecking(false);

        if (!avail.available) {
            setError(avail.error || 'That username is taken');
            setUsernameAvailable(false);
        } else {
            setUsernameAvailable(true);
        }
    };

    const handleGoogleSignUp = async () => {
        if (busy) return;
        setGoogleLoading(true);
        setError('');
        try {
            const result = await signInWithGoogle();
            if (result.error) setError(result.error.message);
        } catch {
            setError('Could not sign in with Google. Please try again.');
        } finally {
            setGoogleLoading(false);
        }
    };

    const handleSignUp = async () => {
        if (busy) return;
        setError('');

        // 1. Username validation
        const usernameCheck = validateUsernameFormat(username);
        if (!usernameCheck.valid) {
            setError(usernameCheck.error!);
            return;
        }

        // 2. Email validation (syntax, typos, disposable domains)
        const emailCheck = validateEmail(email);
        if (!emailCheck.valid) {
            setError(emailCheck.error!);
            return;
        }

        // 3. Password validation
        const passwordCheck = validatePassword(password);
        if (!passwordCheck.valid) {
            setError(passwordCheck.error!);
            return;
        }

        // 4. Confirm password check
        if (password !== confirmPassword) {
            setError('The passwords don\'t match.');
            return;
        }

        setLoading(true);

        try {
            // 5. Uniqueness check in Supabase profiles
            const avail = await isUsernameAvailable(username);
            if (!avail.available) {
                setError(avail.error || 'That username is taken. Try another one.');
                setLoading(false);
                return;
            }

            const cleanEmail = emailCheck.cleanedEmail!;
            const cleanUsername = usernameCheck.cleanedUsername!;

            const result = await signUp(cleanEmail, password, cleanUsername);

            if (result.error) {
                if (result.error.message.includes('User already registered') || (result.error as any).status === 422) {
                    setError('An account with this email already exists. Sign in instead.');
                } else if (result.error.message.includes('Database error')) {
                    setError('We couldn\'t finish creating your account. Try again.');
                } else {
                    setError(result.error.message);
                }
                return;
            }

            if (result.backup) {
                setBackup(result.backup);
                return;
            }

            // 6. Check if email verification is required (no session returned)
            if (!result.data?.session) {
                setRegisteredEmail(cleanEmail);
                setNeedsVerification(true);
            }
        } catch {
            setError('Something went wrong while creating your account. Try again.');
        } finally {
            setLoading(false);
        }
    };

    // Also covers returning members following a link from the private beta.
    if (user) return <Redirect href="/(tabs)" />;

    // Joined while the main service is offline: say plainly what works today and what doesn't.
    if (backup) {
        return (
            <SafeAreaView style={[styles.safeArea, { backgroundColor: currentTheme.colors.background.primary }]}>
                <View style={styles.verificationContainer}>
                    <View style={styles.verificationCard}>
                        <View style={styles.verificationIconBadge}>
                            <Feather name="check" size={40} color="#4C6EF5" />
                        </View>
                        <Text style={[styles.verificationTitle, { color: currentTheme.colors.text.primary }]}>
                            Welcome, {backup.username}
                        </Text>
                        <Text style={[styles.verificationSubtitle, { color: currentTheme.colors.text.secondary }]}>
                            Your account is ready. You can watch{backup.social ? ', like and comment on' : ''} clips now.
                        </Text>
                        <Text style={[styles.verificationDescription, { color: currentTheme.colors.text.muted }]}>
                            {backup.social ? 'Chats' : 'Likes, comments, chats'}, Orvelis and uploads are offline until early January. When they are back, sign in again with the same email and password.
                        </Text>
                        <Pressable
                            accessibilityRole="button"
                            style={styles.primaryActionBtn}
                            onPress={() => { void enterBackup(backup); }}
                        >
                            <LinearGradient
                                colors={['#D9E4FF', '#D9E4FF']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.signupButtonGradient}
                            >
                                <Text style={styles.signupButtonText}>Start watching</Text>
                            </LinearGradient>
                        </Pressable>
                    </View>
                </View>
            </SafeAreaView>
        );
    }

    // If confirmation is required, show verification instruction view
    if (needsVerification) {
        return (
            <SafeAreaView style={[styles.safeArea, { backgroundColor: currentTheme.colors.background.primary }]}>
                <View style={styles.verificationContainer}>
                    <View style={styles.verificationCard}>
                        <View style={styles.verificationIconBadge}>
                            <Feather name="mail" size={40} color="#4C6EF5" />
                        </View>
                        <Text style={[styles.verificationTitle, { color: currentTheme.colors.text.primary }]}>
                            Confirm your email
                        </Text>
                        <Text style={[styles.verificationSubtitle, { color: currentTheme.colors.text.secondary }]}>
                            We sent a confirmation link to:
                        </Text>
                        <View style={styles.emailBadge}>
                            <Text style={styles.emailBadgeText}>{registeredEmail}</Text>
                        </View>
                        <Text style={[styles.verificationDescription, { color: currentTheme.colors.text.muted }]}>
                            Open the link in that email to confirm the address is yours.
                        </Text>

                        <View style={styles.verificationTip}>
                            <Feather name="info" size={16} color="#4C6EF5" style={{ marginTop: 2 }} />
                            <Text style={styles.verificationTipText}>
                                Can&apos;t find it? Check your spam or promotions folder.
                            </Text>
                        </View>

                        <Pressable
                            style={styles.primaryActionBtn}
                            onPress={() => router.replace('/auth/login-form')}
                        >
                            <LinearGradient
                                colors={['#D9E4FF', '#D9E4FF']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.signupButtonGradient}
                            >
                                <Text style={styles.signupButtonText}>Go to sign in</Text>
                            </LinearGradient>
                        </Pressable>

                        <Pressable
                            style={styles.secondaryActionBtn}
                            onPress={() => setNeedsVerification(false)}
                        >
                            <Text style={[styles.secondaryActionText, { color: currentTheme.colors.text.secondary }]}>
                                Change email or details
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={[styles.safeArea, { backgroundColor: currentTheme.colors.background.primary }]}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.container}
            >
                {/* Back Button */}
                <Pressable onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)')} style={styles.backButton}>
                    <Text style={[styles.backButtonText, { color: isDark ? '#D9E4FF' : '#182131' }]}>← Back</Text>
                </Pressable>

                <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                    <View style={styles.header}>
                        <Text style={[styles.title, { color: currentTheme.colors.text.primary }]}>Sign Up</Text>
                        <Pressable accessibilityRole="link" disabled={busy} onPress={() => router.replace('/auth/login-form')}>
                            <Text style={[styles.subtitle, { color: currentTheme.colors.text.secondary }]}>
                                Already have an account? <Text style={{ color: currentTheme.colors.text.primary, fontWeight: '600' }}>Sign in</Text>
                            </Text>
                        </Pressable>
                    </View>

                    <View style={styles.form}>
                        {/* Username Field */}
                        <View style={styles.inputWrapper}>
                            <TextInput
                                style={[
                                    styles.input,
                                    {
                                        backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF',
                                        color: currentTheme.colors.text.primary,
                                        borderColor: usernameAvailable === false
                                            ? '#EF4444'
                                            : usernameAvailable === true
                                                ? '#10B981'
                                                : isDark ? 'rgba(217, 228, 255, 0.2)' : '#DCE3F0',
                                    }
                                ]}
                                placeholder="Username"
                                placeholderTextColor={isDark ? currentTheme.colors.text.muted : '#8A95A5'}
                                value={username}
                                onChangeText={handleUsernameChange}
                                onBlur={handleUsernameBlur}
                                autoCapitalize="none"
                            />
                            <View style={styles.inputTrailingIcon}>
                                {usernameChecking ? (
                                    <ActivityIndicator size="small" color="#4C6EF5" />
                                ) : usernameAvailable === true ? (
                                    <Feather name="check" size={18} color="#10B981" />
                                ) : null}
                            </View>
                        </View>

                        {/* Email Field with Typo Protection */}
                        <View>
                            <TextInput
                                style={[
                                    styles.input,
                                    {
                                        backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF',
                                        color: currentTheme.colors.text.primary,
                                        borderColor: emailTypoSuggestion
                                            ? '#F59E0B'
                                            : isDark ? 'rgba(217, 228, 255, 0.2)' : '#DCE3F0',
                                    }
                                ]}
                                placeholder="Email"
                                placeholderTextColor={isDark ? currentTheme.colors.text.muted : '#8A95A5'}
                                value={email}
                                onChangeText={handleEmailChange}
                                autoCapitalize="none"
                                keyboardType="email-address"
                            />
                            {emailTypoSuggestion && (
                                <Pressable
                                    onPress={() => {
                                        setEmail(emailTypoSuggestion);
                                        setEmailTypoSuggestion(null);
                                        setError('');
                                    }}
                                    style={styles.suggestionPill}
                                >
                                    <Feather name="alert-triangle" size={14} color="#D97706" />
                                    <Text style={styles.suggestionText}>
                                        Typo? Tap to change it to{' '}
                                        <Text style={styles.suggestionHighlight}>{emailTypoSuggestion}</Text>
                                    </Text>
                                </Pressable>
                            )}
                        </View>

                        {/* Password Field */}
                        <View style={styles.inputWrapper}>
                            <TextInput
                                style={[
                                    styles.input,
                                    {
                                        backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF',
                                        color: currentTheme.colors.text.primary,
                                        borderColor: isDark ? 'rgba(217, 228, 255, 0.2)' : '#DCE3F0',
                                        paddingRight: 45,
                                    }
                                ]}
                                placeholder="Password (8+ characters, letters and numbers)"
                                placeholderTextColor={isDark ? currentTheme.colors.text.muted : '#8A95A5'}
                                value={password}
                                onChangeText={(t) => { setPassword(t); setError(''); }}
                                secureTextEntry={!showPassword}
                            />
                            <Pressable
                                onPress={() => setShowPassword(!showPassword)}
                                style={styles.passwordToggle}
                            >
                                <Feather name={showPassword ? 'eye-off' : 'eye'} size={18} color="#8A95A5" />
                            </Pressable>
                        </View>

                        {/* Confirm Password Field */}
                        <View style={styles.inputWrapper}>
                            <TextInput
                                style={[
                                    styles.input,
                                    {
                                        backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF',
                                        color: currentTheme.colors.text.primary,
                                        borderColor: confirmPassword && confirmPassword !== password
                                            ? '#EF4444'
                                            : isDark ? 'rgba(217, 228, 255, 0.2)' : '#DCE3F0',
                                        paddingRight: 45,
                                    }
                                ]}
                                placeholder="Repeat password"
                                placeholderTextColor={isDark ? currentTheme.colors.text.muted : '#8A95A5'}
                                value={confirmPassword}
                                onChangeText={(t) => { setConfirmPassword(t); setError(''); }}
                                secureTextEntry={!showConfirmPassword}
                            />
                            <Pressable
                                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                                style={styles.passwordToggle}
                            >
                                <Feather name={showConfirmPassword ? 'eye-off' : 'eye'} size={18} color="#8A95A5" />
                            </Pressable>
                        </View>

                        {error ? (
                            <View accessibilityRole="alert" style={styles.errorCard}>
                                <Feather name="alert-circle" size={19} color="#B42332" />
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.errorHeading}>Check these details</Text>
                                    <Text style={styles.errorText}>{error}</Text>
                                </View>
                            </View>
                        ) : null}

                        <Pressable
                            style={[styles.signupButton, loading && styles.buttonDisabled]}
                            accessibilityRole="button"
                            onPress={handleSignUp}
                            disabled={busy}
                        >
                            <LinearGradient
                                colors={['#D9E4FF', '#D9E4FF']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.signupButtonGradient}
                            >
                                {loading ? (
                                    <ActivityIndicator size="small" color="#000000" />
                                ) : (
                                    <Text style={styles.signupButtonText}>Create Account</Text>
                                )}
                            </LinearGradient>
                        </Pressable>

                        {/* Google Button */}
                        <Pressable
                            style={({ pressed }) => [
                                styles.googleButton,
                                {
                                    backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF',
                                    borderColor: isDark ? 'rgba(217, 228, 255, 0.2)' : '#E1E7F1',
                                },
                                pressed && styles.buttonPressed
                            ]}
                            accessibilityRole="button"
                            disabled={busy}
                            onPress={handleGoogleSignUp}
                        >
                            <AntDesign name="google" size={20} color="#4285F4" style={styles.googleIcon} />
                            <Text style={[styles.googleButtonText, { color: isDark ? '#FFFFFF' : '#000000' }]}>
                                {googleLoading ? 'Connecting…' : 'Continue with Google'}
                            </Text>
                        </Pressable>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
    },
    container: {
        flex: 1,
    },
    backButton: {
        padding: theme.spacing.lg,
    },
    backButtonText: {
        fontSize: theme.typography.sizes.lg,
        fontWeight: '500',
    },
    content: {
        flexGrow: 1,
        paddingBottom: theme.spacing.lg,
        justifyContent: 'center',
        paddingHorizontal: theme.spacing.xl,
    },
    header: {
        marginBottom: theme.spacing.xl,
    },
    title: {
        fontSize: theme.typography.sizes['4xl'],
        fontWeight: 'bold',
        marginBottom: theme.spacing.sm,
    },
    subtitle: {
        fontSize: theme.typography.sizes.lg,
    },
    form: {
        gap: theme.spacing.md,
    },
    inputWrapper: {
        position: 'relative',
        justifyContent: 'center',
    },
    input: {
        borderRadius: theme.borderRadius.lg,
        paddingVertical: 14,
        paddingHorizontal: theme.spacing.lg,
        fontSize: theme.typography.sizes.base,
        borderWidth: 1,
    },
    inputTrailingIcon: {
        position: 'absolute',
        right: 14,
    },
    passwordToggle: {
        position: 'absolute',
        right: 14,
        padding: 6,
    },
    suggestionPill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginTop: 6,
        paddingVertical: 7,
        paddingHorizontal: 12,
        backgroundColor: '#FEF3C7',
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#FDE68A',
    },
    suggestionText: {
        fontSize: 12,
        color: '#92400E',
        flex: 1,
    },
    suggestionHighlight: {
        fontWeight: '700',
        textDecorationLine: 'underline',
    },
    errorCard: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 10,
        padding: 13,
        borderRadius: 13,
        borderWidth: 1,
        borderColor: '#F6CCD0',
        backgroundColor: '#FFF5F5',
    },
    errorHeading: {
        fontSize: 14,
        fontWeight: '700',
        color: '#A72230',
        marginBottom: 3,
    },
    errorText: {
        fontSize: 12,
        lineHeight: 18,
        color: '#76575D',
    },
    signupButton: {
        borderRadius: 16,
        overflow: 'hidden',
        shadowColor: '#D9E4FF',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 16,
        elevation: 8,
        marginTop: 4,
    },
    signupButtonGradient: {
        paddingVertical: theme.spacing.lg,
        alignItems: 'center',
        justifyContent: 'center',
    },
    signupButtonText: {
        fontSize: theme.typography.sizes.xl,
        fontWeight: '600',
        color: '#000000',
    },
    buttonDisabled: {
        opacity: 0.5,
    },
    googleButton: {
        borderRadius: theme.borderRadius.xl,
        paddingVertical: theme.spacing.lg,
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        flexDirection: 'row',
        borderWidth: 1,
    },
    googleButtonText: {
        fontSize: theme.typography.sizes.xl,
        fontWeight: '600',
    },
    googleIcon: {
        marginRight: 10,
    },
    buttonPressed: {
        opacity: 0.8,
    },
    // Verification Screen Styles
    verificationContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 24,
    },
    verificationCard: {
        width: '100%',
        maxWidth: 480,
        alignItems: 'center',
        paddingVertical: 32,
        paddingHorizontal: 20,
    },
    verificationIconBadge: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: 'rgba(76, 110, 245, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
    },
    verificationTitle: {
        fontSize: 26,
        fontWeight: '700',
        marginBottom: 8,
        textAlign: 'center',
    },
    verificationSubtitle: {
        fontSize: 15,
        textAlign: 'center',
        marginBottom: 12,
    },
    emailBadge: {
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 20,
        backgroundColor: 'rgba(76, 110, 245, 0.08)',
        borderWidth: 1,
        borderColor: 'rgba(76, 110, 245, 0.2)',
        marginBottom: 16,
    },
    emailBadgeText: {
        fontSize: 15,
        fontWeight: '600',
        color: '#4C6EF5',
    },
    verificationDescription: {
        fontSize: 13,
        textAlign: 'center',
        lineHeight: 20,
        marginBottom: 20,
    },
    verificationTip: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 8,
        padding: 12,
        borderRadius: 12,
        backgroundColor: 'rgba(76, 110, 245, 0.05)',
        borderWidth: 1,
        borderColor: 'rgba(76, 110, 245, 0.12)',
        marginBottom: 24,
        width: '100%',
    },
    verificationTipText: {
        fontSize: 12,
        color: '#4A5568',
        flex: 1,
        lineHeight: 18,
    },
    primaryActionBtn: {
        width: '100%',
        borderRadius: 16,
        overflow: 'hidden',
        marginBottom: 12,
    },
    secondaryActionBtn: {
        paddingVertical: 10,
        paddingHorizontal: 16,
    },
    secondaryActionText: {
        fontSize: 14,
        fontWeight: '500',
    },
});
