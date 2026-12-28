import assert from 'node:assert/strict';
import test from 'node:test';
import { BACKUP_CLIPS, DATARIOT_PROFILE } from '../src/lib/feed/backupClips.ts';
import { clipsBy, offlineProfile } from '../src/lib/feed/offlineProfile.ts';

const member = (id, authorId = '') => ({ id, author: 'Ana', authorId, profileId: 'FirebaseUidAna', title: id });

test('every clip shown during the outage leads to its author', () => {
    assert.ok(BACKUP_CLIPS.every(clip => clip.profileId === DATARIOT_PROFILE));
    const profile = offlineProfile(DATARIOT_PROFILE, [member('1')]);
    assert.equal(profile.display_name, 'Datariot');
    assert.equal(profile.videos_count, BACKUP_CLIPS.length);
    assert.equal('followers_count' in profile, false, 'unknown numbers are left out');
});

test('members get their own clips, and unknown ids get no profile', () => {
    const members = [member('1'), member('2'), member('mine', 'me')];
    assert.deepEqual(clipsBy('FirebaseUidAna', members).map(clip => clip.id), ['1', '2']);
    assert.deepEqual(clipsBy('me', members).map(clip => clip.id), ['mine']);
    assert.equal(offlineProfile('nobody', members), null);
    assert.equal(offlineProfile('', members), null);
});
