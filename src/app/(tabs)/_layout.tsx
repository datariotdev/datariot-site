/** @jsxImportSource react */
import { useLayoutViewport } from '@components/Layout/useLayoutViewport';
import React, { useEffect } from 'react';
import { Tabs, usePathname } from 'expo-router';
import { BottomTabBar } from 'expo-router/build/layouts/Tabs';
import { PlatformPressable } from 'expo-router/react-navigation';
import { setAudioModeAsync } from 'expo-audio';
import { OrvelisMark } from '../../components/AI/OrvelisMark';
import { AppNavigationIcon } from '../../components/Navigation/AppNavigationIcon';
import { LOGO_ICE, navigationColors } from '../../components/Navigation/navigationColors';
import { usePalette } from '../../design-system/palette';
import { Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ResponsiveLayout } from '../../components/Layout/ResponsiveLayout';
import { useTheme } from '../../components/Theme/ThemeProvider';
import { NavVisibilityProvider, useNavVisibility } from '../../context/NavVisibilityContext';
import Animated, { useAnimatedStyle, useSharedValue, withTiming, Easing, ReduceMotion } from 'react-native-reanimated';
import * as SystemUI from 'expo-system-ui';

function AnimatedTabBar(props: any) {
    const { isNavVisible } = useNavVisibility();
    const { width } = useLayoutViewport();
    const isDesktopWeb = Platform.OS === 'web' && width > 768;

    const animStyle = useAnimatedStyle(() => ({
        transform: [{
            translateY: withTiming(isNavVisible ? 0 : 120, {
                duration: 250,
                easing: Easing.bezier(0.25, 0.1, 0.25, 1),
            }),
        }],
        opacity: withTiming(isNavVisible ? 1 : 0, {
            duration: 220,
            easing: Easing.bezier(0.25, 0.1, 0.25, 1),
        }),
    }), [isNavVisible]);

    if (isDesktopWeb) return null;

    return (
        <Animated.View
            pointerEvents={isNavVisible ? 'auto' : 'none'}
            style={[{ position: 'absolute', bottom: 0, left: 0, right: 0, zIndex: 999 }, animStyle]}
        >
            <BottomTabBar {...props} />
        </Animated.View>
    );
}


