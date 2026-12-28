import React, { useRef, useCallback, useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, Animated, Image as RNImage, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from '@components/UI/SafeAreaView';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../components/Theme/ThemeProvider';
import { prepareGoogle, useAuth } from '../../lib/supabase/hooks/useAuth';

export default function WelcomeScreen() {
    const router = useRouter();
    const loginScale = useRef(new Animated.Value(1)).current;
    const { theme, mode } = useTheme();
    const isDark = mode === 'dark';
    const { signInWithGoogle, user } = useAuth();
    const [googleLoading, setGoogleLoading] = useState(false);
    const [googleError, setGoogleError] = useState<string | null>(null);

    useEffect(prepareGoogle, []);
    useEffect(() => {
        if (user) {
            router.replace('/(tabs)');
        }
    }, [user, router]);

    const handleGoogleLogin = async () => {
        setGoogleLoading(true);
        setGoogleError(null);
        try {
            const { error } = await signInWithGoogle();
            if (error) {
                setGoogleError(error.message);
            }
        } catch (e: any) {
            setGoogleError(e?.message || 'Google sign-in failed');
        } finally {
            setGoogleLoading(false);
        }
    };

    const handleLogin = () => {
        router.push('/auth/login-form');
    };

    const handleSignUp = () => {
        router.push('/auth/signup-form');
    };

    const onLoginPressIn = useCallback(() => {
        Animated.spring(loginScale, {
            toValue: 0.95,
            useNativeDriver: true,
            speed: 50,
            bounciness: 4,
        }).start();
    }, [loginScale]);

    const onLoginPressOut = useCallback(() => {
        Animated.spring(loginScale, {
            toValue: 1,
            useNativeDriver: true,
            speed: 20,
            bounciness: 8,
        }).start();
    }, [loginScale]);

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background.primary }]}>
            <SafeAreaView style={styles.safeArea}>
                <View style={styles.contentContainer}>
                    {/* App Name */}
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}>
                        <View style={{ marginRight: 12, position: 'relative', width: 34, height: 34, alignItems: 'center', justifyContent: 'center' }}>
                            <RNImage
                                source={isDark ? require('../../../assets/logo.png') : require('../../../assets/logo-dark.png')}
                                style={{ width: 32, height: 32 }}
                                resizeMode="contain"
                            />
                        </View>
                        <Text style={[styles.appName, { color: isDark ? '#D9E9FA' : theme.colors.text.primary, fontFamily: theme.typography.fontFamilies.brand, letterSpacing: 1.5, fontSize: 28, marginBottom: 0 }]}>Datariot</Text>
                    </View>

                    {/* Tagline */}
                    <Text style={[styles.tagline, { color: isDark ? '#8A99AD' : '#475569' }]}>Discover, Learn, Grow.</Text>

                    {/* Buttons Section */}
                    <View style={styles.buttonsSection}>
                        {/* Log In Button — Premium Gradient */}
                        <Animated.View style={[styles.loginButtonWrapper, { transform: [{ scale: loginScale }] }]}>
                            <Pressable
                                onPress={handleLogin}
                                onPressIn={onLoginPressIn}
                                onPressOut={onLoginPressOut}
                                style={styles.loginPressable}
                            >
                                <LinearGradient
                                    colors={['#D9E4FF', '#D9E4FF']}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 0 }}
                                    style={styles.loginGradient}
                                >
                                    <Text style={styles.loginButtonText}>Sign In</Text>
                                    <Feather name="arrow-right" size={20} color="#000000" style={styles.loginArrow} />
                                </LinearGradient>
                            </Pressable>
                        </Animated.View>

                        {/* Create Account Button - Outlined */}
                        <Pressable
                            style={({ pressed }) => [
                                styles.createAccountButton,
                                { borderColor: isDark ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.15)' },
                                pressed && styles.buttonPressed
                            ]}
                            onPress={handleSignUp}
                        >
                            <Text style={[styles.createAccountButtonText, { color: theme.colors.text.primary }]}>Create Account</Text>
                        </Pressable>

                        {/* Google Button */}
                        <Pressable
                            style={({ pressed }) => [
                                styles.googleButton,
                                { backgroundColor: isDark ? '#FFFFFF' : '#FFFFFF', borderColor: '#B6D6FF' },
                                (pressed || googleLoading) && styles.buttonPressed
                            ]}
                            onPress={handleGoogleLogin}
                            disabled={googleLoading}
                            accessibilityRole="button"
                            accessibilityLabel="Continue with Google"
                        >
                            <View style={styles.googleButtonContent}>
                                {googleLoading ? (
                                    <ActivityIndicator size="small" color="#4285F4" />
                                ) : (
                                    <>
                                        <Text style={styles.googleIcon}>G</Text>
                                        <View style={styles.googleDivider} />
                                        <Text style={styles.googleButtonText}>Continue with Google</Text>
                                    </>
                                )}
                            </View>
                        </Pressable>
                        {googleError ? (
                            <Text style={{ color: '#EF4444', fontSize: 13, marginTop: 4, textAlign: 'center' }}>
                                {googleError}
                            </Text>
                        ) : null}
                    </View>
                </View>
            </SafeAreaView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    safeArea: {
        flex: 1,
    },
    contentContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 30,
        width: '100%',
    },
    appName: {
        fontSize: 48,
        fontWeight: 'bold',
        marginBottom: 8,
        textAlign: 'center',
    },
    tagline: {
        fontSize: 16,
        marginBottom: 60,
        textAlign: 'center',
    },
    buttonsSection: {
        width: '100%',
        maxWidth: 400,
        gap: 12,
        alignItems: 'center',
    },
    loginButtonWrapper: {
        width: '100%',
        borderRadius: 16,

    },
    loginPressable: {
        width: '100%',
        borderRadius: 16,
        overflow: 'hidden',
    },
    loginGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 18,
        paddingHorizontal: 24,
        borderRadius: 16,

    },
    loginButtonText: {
        fontSize: 18,
        fontWeight: '800',
        color: '#000000',
        textAlign: 'center',
        letterSpacing: 1,
        textTransform: 'uppercase',
    },
    loginArrow: {
        marginLeft: 10,
    },
    createAccountButton: {
        backgroundColor: 'transparent',
        borderRadius: 14,
        borderWidth: 1.5,
        paddingVertical: 16,
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
    },
    createAccountButtonText: {
        fontSize: 17,
        fontWeight: '600',
        textAlign: 'center',
    },
    googleButton: {
        borderRadius: 24,
        borderWidth: 1.5,
        minHeight: 54,
        paddingVertical: 12,
        paddingHorizontal: 18,
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        flexDirection: 'row',
    },
    googleButtonText: {
        fontSize: 17,
        fontWeight: '600',
        color: '#000000',
        textAlign: 'center',
    },
    googleButtonContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 14,
    },
    googleIcon: {
        fontSize: 22,
        fontWeight: '800',
        color: '#4285F4',
        textAlign: 'center',
        width: 26,
    },
    googleDivider: {
        height: 24,
        width: 1,
        backgroundColor: '#B6D6FF',
    },
    buttonPressed: {
        opacity: 0.8,
        transform: [{ scale: 0.97 }],
    },
});
