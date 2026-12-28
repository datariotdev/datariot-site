import assert from 'node:assert/strict';
import test from 'node:test';
import { arenaFirst, BACKUP_CLIPS, backupClips, isServiceOutage } from '../src/lib/feed/backupClips.ts';
import { isDatariotVideoUrl } from '../src/lib/utils/feed.ts';
import { VIDEO_CATEGORIES } from '../src/lib/constants/categories.ts';

test('every backup clip is playable, filed under a real topic and claims no reactions', () => {
    assert.equal(new Set(BACKUP_CLIPS.map(clip => clip.id)).size, BACKUP_CLIPS.length);
    for (const clip of BACKUP_CLIPS) {
        assert.ok(clip.duration > 0, clip.title);
        assert.ok(isDatariotVideoUrl(clip.videoUrl), clip.videoUrl);
        assert.ok(VIDEO_CATEGORIES.includes(clip.category), clip.category);
        assert.equal(clip.likes + clip.comments + clip.views + clip.shares, 0);
    }
});
test('no topic is empty while the library is offline', () => {
    for (const category of VIDEO_CATEGORIES) assert.ok(backupClips({ category }).length > 0, category);
});
test('backup clips follow the topic, the search and a shared link', () => {
    const sport = backupClips({ category: 'Sport' });
    assert.ok(sport.some(clip => clip.title === 'Cold Drop') && sport.length < BACKUP_CLIPS.length);
    assert.ok(sport.every(clip => clip.category === 'Sport'));
    assert.deepEqual(backupClips({ search: 'Bluetooth' }).map(clip => clip.title), ['The Signal Duet']);
    assert.deepEqual(backupClips({ videoId: BACKUP_CLIPS[2].id }).map(clip => clip.title), [BACKUP_CLIPS[2].title]);
    assert.deepEqual(backupClips({ videoId: 'someone-elses-clip' }), []);
});
test('only an unreachable database counts as an outage', () => {
    for (const message of ['Service for this project is restricted due to the following violations: exceed_storage_size_quota.', 'TypeError: Failed to fetch', 'Load failed']) assert.ok(isServiceOutage(message), message);
    for (const message of ['permission denied for table videos', 'column videos.x does not exist', 'Invalid login credentials', '', undefined]) assert.ok(!isServiceOutage(message), String(message));
});
test('Arena opens with clips worth arguing about and loses none', () => {
    const clips = arenaFirst([...BACKUP_CLIPS]);
    const arguable = clip => ['Debate', 'Logic', 'Politics'].includes(clip.category);
    assert.equal(clips.length, BACKUP_CLIPS.length);
    assert.equal(clips.findIndex(clip => !arguable(clip)), clips.filter(arguable).length);
});
