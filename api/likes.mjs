/**
 * Like counts of the backup clips, for the feed that plays while the main database is offline.
 *
 * Firebase's free plan allows 50,000 reads a day. The CDN keeps this answer for ten minutes,
 * so a busy day costs a few thousand reads instead of one per clip and visitor.
 */
const URL_BASE = 'https://firestore.googleapis.com/v1/projects/datariot/databases/(default)/documents/clips?pageSize=300&key=AIzaSyDlrbETNpLOB_wFQAhSEnutGiD1uWciVQQ';

export default async function handler(request, response) {
    if (request.method !== 'GET') return response.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
    try {
        const answer = await fetch(URL_BASE, { signal: AbortSignal.timeout(6_000) });
        if (!answer.ok) throw new Error(`Firestore answered ${answer.status}`);
        const { documents = [] } = await answer.json();
        const counts = Object.fromEntries(documents.map(({ name, fields }) => [name.split('/').pop(), Number(fields?.likes?.integerValue ?? 0)]));
        response.setHeader('cache-control', 'public, s-maxage=600, stale-while-revalidate=3600');
        return response.status(200).json(counts);
    } catch (error) {
        console.error('likes failed:', error?.message);
        response.setHeader('cache-control', 'public, s-maxage=60');
        return response.status(503).json({});
    }
}
