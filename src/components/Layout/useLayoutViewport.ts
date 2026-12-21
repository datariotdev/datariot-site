import { useEffect, useState } from 'react';
import { Platform, useWindowDimensions } from 'react-native';

// React Native Web may report the visual viewport on a phone in desktop-site
// mode. Breakpoints must use the CSS layout viewport, not the scaled screen.
function readLayoutWidth(fallback: number): number {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || typeof document === 'undefined') return fallback;
    return document.documentElement.clientWidth || window.innerWidth || fallback;
}

function readLayoutHeight(fallback: number): number {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || typeof document === 'undefined') return fallback;
    return document.documentElement.clientHeight || window.innerHeight || fallback;
}

export function useLayoutViewport() {
    const dimensions = useWindowDimensions();
    const [layoutWidth, setLayoutWidth] = useState(() => readLayoutWidth(dimensions.width));
    const [layoutHeight, setLayoutHeight] = useState(() => readLayoutHeight(dimensions.height));
    useEffect(() => {
        if (Platform.OS !== 'web' || typeof window === 'undefined' || typeof document === 'undefined') return;
        const update = () => {
            setLayoutWidth(readLayoutWidth(dimensions.width));
            setLayoutHeight(readLayoutHeight(dimensions.height));
        };
        update();
        window.addEventListener('resize', update);
        window.addEventListener('orientationchange', update);
        const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : undefined;
        observer?.observe(document.documentElement);
        return () => {
            window.removeEventListener('resize', update);
            window.removeEventListener('orientationchange', update);
            observer?.disconnect();
        };
    }, [dimensions.width, dimensions.height]);
    return {
        ...dimensions,
        width: Platform.OS === 'web' ? (layoutWidth || dimensions.width) : dimensions.width,
        // Height of the CSS layout viewport, for surfaces sized against the page (e.g. modals) in desktop-site mode.
        layoutHeight: Platform.OS === 'web' ? (layoutHeight || dimensions.height) : dimensions.height,
    };
}
