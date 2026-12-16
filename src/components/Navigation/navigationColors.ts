// Dominant opaque colours of assets/logo.png and assets/logo-dark.png.
export const LOGO_ICE = '#DBE8F8';
export const LOGO_INK = '#28364C';

export function navigationColors(dark: boolean) {
    const ink = dark ? LOGO_ICE : LOGO_INK;
    const tile = dark ? LOGO_INK : LOGO_ICE;
    return {
        ink,
        tile,
        selection: tile + '99',
        // Keep both arcs visible when the active tab has an ice background.
        orbitActive: ink + 'A6',
        create: LOGO_ICE,
        createActive: LOGO_ICE + 'CC',
        createInk: LOGO_INK,
    };
}
