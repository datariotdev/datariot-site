/**
 * Lets new people join while the main sign-in service is offline.
 *
 * An account made here is a stand-in: a private Vercel Blob store keeps the username, the email and a salted
 * scrypt hash of the password. Once the main service is back, the first sign-in with the same email and
 * password opens the real account there (see src/lib/auth/backupAccount.ts) and `finish` deletes this copy.
 *
 * Environment: BLOB_READ_WRITE_TOKEN (set by Vercel when the store is connected to the project).
 */
import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback);
const COST = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
export const SIGN_UPS_PER_HOUR = 5;
export const TRIES_PER_HOUR = 30;

const SUPABASE = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://uycrtobdewnscwazshcu.supabase.co';
// The public browser key, the same one the site ships with.
const ANON = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV5Y3J0b2JkZXduc2N3YXpzaGN1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTk2NzU1NjYsImV4cCI6MjA3NTI1MTU2Nn0.EsZQOIE879QwU_FKk0Agh-yJBdRJcLTmYi-DCMjYaxU';
const RESERVED = new Set(['admin', 'administrator', 'datariot', 'datariot_editorial', 'orvelis', 'support', 'official', 'system', 'root', 'moderator', 'mod', 'help', 'security', 'api', 'auth', 'null', 'undefined', 'guest', 'bot', 'staff', 'service']);

class Refusal extends Error {
    constructor(status, code) { super(code); this.status = status; }
}

/** The three calls this needs from Vercel Blob, in the same form its own SDK sends them. */
function store() {
    const token = process.env.BLOB_READ_WRITE_TOKEN;
    if (!token) throw new Refusal(503, 'UNAVAILABLE');
    const id = token.split('_')[3];
    const url = path => `https://${id}.private.blob.vercel-storage.com/${path}`;
    const headers = { authorization: `Bearer ${token}`, 'x-api-version': '13', 'x-vercel-blob-store-id': id };
    const signal = () => AbortSignal.timeout(8_000);
    return {
        async read(path) {
            const response = await fetch(`${url(path)}?cache=0`, { headers: { authorization: headers.authorization }, signal: signal() });
            if (response.status === 404) return null;
            if (!response.ok) throw new Error(`Blob read answered ${response.status}`);
            return response.json();
        },
        /** Never overwrites: false means somebody already holds the path. */
        async create(path, value) {
            const response = await fetch(`https://vercel.com/api/blob/?${new URLSearchParams({ pathname: path })}`, {
                method: 'PUT', body: JSON.stringify(value), signal: signal(),
                headers: { ...headers, 'x-vercel-blob-access': 'private', 'x-add-random-suffix': '0', 'x-allow-overwrite': '0', 'x-content-type': 'application/json' },
            });
            if (response.ok) return true;
            const reason = (await response.text()).slice(0, 200);
            if (/already exists/i.test(reason)) return false;
            throw new Error(`Blob write answered ${response.status}: ${reason}`);
        },
        async remove(paths) {
            const response = await fetch('https://vercel.com/api/blob/delete', {
                method: 'POST', body: JSON.stringify({ urls: paths.map(url) }), signal: signal(),
                headers: { ...headers, 'content-type': 'application/json' },
            });
            if (!response.ok) throw new Error(`Blob delete answered ${response.status}`);
        },
    };
}

const accountPath = email => `accounts/${createHash('sha256').update(email).digest('hex')}.json`;
const namePath = username => `usernames/${username.toLowerCase()}.json`;
const publicView = ({ id, email, username, created_at }) => ({ id, email, username, created_at });

async function matches(account, password) {
    const given = await scrypt(password, Buffer.from(account.salt, 'hex'), 32, COST);
    return timingSafeEqual(given, Buffer.from(account.hash, 'hex'));
}

