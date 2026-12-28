/**
 * Hands a signed-in member a short-lived link for putting one video straight into Cloudflare R2.
 *
 * The file never passes through this function, and the bucket keys never reach the browser. R2 has no
 * spending cap of its own, so the cap lives here: every link first leaves a zero-byte reservation in the
 * bucket, then everything stored or reserved is added up, and past TOTAL_BYTES no link is given.
 * The link is signed for one exact path, type and size, so it cannot be used for a bigger file.
 *
 * Environment: R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY (an R2 token with Object Read & Write on the bucket).
 */
import { Buffer } from 'node:buffer';
import { createHash, createHmac } from 'node:crypto';

const MB = 1024 * 1024;
export const TOTAL_BYTES = 9e9; // 10 GB a month are free; the rest is headroom.
export const MEMBER_BYTES = 2e9; // Everything one member has stored, so nobody fills the bucket alone.
// The public browser key of the Firebase project that signs people in while the main service is offline.
const FIREBASE_KEY = 'AIzaSyDlrbETNpLOB_wFQAhSEnutGiD1uWciVQQ';
export const FILE_BYTES = 1024 * MB;
export const CALLS_PER_HOUR = 30;
const LINK_SECONDS = 600;
/** Longer than the link, plus the time a slow connection (1 Mbit/s) needs: 40 minutes for 50 MB, 3 hours for 1 GB. */
const reservedMs = size => 30 * 60_000 + size / 125;
export const TYPES = { 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov' };
const CACHE = 'public, max-age=31536000, immutable';

const HOST = process.env.R2_HOST || '79033cf734f813971dd859d5cc4b033f.r2.cloudflarestorage.com';
const BUCKET = process.env.R2_BUCKET || 'datariot';
export const MEDIA = 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev';
const SUPABASE = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://uycrtobdewnscwazshcu.supabase.co';
// The public browser key, the same one the site ships with.
const ANON = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV5Y3J0b2JkZXduc2N3YXpzaGN1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTk2NzU1NjYsImV4cCI6MjA3NTI1MTU2Nn0.EsZQOIE879QwU_FKk0Agh-yJBdRJcLTmYi-DCMjYaxU';

const encode = value => encodeURIComponent(value).replace(/[!'()*]/g, c => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
const hmac = (key, text) => createHmac('sha256', key).update(text).digest();

/** AWS Signature V4 in the query string, which is what R2's S3 endpoint expects. */
export function presign({ method, host, path, query = {}, headers = {}, accessKey, secretKey, region = 'auto', seconds, now = new Date() }) {
    const stamp = now.toISOString().replace(/[-:]|\.\d{3}/g, '');
    const scope = `${stamp.slice(0, 8)}/${region}/s3/aws4_request`;
    const signed = Object.entries({ ...headers, host }).map(([k, v]) => [k.toLowerCase(), String(v).trim()]).sort(([a], [b]) => (a < b ? -1 : 1));
    const names = signed.map(([k]) => k).join(';');
    const search = Object.entries({
        ...query, 'X-Amz-Algorithm': 'AWS4-HMAC-SHA256', 'X-Amz-Credential': `${accessKey}/${scope}`,
        'X-Amz-Date': stamp, 'X-Amz-Expires': seconds, 'X-Amz-SignedHeaders': names,
    }).map(([k, v]) => [encode(k), encode(v)]).sort(([a], [b]) => (a < b ? -1 : 1)).map(pair => pair.join('=')).join('&');
    const cleanPath = path.split('/').map(encode).join('/');
    const request = [method, cleanPath, search, ...signed.map(([k, v]) => `${k}:${v}`), '', names, 'UNSIGNED-PAYLOAD'].join('\n');
    const text = ['AWS4-HMAC-SHA256', stamp, scope, createHash('sha256').update(request).digest('hex')].join('\n');
    const key = scope.split('/').reduce(hmac, `AWS4${secretKey}`);
    return `https://${host}${cleanPath}?${search}&X-Amz-Signature=${createHmac('sha256', key).update(text).digest('hex')}`;
}

export class Refusal extends Error {
    constructor(status, code) { super(code); this.status = status; }
}

function r2(method, key, options = {}) {
    return presign({
        method, host: HOST, path: `/${BUCKET}${key ? `/${key}` : ''}`, seconds: LINK_SECONDS,
        accessKey: process.env.R2_ACCESS_KEY_ID, secretKey: process.env.R2_SECRET_ACCESS_KEY, ...options,
    });
}

export async function send(method, key, options, body) {
    const response = await fetch(r2(method, key, options), { method, body, signal: AbortSignal.timeout(10_000) });
    if (!response.ok) throw new Error(`R2 ${method} answered ${response.status}`);
    return response;
}

export async function listAll(prefix) {
    const found = [];
    let token;
    do {
        const xml = await (await send('GET', '', { query: { 'list-type': '2', 'encoding-type': 'url', ...(prefix ? { prefix } : {}), ...(token ? { 'continuation-token': token } : {}) } })).text();
        const read = (block, name) => block.match(new RegExp(`<${name}>([^<]*)</${name}>`))?.[1];
        // An answer we cannot read must never look like an empty bucket.
        if (!/<ListBucketResult/.test(xml)) throw new Error('R2 list was not readable');
        for (const [, block] of xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)) {
            const size = Number(read(block, 'Size'));
            const at = Date.parse(read(block, 'LastModified'));
            if (!Number.isFinite(size) || !Number.isFinite(at)) throw new Error('R2 list was not readable');
            found.push({ key: decodeURIComponent(read(block, 'Key').replace(/\+/g, ' ')), size, at });
        }
        token = read(xml, 'IsTruncated') === 'true' ? read(xml, 'NextContinuationToken')?.replace(/&amp;/g, '&') : undefined;
        if (read(xml, 'IsTruncated') === 'true' && !token) throw new Error('R2 list was cut short');
    } while (token);
    return found;
}

/** Adds up what is stored and what is promised. Reservations look like reserved/<expires>/<size>/<user>/<file>. */
export function tally(objects, userId, now) {
    const keys = new Set(objects.map(o => o.key));
    let total = 0, mine = 0;
    const expired = [];
    const promises = new Map(); // One per file: a retry leaves a second reservation for the same video.
    for (const { key, size } of objects) {
        const [folder, expires, promised, owner, file] = key.split('/');
        if (folder === 'reserved') {
            if (Number(expires) <= now) expired.push(key);
            else if (!keys.has(`videos/${owner}/${file}`)) promises.set(`${owner}/${file}`, Math.max(Number(promised), promises.get(`${owner}/${file}`) || 0));
            continue;
        }
        total += size;
        if (key.startsWith(`videos/${userId}/`)) mine += size;
    }
    for (const [file, promised] of promises) {
        total += promised;
        if (file.startsWith(`${userId}/`)) mine += promised;
    }
    return { total, mine, expired };
}

/** Someone who joined while the main service is offline. Google checks the signature and the age of the token. */
async function firebaseMember(idToken) {
    const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${FIREBASE_KEY}`, {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ idToken }), signal: AbortSignal.timeout(8_000),
    });
    if (response.status === 400) throw new Refusal(401, 'SIGN_IN_REQUIRED');
    if (!response.ok) throw new Refusal(503, 'UPLOADS_PAUSED');
    const user = (await response.json()).users?.[0];
    if (!/^[A-Za-z0-9]{20,40}$/.test(user?.localId || '') || !user.email || user.disabled) throw new Refusal(401, 'SIGN_IN_REQUIRED');
    return { id: user.localId, name: user.displayName || '' };
}

function issuer(token) {
    try { return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).iss; } catch { return undefined; }
}

export async function member(request) {
    const token = /^Bearer ([\w.-]{20,4000})$/.exec(request.headers.authorization || '')?.[1];
    if (!token) throw new Refusal(401, 'SIGN_IN_REQUIRED');
    if (issuer(token) === 'https://securetoken.google.com/datariot') return firebaseMember(token);
    const response = await fetch(`${SUPABASE}/auth/v1/user`, { headers: { apikey: ANON, authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(8_000) });
    if (response.status === 401 || response.status === 403) throw new Refusal(401, 'SIGN_IN_REQUIRED');
    if (!response.ok) throw new Refusal(503, 'UPLOADS_PAUSED');
    const user = await response.json();
    if (!/^[0-9a-f-]{36}$/.test(user?.id || '') || user.is_anonymous) throw new Refusal(401, 'SIGN_IN_REQUIRED');
    return { id: user.id, name: '' };
}

// Per warm instance only; it keeps one member from burning through R2's free requests.
const calls = new Map();
export function countCall(userId, now) {
    const recent = (calls.get(userId) || []).filter(at => at > now - 3_600_000);
    if (recent.length >= CALLS_PER_HOUR) throw new Refusal(429, 'TOO_MANY_UPLOADS');
    if (calls.size > 5000) calls.clear();
    calls.set(userId, [...recent, now]);
}

export const isOpen = () => !!process.env.R2_ACCESS_KEY_ID && !!process.env.R2_SECRET_ACCESS_KEY;

async function issueLink(request) {
    if (!isOpen()) throw new Refusal(503, 'UPLOADS_PAUSED');
    let body = request.body;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
    const { file, type, size } = body || {};
    const extension = Object.hasOwn(TYPES, type) ? TYPES[type] : undefined;
    if (!extension || typeof file !== 'string' || !new RegExp(`^\\d{13}-[a-z0-9]{6,16}\\.${extension}$`).test(file)) throw new Refusal(400, 'INVALID_VIDEO');
    if (!Number.isSafeInteger(size) || size <= 0 || size > FILE_BYTES) throw new Refusal(413, 'VIDEO_TOO_LARGE');

    const { id: userId } = await member(request);
    const now = Date.now();
    countCall(userId, now);

    const key = `videos/${userId}/${file}`;
    const url = `${MEDIA}/${key}`;
    // Reserve first, count second: two people asking at once both see each other's reservation.
    const reservation = `reserved/${Math.round(now + reservedMs(size))}/${size}/${userId}/${file}`;
    await send('PUT', reservation);
    let refusal = null, stored;
    try {
        const objects = await listAll();
        stored = objects.find(o => o.key === key);
        const { total, mine, expired } = tally(objects, userId, now);
        if (stored) refusal = stored.size === size ? null : new Refusal(409, 'INVALID_VIDEO');
        else if (total > TOTAL_BYTES) refusal = new Refusal(507, 'STORAGE_FULL');
        else if (mine > MEMBER_BYTES) refusal = new Refusal(403, 'MEMBER_LIMIT');
        await Promise.allSettled(expired.slice(0, 20).map(old => send('DELETE', old)));
    } catch (error) {
        refusal = error;
    }
    if (refusal || stored) await send('DELETE', reservation).catch(() => {});
    if (refusal) throw refusal;
    // A retry after a lost answer: the video is already there.
    if (stored) return { url };
    const headers = { 'content-type': type, 'cache-control': CACHE };
    return { url, upload: { url: r2('PUT', key, { headers: { ...headers, 'content-length': size } }), headers } };
}

export default async function handler(request, response) {
    response.setHeader('cache-control', 'no-store');
    if (request.method !== 'POST') {
        response.setHeader('allow', 'POST');
        return response.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
    }
    try {
        return response.status(200).json(await issueLink(request));
    } catch (error) {
        if (error instanceof Refusal) return response.status(error.status).json({ error: error.message });
        console.error('upload link failed:', error?.message);
        return response.status(503).json({ error: 'UPLOADS_PAUSED' });
    }
}
