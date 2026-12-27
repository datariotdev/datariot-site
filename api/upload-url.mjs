/**
 * Upload links for new clips.
 *
 * Videos go straight from the author's device to Datariot's Cloudflare R2 bucket. This function only
 * checks who is asking and signs a link that is valid for a few minutes, for one file of one exact size.
 * R2 has no spending cap of its own, so no link is given out once the bucket is close to its free 10 GB.
 *
 * Environment: R2_ACCOUNT_ID, R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY (never EXPO_PUBLIC_*).
 */
import { createHash, createHmac, randomUUID } from 'node:crypto';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://uycrtobdewnscwazshcu.supabase.co';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV5Y3J0b2JkZXduc2N3YXpzaGN1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTk2NzU1NjYsImV4cCI6MjA3NTI1MTU2Nn0.EsZQOIE879QwU_FKk0Agh-yJBdRJcLTmYi-DCMjYaxU';
const MEDIA_URL = 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev';
const EXTENSIONS = { 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov' };
const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;
const MAX_BUCKET_BYTES = 9 * 10 ** 9;
const LINK_SECONDS = 600;
const CACHE_CONTROL = 'public, max-age=31536000, immutable';

const hmac = (key, text) => createHmac('sha256', key).update(text).digest();
const escape = text => encodeURIComponent(text).replace(/[!'()*]/g, c => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

/** AWS Signature V4 in the query string, which is what R2 accepts. */
export function presign({ method, url, headers = {}, accessKeyId, secretAccessKey, region = 'auto', expires = LINK_SECONDS, now = new Date() }) {
    const target = new URL(url);
    const time = now.toISOString().replace(/[-:]|\.\d{3}/g, '');
    const scope = `${time.slice(0, 8)}/${region}/s3/aws4_request`;
    const signed = Object.entries({ ...headers, host: target.host }).map(([k, v]) => [k.toLowerCase(), String(v).trim()]).sort(([a], [b]) => (a < b ? -1 : 1));
    const names = signed.map(([name]) => name).join(';');
    const query = [...target.searchParams, ['X-Amz-Algorithm', 'AWS4-HMAC-SHA256'], ['X-Amz-Credential', `${accessKeyId}/${scope}`],
        ['X-Amz-Date', time], ['X-Amz-Expires', expires], ['X-Amz-SignedHeaders', names]]
        .map(([k, v]) => `${escape(k)}=${escape(v)}`).sort().join('&');
    const request = [method, target.pathname, query, ...signed.map(([k, v]) => `${k}:${v}`), '', names, 'UNSIGNED-PAYLOAD'].join('\n');
    const text = ['AWS4-HMAC-SHA256', time, scope, createHash('sha256').update(request).digest('hex')].join('\n');
    const key = [time.slice(0, 8), region, 's3', 'aws4_request'].reduce(hmac, `AWS4${secretAccessKey}`);
    return `${target.origin}${target.pathname}?${query}&X-Amz-Signature=${hmac(key, text).toString('hex')}`;
}

async function bucketBytes(bucketUrl, keys) {
    let total = 0;
    let token = '';
    do {
        const url = `${bucketUrl}?list-type=2&max-keys=1000${token && `&continuation-token=${escape(token)}`}`;
        const response = await fetch(presign({ method: 'GET', url, ...keys, expires: 60 }), { signal: AbortSignal.timeout(8000) });
        if (!response.ok) throw new Error(`R2 list failed: ${response.status}`);
        const xml = await response.text();
        for (const [, size] of xml.matchAll(/<Size>(\d+)<\/Size>/g)) total += Number(size);
        token = xml.match(/<NextContinuationToken>([^<]+)</)?.[1] ?? '';
    } while (token);
    return total;
}

export default async function handler(req, res) {
    res.setHeader('cache-control', 'no-store');
    const fail = (status, error) => res.status(status).json({ error });
    if (req.method !== 'POST') return fail(405, 'METHOD_NOT_ALLOWED');

    const account = process.env.R2_ACCOUNT_ID;
    const bucket = process.env.R2_BUCKET;
    const keys = { accessKeyId: process.env.R2_ACCESS_KEY_ID, secretAccessKey: process.env.R2_SECRET_ACCESS_KEY };
    if (!account || !bucket || !keys.accessKeyId || !keys.secretAccessKey) return fail(503, 'STORAGE_NOT_CONFIGURED');

    const { mime, size } = req.body ?? {};
    if (!Object.hasOwn(EXTENSIONS, mime) || !Number.isInteger(size) || size <= 0) return fail(400, 'INVALID_REQUEST');
    if (size > MAX_UPLOAD_BYTES) return fail(413, 'FILE_TOO_LARGE');
    const authorization = req.headers.authorization;
    if (!/^Bearer \S+$/.test(authorization ?? '')) return fail(401, 'SIGN_IN_REQUIRED');

    try {
        const session = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: SUPABASE_ANON_KEY, authorization }, signal: AbortSignal.timeout(8000) });
        if (session.status === 401 || session.status === 403) return fail(401, 'SIGN_IN_REQUIRED');
        if (!session.ok) return fail(503, 'SIGN_IN_UNAVAILABLE');
        const user = await session.json();
        if (!/^[0-9a-f-]{36}$/i.test(user?.id ?? '') || user.is_anonymous) return fail(401, 'SIGN_IN_REQUIRED');

        const bucketUrl = `https://${account}.r2.cloudflarestorage.com/${bucket}`;
        if (await bucketBytes(bucketUrl, keys) + size > MAX_BUCKET_BYTES) return fail(507, 'STORAGE_FULL');

        const path = `videos/${user.id}/${Date.now()}-${randomUUID()}.${EXTENSIONS[mime]}`;
        const headers = { 'content-type': mime, 'cache-control': CACHE_CONTROL };
        // The size is signed too, so a link for a small clip cannot be used for a large file.
        const uploadUrl = presign({ method: 'PUT', url: `${bucketUrl}/${path}`, headers: { ...headers, 'content-length': size }, ...keys });
        return res.status(200).json({ uploadUrl, headers, publicUrl: `${MEDIA_URL}/${path}` });
    } catch (error) {
        console.error('upload-url:', error);
        return fail(502, 'STORAGE_UNAVAILABLE');
    }
}
