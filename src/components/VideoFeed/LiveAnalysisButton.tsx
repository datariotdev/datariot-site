import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { OrvelisMark } from '../UI/OrvelisMark';

/** A quiet, branded entry point to the current video's context. */
export function LiveAnalysisButton({ onOpen, dark = false, disabled = false }: {
    active: boolean; onOpen: () => void; dark?: boolean; disabled?: boolean;
}) {
    const scale = useSharedValue(1);
    const touch = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
    const color = dark ? '#D9E4F5' : '#425F88';
    const accent = dark ? '#9AB5D8' : '#7898C4';

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open Orvelis video notes"
            accessibilityHint="Explore the ideas, context and details of this video"
            accessibilityState={{ disabled }}
            disabled={disabled}
            onPress={onOpen}
            onPressIn={() => scale.set(withTiming(0.94, { duration: 100, reduceMotion: ReduceMotion.System }))}
            onPressOut={() => scale.set(withTiming(1, { duration: 150, reduceMotion: ReduceMotion.System }))}
            style={[styles.button, disabled && styles.disabled]}
        >
            <Animated.View pointerEvents="none" style={[styles.glyph, touch]}>
                <OrvelisMark size={30} color={color} coreColor={accent} animated={false} mode="static" />
            </Animated.View>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    button: { width: 44, height: 44, flexShrink: 0, alignItems: 'center', justifyContent: 'center', borderRadius: 22 },
    glyph: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
    disabled: { opacity: 0.4 },
});
