import { supabase } from '../supabase/client';

export const TYPO_DOMAIN_MAP: Record<string, string> = {
    'gnail.com': 'gmail.com',
    'gmai.com': 'gmail.com',
    'gmial.com': 'gmail.com',
    'gamil.com': 'gmail.com',
    'gmaill.com': 'gmail.com',
    'gmaik.com': 'gmail.com',
    'gmaul.com': 'gmail.com',
    'gemail.com': 'gmail.com',
    'gmal.com': 'gmail.com',
    'yaho.com': 'yahoo.com',
    'yahooo.com': 'yahoo.com',
    'yaho.co': 'yahoo.com',
    'yahoocom': 'yahoo.com',
    'hotmial.com': 'hotmail.com',
    'hotmal.com': 'hotmail.com',
    'hotamil.com': 'hotmail.com',
    'otlook.com': 'outlook.com',
    'outlok.com': 'outlook.com',
    'outllok.com': 'outlook.com',
    'iclod.com': 'icloud.com',
    'icoud.com': 'icloud.com',
    'icould.com': 'icloud.com',
    'yandexx.ru': 'yandex.ru',
    'yadnex.ru': 'yandex.ru',
    'yandx.ru': 'yandex.ru',
    'mil.ru': 'mail.ru',
    'mial.ru': 'mail.ru',
    'maill.ru': 'mail.ru',
    'inboxx.ru': 'inbox.ru',
    'bk.r': 'bk.ru',
    'list.r': 'list.ru',
};

export const DISPOSABLE_DOMAINS = new Set([
    'mailinator.com',
    '10minutemail.com',
    'tempmail.com',
    'temp-mail.org',
    'throwawaymail.com',
    'guerrillamail.com',
    'guerrillamailblock.com',
    'yopmail.com',
    'sharklasers.com',
    'getairmail.com',
    'dispostable.com',
    'trashmail.com',
    'maildrop.cc',
    'fakemailgenerator.com',
    'emailondeck.com',
    'crazymailing.com',
    'nada.ltd',
    'inboxkitten.com',
]);

export const RESERVED_USERNAMES = new Set([
    'admin',
    'administrator',
    'datariot',
    'orvelis',
    'support',
    'official',
    'system',
    'root',
    'moderator',
    'mod',
    'help',
    'security',
    'api',
    'auth',
    'null',
    'undefined',
    'guest',
    'bot',
    'staff',
    'service',
]);

export interface EmailValidationResult {
    valid: boolean;
    error?: string;
    suggestion?: string;
    cleanedEmail?: string;
}

export function validateEmail(email: string): EmailValidationResult {
    const trimmed = (email || '').trim().toLowerCase();

    if (!trimmed) {
        return { valid: false, error: 'Enter your email address' };
    }

    if (trimmed.length > 254) {
        return { valid: false, error: 'That email is too long' };
    }

    // RFC 5322 compatible regex
    const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
    if (!emailRegex.test(trimmed)) {
        return { valid: false, error: 'That doesn\'t look like a valid email address' };
    }

    const parts = trimmed.split('@');
    if (parts.length !== 2) {
        return { valid: false, error: 'That doesn\'t look like a valid email address' };
    }

    const [local, domain] = parts;

    if (!local || !domain) {
        return { valid: false, error: 'That doesn\'t look like a valid email address' };
    }

    const domainParts = domain.split('.');
    const tld = domainParts[domainParts.length - 1];

    if (!tld || tld.length < 2) {
        return { valid: false, error: 'Check the end of the address (.com, .org and so on)' };
    }

    // Check disposable email
    if (DISPOSABLE_DOMAINS.has(domain)) {
        return {
            valid: false,
            error: 'Disposable email addresses aren\'t allowed. Use an address you keep.',
        };
    }

    // Check known typo domains
    if (TYPO_DOMAIN_MAP[domain]) {
        const suggestedDomain = TYPO_DOMAIN_MAP[domain];
        const suggestedEmail = `${local}@${suggestedDomain}`;
        return {
            valid: false,
            error: `Did you mean @${suggestedDomain}?`,
            suggestion: suggestedEmail,
        };
    }

    // Common typo extensions like .cmo, .con instead of .com
    if (domain.endsWith('.cmo') || domain.endsWith('.con') || domain.endsWith('.cpm')) {
        const fixedDomain = domain.replace(/\.(cmo|con|cpm)$/, '.com');
        return {
            valid: false,
            error: `Did you mean @${fixedDomain}?`,
            suggestion: `${local}@${fixedDomain}`,
        };
    }

    return { valid: true, cleanedEmail: trimmed };
}

export interface UsernameValidationResult {
    valid: boolean;
    error?: string;
    cleanedUsername?: string;
}

export function validateUsernameFormat(username: string): UsernameValidationResult {
    const trimmed = (username || '').trim();

    if (!trimmed) {
        return { valid: false, error: 'Choose a username' };
    }

    if (trimmed.length < 3) {
        return { valid: false, error: 'Usernames need at least 3 characters' };
    }

    if (trimmed.length > 20) {
        return { valid: false, error: 'Usernames can be up to 20 characters' };
    }

    // Only alphanumeric and underscore
    if (!/^[a-zA-Z0-9_]+$/.test(trimmed)) {
        return { valid: false, error: 'Use only letters, numbers and _' };
    }

    if (trimmed.startsWith('_') || trimmed.endsWith('_')) {
        return { valid: false, error: 'Usernames can\'t start or end with _' };
    }

    if (RESERVED_USERNAMES.has(trimmed.toLowerCase())) {
        return { valid: false, error: 'That username is reserved. Try another one.' };
    }

    return { valid: true, cleanedUsername: trimmed };
}

export async function isUsernameAvailable(username: string): Promise<{ available: boolean; error?: string }> {
    const formatCheck = validateUsernameFormat(username);
    if (!formatCheck.valid) {
        return { available: false, error: formatCheck.error };
    }

    if (!supabase) {
        return { available: true };
    }

    try {
        const { data, error } = await supabase
            .from('profiles')
            .select('id')
            .ilike('username', formatCheck.cleanedUsername!)
            .maybeSingle();

        if (error) {
            console.warn('Error checking username availability:', error);
            return { available: true };
        }

        if (data) {
            return { available: false, error: 'That username is taken. Try another one.' };
        }

        return { available: true };
    } catch (e) {
        console.warn('Unexpected error checking username:', e);
        return { available: true };
    }
}

export interface PasswordValidationResult {
    valid: boolean;
    error?: string;
}

export function validatePassword(password: string): PasswordValidationResult {
    if (!password) {
        return { valid: false, error: 'Enter a password' };
    }

    if (password.length < 8) {
        return { valid: false, error: 'Passwords need at least 8 characters' };
    }

    // Check for at least 1 letter and 1 number or special character
    const hasLetter = /[a-zA-Zа-яА-Я]/.test(password);
    const hasNumberOrSymbol = /[0-9!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);

    if (!hasLetter || !hasNumberOrSymbol) {
        return { valid: false, error: 'Mix letters with numbers or symbols' };
    }

    const trivialPasswords = new Set(['12345678', 'password', 'qwerty123', 'admin123', '11111111', '87654321']);
    if (trivialPasswords.has(password.toLowerCase())) {
        return { valid: false, error: 'That password is too easy to guess' };
    }

    return { valid: true };
}

