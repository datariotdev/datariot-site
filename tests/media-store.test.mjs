import assert from 'node:assert/strict';
import test from 'node:test';
import { isDatariotVideoUrl } from '../src/lib/utils/feed.ts';

test('plays clips from both Datariot stores and nowhere else', () => {
    for (const url of ['https://uycrtobdewnscwazshcu.supabase.co/storage/v1/object/public/videos/a/b.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/a/b.mp4']) {
        assert.equal(isDatariotVideoUrl(url), true, url);
    }
    for (const url of ['https://www.instagram.com/reel/abc/', 'http://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/a.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/private/a.mp4',
        'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev.evil.test/videos/a.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev:8443/videos/a.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/../private/a.mp4', null]) {
        assert.equal(isDatariotVideoUrl(url), false, String(url));
    }
});