const TabLayout = () => {
    useEffect(() => {
        const initAudio = async () => {
            try {
                await setAudioModeAsync({
                    playsInSilentMode: true,
                    shouldRouteThroughEarpiece: false,
                });
            } catch (e) {
                console.error('Failed to set audio mode:', e);
            }
        };
        initAudio();
    }, []);

    const { width } = useLayoutViewport();
    const pathname = usePathname();
    const activeWebRoute = pathname.split('/').filter(Boolean)[0] || 'index';
    const insets = useSafeAreaInsets();
    const { theme, mode } = useTheme();
    const isDark = mode === 'dark';
    const background = theme.colors.background.primary;
    const isDesktopWeb = Platform.OS === 'web' && width > 768;
    const orvelisPress = useSharedValue(1);

    useEffect(() => {
        if (Platform.OS === 'android') {
            const barColor = isDark ? '#0B0D18' : '#FAFBFE';
            SystemUI.setBackgroundColorAsync(barColor).catch(() => {});
        }
    }, [isDark]);

    const p = usePalette();
    const colors = navigationColors(isDark);
    const bottomInset = Platform.OS === 'web' ? insets.bottom : Math.max(insets.bottom, 8);
    const barHeight = 56 + bottomInset;
    const icon = (name: 'feed' | 'insights' | 'ai' | 'inbox', focused: boolean) => {
        const color = focused ? colors.ink : p.sub;
        return (
            <View style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
                {name === 'ai'
                    ? <OrvelisMark size={26} color={color} coreColor={focused ? colors.orbitActive : LOGO_ICE} pressProgress={orvelisPress} />
                    : <AppNavigationIcon name={name} selected={focused} size={23} color={color} />}
                {/* The create button is the only filled tile in the bar; the current tab gets a dot. */}
                <View style={{ position: 'absolute', bottom: 0, width: 4, height: 4, borderRadius: 2,
                    backgroundColor: focused ? colors.ink : 'transparent' }} />
            </View>
        );
    };

    return (
        <NavVisibilityProvider>
            <ResponsiveLayout>
                <Tabs
                    tabBar={(props) => <AnimatedTabBar {...props} />}
                    screenOptions={({ route }) => ({
                    headerShown: false,
                    // The web screen fallback can keep inactive tabs mounted.
                    // Hide their scenes explicitly so Inbox never paints over Feed.
                    sceneStyle: {
                        backgroundColor: background,
                        ...(Platform.OS === 'web' && { display: route.name === activeWebRoute ? 'flex' : 'none' }),
                    },
                    tabBarActiveTintColor: colors.ink,
                    tabBarInactiveTintColor: p.sub,
                    tabBarIconStyle: { width: 40, height: 40 },
                    tabBarShowLabel: false,
                    tabBarStyle: {
                        display: isDesktopWeb ? 'none' : 'flex',
                        position: 'absolute',
                        bottom: 0,
                        left: 0,
                        right: 0,
                        height: barHeight,
                        backgroundColor: activeWebRoute === 'index' ? 'transparent' : p.card,
                        borderWidth: 0,
                        borderTopWidth: 0,
                        borderTopColor: 'transparent',
                        borderColor: 'transparent',
                        elevation: 0,
                        shadowOpacity: 0,
                        shadowColor: 'transparent',
                        shadowOffset: { width: 0, height: 0 },
                        shadowRadius: 0,
                        paddingBottom: bottomInset,
                        paddingTop: 0,
                    },
                    tabBarBackground: () => null,
                    tabBarLabelStyle: {
                        display: 'none',
                    },
                    tabBarItemStyle: {
                        flex: 1,
                        alignItems: 'center',
                        justifyContent: 'center',
                    },
                    tabBarHideOnKeyboard: true,
                })}
            >
                <Tabs.Screen
                    name="index"
                    options={{
                        title: 'Feed',
                        tabBarAccessibilityLabel: 'Feed',
                        tabBarIcon: ({ focused }) => icon('feed', focused),
                    }}
                />
                <Tabs.Screen
                    name="insights"
                    options={{
                        title: 'Insights',
                        tabBarAccessibilityLabel: 'Insights',
                        tabBarIcon: ({ focused }) => icon('insights', focused),
                    }}
                />
                <Tabs.Screen
                    name="create"
                    options={{
                        title: 'Create',
                        tabBarAccessibilityLabel: 'Create',
                        tabBarIcon: ({ focused }) => <AppNavigationIcon name="create" selected={focused} size={38} />,
                    }}
                />
                <Tabs.Screen
                    name="ai"
                    options={{
                        title: 'Orvelis AI',
                        tabBarAccessibilityLabel: 'Orvelis AI',
                        tabBarButton: (props) => (
                            <PlatformPressable
                                {...props}
                                pressColor="transparent"
                                onPress={(event) => {
                                    orvelisPress.value = 0;
                                    orvelisPress.value = withTiming(1, {
                                        duration: 760,
                                        easing: Easing.linear,
                                        reduceMotion: ReduceMotion.System,
                                    });
                                    props.onPress?.(event);
                                }}
                            />
                        ),
                        tabBarIcon: ({ focused }) => icon('ai', focused),
                    }}
                />
                <Tabs.Screen
                    name="inbox"
                    options={{
                        title: 'Inbox',
                        tabBarAccessibilityLabel: 'Inbox',
                        tabBarIcon: ({ focused }) => icon('inbox', focused),
                    }}
                />
                <Tabs.Screen
                    name="profile"
                    options={{
                        tabBarButton: () => null,
                        tabBarItemStyle: { display: 'none' },
                    }}
                />
            </Tabs>
        </ResponsiveLayout>
    </NavVisibilityProvider>
    );
};

export default TabLayout;
