const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function transpileFile(filePath) {
    const raw = fs.readFileSync(filePath, 'utf8');
    return ts.transpileModule(raw, {
        compilerOptions: {
            module: ts.ModuleKind.CommonJS,
            target: ts.ScriptTarget.ES2022,
            jsx: ts.JsxEmit.React,
        },
    }).outputText;
}

function findAll(node, predicate, out = []) {
    if (!node || typeof node !== 'object') return out;
    if (Array.isArray(node)) {
        for (const item of node) findAll(item, predicate, out);
        return out;
    }
    if (predicate(node)) out.push(node);
    if (node.props && node.props.children != null) {
        findAll(node.props.children, predicate, out);
    }
    return out;
}

function collectText(node, out = []) {
    if (node == null || typeof node === 'boolean') return out;
    if (typeof node === 'string' || typeof node === 'number') {
        out.push(String(node));
        return out;
    }
    if (Array.isArray(node)) {
        for (const item of node) collectText(item, out);
        return out;
    }
    if (typeof node === 'object') {
        if (node.type === 'Text' && node.props && node.props.children != null) {
            const parts = [];
            collectText(node.props.children, parts);
            if (parts.length) out.push(parts.join(''));
            return out;
        }
        if (node.props && node.props.children != null) {
            collectText(node.props.children, out);
        }
    }
    return out;
}

function flattenStyle(style) {
    if (!style) return {};
    if (Array.isArray(style)) {
        return Object.assign({}, ...style.map(flattenStyle));
    }
    if (typeof style === 'function') {
        return flattenStyle(style({ pressed: false }));
    }
    return typeof style === 'object' ? style : {};
}

function loadWebSidebar({
    isDark = false,
    pathname = '/',
    user = { user_metadata: { username: 'frondpis227' } },
    hoveredKey = null,
    routerPush = () => {},
    routerReplace = () => {},
    toggleTheme = () => {},
    signOut = async () => {},
} = {}) {
    const code = transpileFile('src/components/Web/WebSidebar.tsx');
    const moduleObject = { exports: {} };
    let stateIndex = 0;

    vm.runInNewContext(code, {
        module: moduleObject,
        exports: moduleObject.exports,
        console,
        require: (specifier) => {
            if (specifier === 'react') {
                return {
                    default: {},
                    useState: (init) => {
                        const idx = stateIndex++;
                        const initial = typeof init === 'function' ? init() : init;
                        return [idx === 0 ? hoveredKey : initial, () => {}];
                    },
                    useEffect: () => {},
                    createElement: (type, props, ...children) => ({
                        type,
                        props: { ...(props || {}), children: children.length === 1 ? children[0] : children },
                    }),
                };
            }
            if (specifier === 'react/jsx-runtime') {
                const jsx = (type, props) => ({ type, props: props || {} });
                return { jsx, jsxs: jsx, Fragment: 'Fragment' };
            }
            if (specifier === 'react-native') {
                return {
                    Platform: { OS: 'web' },
                    Image: 'Image',
                    Pressable: 'Pressable',
                    ScrollView: 'ScrollView',
                    StyleSheet: { create: (s) => s, hairlineWidth: 1 },
                    Text: 'Text',
                    View: 'View',
                };
            }
            if (specifier === '@expo/vector-icons') {
                return { Feather: 'Feather', FontAwesome5: 'FontAwesome5' };
            }
            if (specifier === 'expo-router') {
                return {
                    usePathname: () => pathname,
                    useRouter: () => ({ push: routerPush, replace: routerReplace }),
                };
            }
            if (specifier === '../Navigation/AppNavigationIcon') {
                return {
                    AppNavigationIcon: 'AppNavigationIcon',
                    LOGO_ICE_COLOR: '#D9E4FF',
                };
            }
            if (specifier === '../Theme/ThemeProvider') {
                return {
                    useTheme: () => ({ toggleTheme }),
                };
            }
            if (specifier === '../../design-system/palette') {
                return {
                    usePalette: () => ({
                        isDark,
                        fonts: {
                            regular: 'Inter_400Regular',
                            medium: 'Inter_500Medium',
                            semibold: 'Inter_600SemiBold',
                            bold: 'Inter_700Bold',
                        },
                        bg: isDark ? '#08090D' : '#FAFBFE',
                        card: isDark ? '#0E1017' : '#FFFFFF',
                        cardHigh: isDark ? '#171A23' : '#EEF3FC',
                        border: isDark ? 'rgba(217, 228, 255, 0.09)' : 'rgba(7, 8, 12, 0.07)',
                        text: isDark ? '#F1F2F5' : '#07080C',
                        sub: isDark ? 'rgba(241, 242, 245, 0.62)' : 'rgba(7, 8, 12, 0.62)',
                        faint: isDark ? 'rgba(241, 242, 245, 0.38)' : 'rgba(7, 8, 12, 0.42)',
                    }),
                };
            }
            if (specifier === '../../lib/supabase/hooks/useAuth') {
                return {
                    useAuth: () => ({ user, signOut }),
                };
            }
            if (specifier === '../../lib/utils/discord') {
                return { openDiscordFeedback: () => {} };
            }
            if (specifier === './TopicNavigation') {
                return { TopicNavigation: 'TopicNavigation' };
            }
            if (specifier.endsWith('.png')) {
                return 1;
            }
            return {};
        },
    });

    return moduleObject.exports.WebSidebar;
}

