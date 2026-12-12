// Shared by the desktop rail, bottom navigation and profile controls.
export function navigationColors(dark: boolean) {
    return {
        ink: dark ? '#D9E4FF' : '#345983',
        tile: dark ? '#2F4868' : '#DCEBFD',
        selection: dark ? '#22334B' : '#EAF2FD',
        create: dark ? '#D9E4FF' : '#182940',
        createActive: dark ? '#EBF2FF' : '#2D4A73',
        createInk: dark ? '#15243B' : '#F7FAFF',
    };
}
