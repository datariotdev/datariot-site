const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const ts = require('typescript');

// reels.ts imports other TypeScript modules; compile each one as it is required.
require.extensions['.ts'] = (module, filename) => {
    const { outputText } = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true },
    });
    module._compile(outputText, filename);
};
const sourcePath = path.resolve(__dirname, '../src/lib/curated/reels.ts');
const {
    BUNDLED_REELS, BUNDLED_YOUTUBE, combineCuratedSources, curatedSource,
    instagramCode, instagramEmbedUrl, mergeFeedEntries, youtubeThumbnailUrl,
} = createRequire(sourcePath)(sourcePath);
const { VIDEO_CATEGORIES } = createRequire(sourcePath)('../constants/categories');

test('published selection contains the 58 shortlisted sources, no held/rejected sources', () => {
    const manifest = require('../datariot-seeder/instagram/candidates.json');
    const expected = manifest.items.filter(item => item.screening.decision === 'shortlist').map(item => item.source_url).sort();
    assert.equal(BUNDLED_REELS.length, 58);
    assert.deepEqual(BUNDLED_REELS.map(reel => reel.source_url).sort(), expected);
    assert.ok(BUNDLED_REELS.every(reel => reel.title && reel.creator && instagramCode(reel.source_url)));
});

test('new sources appear in the actual feed alongside native videos, without duplicates', () => {
    const native = [{ id: 'native-one' }, { id: 'native-two' }];
    const entries = mergeFeedEntries(native, BUNDLED_REELS);
    assert.equal(entries.length, 60);
    assert.equal(entries.filter(entry => entry.kind === 'instagram').length, 58);
    assert.equal(entries.filter(entry => entry.kind === 'native').length, 2);
    assert.equal(new Set(entries.map(entry => entry.key)).size, 60);
    assert.equal(entries[0].kind, 'instagram');
});

test('post and reel aliases share one card and preserve the observed player URL', () => {
    const first = BUNDLED_REELS[0];
    const alias = { ...first, source_url: first.source_url.replace('/reel/', '/p/') };
    assert.equal(mergeFeedEntries([], [first, alias]).length, 1);
    assert.equal(instagramEmbedUrl(alias.source_url), `${alias.source_url}embed/`);
});

test('foreign hosts and malformed paths cannot become player URLs', () => {
    for (const url of ['https://www.instagram.com.evil/reel/abc/', 'javascript:alert(1)', 'https://www.instagram.com/stories/abc/']) {
        assert.equal(instagramCode(url), null);
        assert.throws(() => instagramEmbedUrl(url));
    }
});

test('YouTube selection: valid official-player sources with complete metadata, in real feed categories', () => {
    assert.ok(BUNDLED_YOUTUBE.length >= 60);
    const ids = BUNDLED_YOUTUBE.map(reel => curatedSource(reel.source_url));
    assert.ok(ids.every(source => source && source.kind === 'youtube'));
    assert.equal(new Set(ids.map(source => source.code)).size, BUNDLED_YOUTUBE.length);
    for (const reel of BUNDLED_YOUTUBE) {
        assert.ok(reel.title && reel.title_ru && reel.creator && reel.topic, reel.source_url);
        assert.ok(VIDEO_CATEGORIES.includes(reel.category), reel.category);
        assert.ok(Number.isInteger(reel.duration_seconds) && reel.duration_seconds > 0, reel.source_url);
        assert.ok(!/[а-яё]/i.test(reel.title), 'English UI title: ' + reel.title);
    }
    for (const category of ['Sport', 'Nature', 'Podcasts', 'Motivation', 'Education']) {
        assert.ok(BUNDLED_YOUTUBE.filter(reel => reel.category === category).length >= 10, category);
    }
    assert.equal(youtubeThumbnailUrl(BUNDLED_YOUTUBE[0].source_url),
        `https://i.ytimg.com/vi/${ids[0].code}/hqdefault.jpg`);
});

test('both sources share the feed: YouTube leads, sources alternate, nothing is lost or repeated', () => {
    const combined = combineCuratedSources(BUNDLED_REELS, BUNDLED_YOUTUBE);
    assert.equal(combined.length, BUNDLED_REELS.length + BUNDLED_YOUTUBE.length);
    assert.deepEqual(combined.slice(0, 4).map(reel => curatedSource(reel.source_url).kind),
        ['youtube', 'instagram', 'youtube', 'instagram']);
    const entries = mergeFeedEntries([{ id: 'native-one' }], [...combined, BUNDLED_YOUTUBE[0]]);
    assert.equal(entries.filter(entry => entry.kind === 'youtube').length, BUNDLED_YOUTUBE.length);
    assert.equal(entries.filter(entry => entry.kind === 'instagram').length, BUNDLED_REELS.length);
    assert.equal(new Set(entries.map(entry => entry.key)).size, entries.length);
});

test('lookalike YouTube hosts and executable URLs are not curated sources', () => {
    for (const url of ['https://youtube.com.evil.test/watch?v=UF8uR6Z6KLc', 'javascript:alert(1)', 'http://www.youtube.com/watch?v=UF8uR6Z6KLc']) {
        assert.equal(curatedSource(url), null);
        assert.equal(youtubeThumbnailUrl(url), null);
    }
});