/** The stand-in only takes new people while the main service cannot. Only a plain "healthy" counts as open. */
async function mainServiceIsOpen() {
    try {
        const response = await fetch(`${SUPABASE}/auth/v1/health`, { headers: { apikey: ANON }, signal: AbortSignal.timeout(6_000) });
        if (!response.ok) console.log(`main sign-in service answered ${response.status}`);
        return response.ok;
    } catch {
        return false;
    }
}

// Per warm instance only: it slows down guessing and bulk sign-ups, it is not a hard limit.
const tries = new Map();
function countTry(key, limit) {
    const now = Date.now();
    const recent = (tries.get(key) || []).filter(at => at > now - 3_600_000);
    if (recent.length >= limit) throw new Refusal(429, 'TOO_MANY_TRIES');
    if (tries.size > 5000) tries.clear();
    tries.set(key, [...recent, now]);
}

async function signUp(blob, email, password, username, address) {
    if (typeof username !== 'string' || !/^[a-zA-Z0-9](?:[a-zA-Z0-9_]{1,18})[a-zA-Z0-9]$/.test(username) || RESERVED.has(username.toLowerCase())) throw new Refusal(400, 'INVALID_USERNAME');
    if (password.length < 8) throw new Refusal(400, 'INVALID_PASSWORD');
    if (await mainServiceIsOpen()) throw new Refusal(409, 'MAIN_SERVICE_OPEN');
    countTry(`up ${address}`, SIGN_UPS_PER_HOUR);

    // The same details again (a lost answer, a second tap) simply open the account that is already there.
    const path = accountPath(email);
    const existing = await blob.read(path);
    if (existing) {
        if (await matches(existing, password)) return publicView(existing);
        throw new Refusal(409, 'EMAIL_TAKEN');
    }

    const salt = randomBytes(16);
    const account = {
        id: crypto.randomUUID(), email, username, salt: salt.toString('hex'),
        hash: (await scrypt(password, salt, 32, COST)).toString('hex'), created_at: new Date().toISOString(),
    };
    const name = namePath(username);
    // A name held for this same email was left by an attempt that stopped halfway.
    const isNew = await blob.create(name, { account: path });
    if (!isNew && (await blob.read(name))?.account !== path) throw new Refusal(409, 'USERNAME_TAKEN');
    if (!await blob.create(path, account)) {
        if (isNew) await blob.remove([name]).catch(() => {});
        throw new Refusal(409, 'EMAIL_TAKEN');
    }
    return publicView(account);
}

async function handle(request) {
    let body = request.body;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
    const { action, password } = body || {};
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!['signup', 'signin', 'finish'].includes(action)) throw new Refusal(400, 'INVALID_REQUEST');
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new Refusal(400, 'INVALID_EMAIL');
    // The main service cannot hold more than 72 bytes, so neither may this copy.
    if (typeof password !== 'string' || !password || Buffer.byteLength(password) > 72) throw new Refusal(400, 'INVALID_PASSWORD');

    const address = String(request.headers['x-forwarded-for'] || '').split(',')[0].trim();
    countTry(`ip ${address}`, TRIES_PER_HOUR);
    countTry(`email ${email}`, TRIES_PER_HOUR);

    const blob = store();
    if (action === 'signup') return { account: await signUp(blob, email, password, body.username, address) };

    const account = await blob.read(accountPath(email));
    if (!account || !await matches(account, password)) throw new Refusal(401, 'NOT_RECOGNISED');
    if (action === 'finish') {
        await blob.remove([accountPath(email), namePath(account.username)]);
        return { done: true };
    }
    return { account: publicView(account) };
}

export default async function handler(request, response) {
    response.setHeader('cache-control', 'no-store');
    if (request.method !== 'POST') {
        response.setHeader('allow', 'POST');
        return response.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
    }
    try {
        return response.status(200).json(await handle(request));
    } catch (error) {
        if (error instanceof Refusal) return response.status(error.status).json({ error: error.message });
        console.error('backup account failed:', error?.message);
        return response.status(503).json({ error: 'UNAVAILABLE' });
    }
}