test('WebSidebar groups Create clip, Settings, and theme toggle into one compact footer bar in wide mode', () => {
    const routes = [];
    let toggled = 0;
    const WebSidebar = loadWebSidebar({
        isDark: false,
        pathname: '/',
        routerPush: (path) => routes.push(path),
        toggleTheme: () => { toggled += 1; },
    });

    const tree = WebSidebar({ compact: false });
    const createBtn = findAll(tree, n => n.props && n.props.testID === 'sidebar-create')[0];
    const settingsBtn = findAll(tree, n => n.props && n.props.testID === 'sidebar-settings')[0];
    const themeBtn = findAll(tree, n => n.props && n.props.testID === 'sidebar-theme')[0];
    const accountBtn = findAll(tree, n => n.props && n.props.testID === 'sidebar-account')[0];
    const signOutBtn = findAll(tree, n => n.props && n.props.testID === 'sidebar-signout')[0];

    assert.ok(createBtn, 'Create clip button exists');
    assert.ok(settingsBtn, 'Settings button exists');
    assert.ok(themeBtn, 'Theme toggle button exists');
    assert.ok(accountBtn, 'Account link exists');
    assert.ok(signOutBtn, 'Sign out button exists for signed-in users');

    assert.deepEqual(collectText(createBtn), ['Create clip']);
    assert.equal(collectText(settingsBtn).length, 0, 'Settings button is icon-only in compact footer bar');
    assert.equal(collectText(themeBtn).length, 0, 'Theme toggle is icon-only in compact footer bar');

    assert.equal(settingsBtn.props.accessibilityLabel, 'Settings');
    assert.equal(themeBtn.props.accessibilityLabel, 'Switch to dark theme');

    const createStyle = flattenStyle(createBtn.props.style);
    const settingsStyle = flattenStyle(settingsBtn.props.style);
    const themeStyle = flattenStyle(themeBtn.props.style);
    assert.equal(createStyle.height, 36);
    assert.equal(settingsStyle.height, 36);
    assert.equal(settingsStyle.width, 36);
    assert.equal(themeStyle.height, 36);
    assert.equal(themeStyle.width, 36);

    const controlRow = findAll(tree, n => Array.isArray(n.props?.children) && n.props.children.includes(createBtn) && n.props.children.includes(settingsBtn) && n.props.children.includes(themeBtn))[0];
    assert.ok(controlRow, 'Create clip, Settings, and Theme share a single footer row');
    assert.equal(flattenStyle(controlRow.props.style).flexDirection, 'row');

    createBtn.props.onPress();
    settingsBtn.props.onPress();
    themeBtn.props.onPress();
    assert.deepEqual(routes, ['/create', '/settings']);
    assert.equal(toggled, 1);
});

test('WebSidebar updates dark mode labels, active route state, and compact layout properly', () => {
    const WebSidebarDark = loadWebSidebar({
        isDark: true,
        pathname: '/settings',
        user: null,
    });

    const compactTree = WebSidebarDark({ compact: true });
    const createBtn = findAll(compactTree, n => n.props && n.props.testID === 'sidebar-create')[0];
    const settingsBtn = findAll(compactTree, n => n.props && n.props.testID === 'sidebar-settings')[0];
    const themeBtn = findAll(compactTree, n => n.props && n.props.testID === 'sidebar-theme')[0];
    const accountBtn = findAll(compactTree, n => n.props && n.props.testID === 'sidebar-account')[0];
    const signOutBtn = findAll(compactTree, n => n.props && n.props.testID === 'sidebar-signout')[0];

    assert.equal(collectText(createBtn).length, 0, 'Compact Create clip hides text label');
    assert.equal(createBtn.props.accessibilityLabel, 'Create clip');
    assert.equal(settingsBtn.props['aria-current'], 'page');
    assert.equal(themeBtn.props.accessibilityLabel, 'Switch to light theme');
    assert.equal(accountBtn.props.accessibilityLabel, 'Sign in');
    assert.equal(signOutBtn, undefined, 'Signed-out view hides sign-out button');

    const controlRow = findAll(compactTree, n => Array.isArray(n.props?.children) && n.props.children.includes(createBtn) && n.props.children.includes(settingsBtn) && n.props.children.includes(themeBtn))[0];
    assert.equal(flattenStyle(controlRow.props.style).flexDirection, 'column');
});

test('WebSidebar shows contextual tooltips on hovered icon controls', () => {
    const WebSidebarHovered = loadWebSidebar({
        isDark: false,
        hoveredKey: 'settings',
    });

    const tree = WebSidebarHovered({ compact: false });
    const tooltip = findAll(tree, n => n.props && n.props.testID === 'sidebar-tooltip')[0];
    assert.ok(tooltip, 'Tooltip renders for hovered Settings button');
    assert.deepEqual(collectText(tooltip), ['Settings']);
});
