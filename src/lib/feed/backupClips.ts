import type { Video } from '../supabase/hooks/useVideos';
import { DATARIOT_MEDIA_HOST } from '../utils/feed.ts';

const clip = (number: number, path: string, title: string, description: string, category: string, duration: number): Video => ({
    id: `da7a0000-0000-4000-8000-${String(number).padStart(12, '0')}`,
    videoUrl: `https://${DATARIOT_MEDIA_HOST}/videos/${path}.mp4`,
    thumbnailUrl: `https://${DATARIOT_MEDIA_HOST}/videos/${path}.jpg`,
    title, category, duration,
    description: path.startsWith('nasa/') ? `${description}\nFootage: NASA` : description,
    // No account and no numbers: profiles, likes and views live in the database that is offline.
    author: 'Datariot', authorId: '', likes: 0, comments: 0, saved: 0, views: 0, shares: 0,
    isLiked: false, isSaved: false, isFollowing: false,
});

/** A small selection from the feed (Datariot shorts and public-domain NASA films), kept outside the database so the feed still plays while the database is unavailable. */
export const BACKUP_CLIPS: readonly Video[] = [
    clip(7, 'nasa/moon-near-horizon', 'Why the Moon Looks Huge Near the Horizon', 'The size never changes. Your brain does the rest.', 'Education', 79),
    clip(1, 'animated-shorts/Datariot-The-Address-Machine', 'The Address Machine', 'How DNS turns a domain name into the number computers use.', 'Engineering', 17),
    clip(8, 'nasa/black-hole', 'What Exactly Is a Black Hole?', 'What black holes are, in a minute and a half.', 'Education', 93),
    clip(2, 'datariot/cold-drop', 'Cold Drop', 'Fresh snow, a steep start and a long line down.', 'Sport', 12),
    clip(9, 'nasa/zero-g-lab', 'How Do You Run a Lab Without Gravity?', 'Doing research where nothing stays put.', 'Engineering', 132),
    clip(10, 'nasa/sun-burn-out', 'Will the Sun Ever Burn Out?', 'What happens to our star in the end.', 'Education', 79),
    clip(3, 'animated-shorts/Datariot-The-Thirsty-Seed', 'The Thirsty Seed', 'How water behaves around a plant without gravity.', 'Education', 17),
    clip(11, 'nasa/uranus', 'The Only Time We Visited Uranus', 'One flyby, and what it told us.', 'Education', 109),
    clip(12, 'nasa/body-in-space', 'What Space Does to the Human Body', 'The risks astronauts prepare for.', 'Education', 89),
    clip(4, 'datariot/dirt-line', 'Dirt Line', 'A forest trail from the handlebars.', 'Sport', 12),
    clip(13, 'nasa/fresh-water', 'How Satellites Track Earth’s Fresh Water', 'Measuring water from orbit.', 'Engineering', 216),
    clip(14, 'nasa/star-stuff', 'You Really Are Made of Star Stuff', 'Where the elements in your body came from.', 'Education', 94),
    clip(5, 'animated-shorts/Datariot-The-Signal-Duet', 'The Signal Duet', 'How a phone sends music to a speaker over Bluetooth.', 'Engineering', 18),
    clip(15, 'nasa/quakes-on-planets', 'Are There Earthquakes on Other Planets?', 'Shaking ground beyond Earth.', 'Education', 103),
    clip(16, 'nasa/space-gardening', 'Gardening Without Gravity', 'Growing plants on the space station.', 'Engineering', 268),
    clip(17, 'nasa/how-big-is-space', 'How Big Is Space?', 'A sense of scale.', 'Education', 96),
    clip(18, 'nasa/arctic-lakes', 'Why Arctic Lakes Are Bubbling', 'What is rising from under the ice.', 'Education', 99),
    clip(6, 'datariot/short-walk', 'A Short Walk', 'A nice day, a walk and a few ideas along the way.', 'Lifestyle', 20),
    clip(19, 'nasa/where-space-begins', 'Where Does Space Begin?', 'The edge is less obvious than it sounds.', 'Education', 90),
    clip(20, 'nasa/eyesight-in-space', 'Why Astronauts’ Eyesight Changes in Space', 'An unexpected effect of long missions.', 'Education', 250),
    clip(21, 'nasa/arctic-wildfires', 'Why Arctic Wildfires Matter to Everyone', 'Fires in the north, effects everywhere.', 'Education', 172),
    clip(22, 'nasa/photosynthesis', 'Photosynthesis, Explained From Orbit', 'A lesson from the space station.', 'Education', 267),
    clip(23, 'nasa/life-on-earth', 'How Did Life Begin on Earth?', 'What scientists know, and what they are still looking for.', 'Education', 102),
];

/** True when the database itself cannot be reached. Errors about a single request stay visible as errors. */
export function isServiceOutage(message: unknown): boolean {
    return typeof message === 'string'
        && /service for this project is restricted|failed to fetch|networkerror|network request failed|load failed|bad gateway|service unavailable|gateway time-?out/i.test(message);
}

export function backupClips({ category, search, videoId }: { category?: string | null; search?: string; videoId?: string }): Video[] {
    const term = (search || '').trim().replace(/^#/, '').toLowerCase();
    return BACKUP_CLIPS.filter(item => (!videoId || item.id === videoId)
        && (!category || item.category === category)
        && (!term || `${item.title} ${item.description} ${item.category}`.toLowerCase().includes(term)));
}
