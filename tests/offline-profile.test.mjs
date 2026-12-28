import assert from 'node:assert/strict';
import test from 'node:test';
import { BACKUP_CLIPS, CHANNELS } from '../src/lib/feed/backupClips.ts';
import { clipsBy, offlineProfile } from '../src/lib/feed/offlineProfile.ts';

const member = (id, authorId = '') => ({ id, author: 'Ana', authorId, profileId: 'FirebaseUidAna', title: id });

test('every clip shown during the outage leads to its author', () => {
    // The clips each channel owns in the main database; the names must not change when it is back.
    const numbers = id => BACKUP_CLIPS.filter(clip => clip.profileId === id).map(clip => Number(clip.id.slice(-12))).filter(n => n < 148).sort((a, b) => a - b);
    assert.deepEqual(numbers(CHANNELS.science.id), [1, 3, 5, 9, 13, 16, 24, 25, 26, 95, 128, 129, 130, 131, 139, 140, 141]);
    assert.deepEqual(numbers(CHANNELS.world.id), [2, 4, 6, 122, 123, 124, 125, 126, 127, 142, 143, 144, 145, 146, 147]);
    assert.deepEqual(numbers(CHANNELS.animation.id), Array.from({ length: 16 }, (_, i) => 96 + i));
    assert.deepEqual(numbers(CHANNELS.games.id), [30, 79, 80, 81, 82, 83]);
    assert.equal(numbers(CHANNELS.space.id).length, 49);
    const profile = offlineProfile(CHANNELS.space.id, [member('1')]);
    assert.equal(profile.display_name, 'Datariot Space');
    assert.equal(profile.username, 'datariot_space');
    assert.equal('followers_count' in profile, false, 'unknown numbers are left out');
});

test('members get their own clips, and unknown ids get no profile', () => {
    const members = [member('1'), member('2'), member('mine', 'me')];
    assert.deepEqual(clipsBy('FirebaseUidAna', members).map(clip => clip.id), ['1', '2']);
    assert.deepEqual(clipsBy('me', members).map(clip => clip.id), ['mine']);
    assert.equal(offlineProfile('nobody', members), null);
    assert.equal(offlineProfile('', members), null);
});
