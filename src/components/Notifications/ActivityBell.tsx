/** @jsxImportSource react */
import React, { useId } from 'react';
import { Platform, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePalette } from '../../design-system/palette';

/** The four-point like mark used in the video player. */
export function LikeStar({ size, color }: { size: number; color: string }) {
    if (Platform.OS !== 'web') {
        return <Text aria-hidden allowFontScaling={false} style={{ fontSize: size, lineHeight: size, includeFontPadding: false, color }}>✦</Text>;
    }
    return (
        <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block' }}>
            <path fill={color} d="M12 0Q13.6 10.4 24 12Q13.6 13.6 12 24Q10.4 13.6 0 12Q10.4 10.4 12 0Z" />
        </svg>
    );
}

export function ActivityBell({ small = false }: { small?: boolean }) {
    const p = usePalette();
    const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
    const width = small ? 146 : 202;
    const shadow = p.isDark ? '#02040B' : '#6C86AD';
    const rim = p.isDark ? '#738BB0' : '#A3BADC';
    const stroke = p.isDark ? '#7991B7' : '#8197B8';
    if (Platform.OS !== 'web') {
        return (
            <View aria-hidden style={{ transform: [{ rotate: '-14deg' }] }}>
                <Ionicons name="notifications" size={86} color="#B6CDED" />
                <View style={{ position: 'absolute', right: 0, top: 5, padding: 6, borderRadius: 18, backgroundColor: p.accent }}>
                    <LikeStar size={18} color={p.onAccent} />
                </View>
            </View>
        );
    }

    return (
        <svg aria-hidden="true" width={width} height={width * 0.75} viewBox="0 0 208 156" fill="none">
            <defs>
                <linearGradient id={id+'-shell'} x1="0" y1="0" x2="1" y2="0.32">
                    <stop stopColor="#9AB5DB" />
                    <stop offset=".16" stopColor="#D8E6F9" />
                    <stop offset=".34" stopColor="#F4F8FF" />
                    <stop offset=".62" stopColor="#D4E3F8" />
                    <stop offset=".88" stopColor="#9CB8DF" />
                    <stop offset="1" stopColor="#7995BF" />
                </linearGradient>
                <linearGradient id={id+'-lip'} x2="0" y2="1">
                    <stop stopColor="#EAF4FF" /><stop offset="1" stopColor="#788FB7" />
                </linearGradient>
                <linearGradient id={id+'-ink'} x2="0.6" y2="1">
                    <stop stopColor="#465C78" /><stop offset=".55" stopColor="#17283F" /><stop offset="1" stopColor="#0B1425" />
                </linearGradient>
                <radialGradient id={id+'-shade'}>
                    <stop stopColor={shadow} stopOpacity={p.isDark ? 0.7 : 0.28} />
                    <stop offset="1" stopColor={shadow} stopOpacity="0" />
                </radialGradient>
            </defs>
            <ellipse cx="102" cy="142" rx="64" ry="7" fill={`url(#${id}-shade)`} />
            <g stroke={stroke} strokeWidth="2" strokeLinecap="round">
                <path d="M40 57q-4 10-2 20M29 55q-4 10-3 18M165 80q0 8-5 16M176 84q-1 9-5 14" />
            </g>
            <g transform="rotate(-14 98 80)">
                <circle cx="98" cy="27" r="9" stroke={rim} strokeWidth="7" />
                <circle cx="98" cy="26" r="9" stroke={`url(#${id}-shell)`} strokeWidth="5" />
                <path d="M48 102C48 96 60 95 61 66C62 42 76 29 98 29C120 29 134 42 135 66C136 95 148 96 148 102L148 105H48Z"
                    fill={`url(#${id}-shell)`} stroke={rim} strokeWidth="1.2" />
                <path d="M68 72Q68 44 89 38" stroke="white" strokeOpacity=".76" strokeWidth="3.5" strokeLinecap="round" />
                <path d="M49 99Q98 84 147 99" stroke="#F7FBFF" strokeWidth="1.5" strokeOpacity=".75" />
                <ellipse cx="98" cy="104" rx="51" ry="12" stroke={rim} strokeWidth="1" fill={`url(#${id}-lip)`} />
                <ellipse cx="98" cy="105" rx="47" ry="9" fill="#354F73" />
                <ellipse cx="98" cy="106" rx="43" ry="7" fill="#192B47" />
                <path d="M84 107a14 14 0 1 0 28 0Q98 105 84 107Z" fill={`url(#${id}-shell)`} stroke="#819ABE" />
            </g>
            <circle cx="139" cy="45" r="23" stroke={p.bg} strokeWidth="3.5" fill={`url(#${id}-ink)`} />
            <circle cx="139" cy="45" r="21" stroke="#FAFCFF" strokeOpacity=".34" />
            <path d="M139 30Q141 43 154 45Q141 47 139 60Q137 47 124 45Q137 43 139 30Z" fill="#E7F0FF" />
        </svg>
    );
}
