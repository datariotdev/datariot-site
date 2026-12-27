import assert from 'node:assert/strict';
import test from 'node:test';
import { isDatariotVideoUrl } from '../src/lib/utils/feed.ts';

test('plays clips from both Datariot stores and nowhere else', () => {
    for (const url of ['https://uycrtobdewnscwazshcu.supabase.co/storage/v1/object/public/videos/a/b.mp4', 'https://media.datariot.xyz/videos/a/b.mp4']) {
        assert.equal(isDatariotVideoUrl(url), true, url);
    }
    for (const url of ['https://www.instagram.com/reel/abc/', 'http://media.datariot.xyz/videos/a.mp4', 'https://media.datariot.xyz/private/a.mp4',
        'https://media.datariot.xyz.evil.test/videos/a.mp4', 'https://media.datariot.xyz:8443/videos/a.mp4', 'https://media.datariot.xyz/videos/../private/a.mp4', null]) {
        assert.equal(isDatariotVideoUrl(url), false, String(url));
    }
});
