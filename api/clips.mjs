/**
 * Clips published while the main database is offline. Each one is a small JSON file next to the videos in R2:
 * clips/<id>.json. GET lists them for the feed, POST adds one after its video has arrived through /api/upload.
 *
 * The ids look like those of the backup clips, so the published Firestore rules accept likes and comments on them.
 */
import { createHash } from 'node:crypto';
import { countCall, isOpen, listAll, MEDIA, member, Refusal, send } from './upload.mjs';

export const CATEGORIES = ['Education', 'Engineering', 'Debate', 'Logic', 'Politics', 'AI', 'Gaming', 'Comedy', 'Sport', 'Lifestyle', 'E-sports', 'Viral'];
const SHOWN = 150;
const FILE = /^\d{13}-[a-z0-9]{6,16}\.(mp4|webm|mov)$/;

/** Twelve digits starting with 9: the backup clips stay far below. The same video always gets the same id. */
export const clipId = (owner, file) =>
    `da7a0000-0000-4000-8000-9${String(createHash('sha256').update(`${owner}/${file}`).digest().readBigUInt64BE() % 100_000_000_000n).padStart(11, '0')}`;

const clean = (value, limit, lines = false) => typeof value === 'string'
    ? value.normalize('NFC').replace(lines ? /[^\P{Cc}\n]|[\u202A-\u202E\u2066-\u2069]/gu : /[\p{Cc}\u202A-\u202E\u2066-\u2069]/gu, ' ').trim().slice(0, limit) : '';

async function publish(request) {
    if (!isOpen()) throw new Refusal(503, 'UPLOADS_PAUSED');
    let body = request.body;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
    const { file, category, duration } = body || {};
    const title = clean(body?.title, 100);
    if (typeof file !== 'string' || !FILE.test(file) || title.length < 5 || !CATEGORIES.includes(category)
        || !Number.isFinite(duration) || duration <= 0 || duration > 600 || body.rights !== true) throw new Refusal(400, 'INVALID_DETAILS');

    const { id: owner, name } = await member(request);
    countCall(`clip ${owner}`, Date.now());
    const video = `videos/${owner}/${file}`;
    if (!(await listAll(video)).some(found => found.key === video && found.size > 0)) throw new Refusal(409, 'VIDEO_MISSING');

    const id = clipId(owner, file);
    const clip = {
        id, uid: owner, author: !name || /datariot|orvelis/i.test(name) ? 'Member' : clean(name, 40),
        title, description: clean(body.description, 2200, true), category, duration: Math.round(duration), url: `${MEDIA}/${video}`,
        tags: (Array.isArray(body.tags) ? body.tags : []).filter(tag => typeof tag === 'string' && /^[\p{L}\p{N}_-]{1,40}$/u.test(tag)).slice(0, 8),
        sources: (Array.isArray(body.sources) ? body.sources : []).filter(source => typeof source === 'string' && /^https:\/\/\S{3,990}$/.test(source)).slice(0, 5),
        language: clean(body.language, 40), at: new Date(Number(file.slice(0, 13))).toISOString(),
    };
    await send('PUT', `clips/${id}.json`, {}, JSON.stringify(clip));
    return { clip };
}

async function list() {
    if (!isOpen()) return { open: false, clips: [] };
    const files = (await listAll('clips/')).sort((a, b) => b.at - a.at).slice(0, SHOWN);
    const clips = await Promise.all(files.map(({ key }) => send('GET', key).then(answer => answer.json()).catch(() => null)));
    return { open: true, clips: clips.filter(Boolean).sort((a, b) => (a.at < b.at ? 1 : -1)) };
}

export default async function handler(request, response) {
    response.setHeader('cache-control', 'no-store');
    try {
        if (request.method === 'POST') return response.status(200).json(await publish(request));
        if (request.method !== 'GET') return response.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
        const answer = await list();
        response.setHeader('cache-control', 'public, s-maxage=60');
        return response.status(200).json(answer);
    } catch (error) {
        if (error instanceof Refusal) return response.status(error.status).json({ error: error.message });
        console.error('clips failed:', error?.message);
        return response.status(503).json({ error: 'UPLOADS_PAUSED' });
    }
}
