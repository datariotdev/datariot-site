import type { Video } from '../supabase/hooks/useVideos';
import { DATARIOT_MEDIA_HOST } from '../utils/feed.ts';

const clip = (number: number, path: string, title: string, description: string, category: string, duration: number): Video => ({
    id: `da7a0000-0000-4000-8000-${String(number).padStart(12, '0')}`,
    videoUrl: `https://${DATARIOT_MEDIA_HOST}/videos/${path}.mp4`,
    thumbnailUrl: `https://${DATARIOT_MEDIA_HOST}/videos/${path}.jpg?v=2`,
    title, category, duration,
    description: path.startsWith('nasa/') ? `${description}\nFootage: NASA` : description,
    // No account and no numbers: profiles, likes and views live in the database that is offline.
    author: 'Datariot', authorId: '', likes: 0, comments: 0, saved: 0, views: 0, shares: 0,
    isLiked: false, isSaved: false, isFollowing: false,
});

/** A small selection from the feed (Datariot shorts and public-domain NASA films), kept outside the database so the feed still plays while the database is unavailable. */
export const BACKUP_CLIPS: readonly Video[] = [
    clip(7, 'nasa/moon-near-horizon', 'Why the Moon Looks Huge Near the Horizon', 'The size never changes. Your brain does the rest.', 'Education', 79),
    clip(24, 'nasa/flying-robots', 'Meet Honey, Bumble and Queen, the Space Station’s Flying Robots', 'Three free-flying helpers on board.', 'AI', 84),
    clip(39, 'nasa/olympics-2024', 'The Space Station Olympics, 2024', 'Sport in orbit.', 'Sport', 133),
    clip(8, 'nasa/black-hole', 'What Exactly Is a Black Hole?', 'What black holes are, in a minute and a half.', 'Education', 93),
    clip(27, 'nasa/space-food', 'What Do Astronauts Actually Eat in Space?', 'Dinner without gravity.', 'Lifestyle', 86),
    clip(38, 'nasa/artemis', 'Artemis I: The Most Powerful Rocket NASA Ever Launched', 'Launch night, in brief.', 'Viral', 152),
    clip(30, 'nasa/coral-game', 'NASA’s Video Game Where Players Map Real Coral Reefs', 'Playing helps to chart the reefs.', 'Gaming', 106),
    clip(35, 'nasa/first-flight', 'The First Flight on Another Planet', 'Ingenuity takes off on Mars.', 'Viral', 57),
    clip(9, 'nasa/zero-g-lab', 'How Do You Run a Lab Without Gravity?', 'Doing research where nothing stays put.', 'Engineering', 132),
    clip(31, 'nasa/space-workout', 'Two Hours a Day: How Astronauts Work Out in Space', 'Training when nothing weighs anything.', 'Lifestyle', 89),
    clip(10, 'nasa/sun-burn-out', 'Will the Sun Ever Burn Out?', 'What happens to our star in the end.', 'Education', 79),
    clip(2, 'datariot/cold-drop', 'Cold Drop', 'Fresh snow, a steep start and a long line down.', 'Sport', 12),
    clip(34, 'nasa/engine-fireplace', 'NASA’s Rocket Engine Fireplace', 'A cosy fire, rocket edition.', 'Viral', 60),
    clip(26, 'nasa/rover-drives', 'How a Rover Drives Itself on Mars', 'How Perseverance finds its own way.', 'AI', 100),
    clip(43, 'nasa/water-no-gravity', 'What Water Does When Gravity Is Gone', 'The properties of water, shown in orbit.', 'Education', 351),
    clip(11, 'nasa/uranus', 'The Only Time We Visited Uranus', 'One flyby, and what it told us.', 'Education', 109),
    clip(28, 'nasa/space-chili', 'Tasting the First Chili Peppers Grown in Space', 'A harvest on the space station.', 'Lifestyle', 110),
    clip(37, 'nasa/dart', 'NASA Crashed a Spacecraft Into an Asteroid, and It Worked', 'The DART mission, start to finish.', 'Viral', 107),
    clip(12, 'nasa/body-in-space', 'What Space Does to the Human Body', 'The risks astronauts prepare for.', 'Education', 89),
    clip(40, 'nasa/olympics-first', 'The First-Ever Space Olympics', 'Highlights from the station’s own games.', 'Sport', 58),
    clip(13, 'nasa/fresh-water', 'How Satellites Track Earth’s Fresh Water', 'Measuring water from orbit.', 'Engineering', 216),
    clip(29, 'nasa/missing-tomatoes', 'The Tomatoes That Went Missing in Space for a Year', 'A small space station mystery.', 'Viral', 118),
    clip(14, 'nasa/star-stuff', 'You Really Are Made of Star Stuff', 'Where the elements in your body came from.', 'Education', 94),
    clip(32, 'nasa/daily-life', 'Sleep, Toilet, Shampoo: Daily Life on the Space Station', 'The everyday questions, answered.', 'Lifestyle', 190),
    clip(25, 'nasa/robot-sock', 'A Flying Robot Tracks Down a Sock Blocking an Air Vent', 'A test of robots looking after a spacecraft.', 'AI', 66),
    clip(1, 'animated-shorts/Datariot-The-Address-Machine', 'The Address Machine', 'How DNS turns a domain name into the number computers use.', 'Engineering', 17),
    clip(36, 'nasa/mars-sound', 'This Is What a Helicopter Sounds Like on Mars', 'Ingenuity, with the sound on.', 'Viral', 165),
    clip(15, 'nasa/quakes-on-planets', 'Are There Earthquakes on Other Planets?', 'Shaking ground beyond Earth.', 'Education', 103),
    clip(33, 'nasa/thanksgiving', 'Thanksgiving Dinner 400 km Above Earth', 'A holiday message from orbit.', 'Lifestyle', 81),
    clip(16, 'nasa/space-gardening', 'Gardening Without Gravity', 'Growing plants on the space station.', 'Engineering', 268),
    clip(42, 'nasa/never-falls', 'Why the Space Station Never Falls Down', 'Centripetal force, shown in orbit.', 'Education', 200),
    clip(17, 'nasa/how-big-is-space', 'How Big Is Space?', 'A sense of scale.', 'Education', 96),
    clip(4, 'datariot/dirt-line', 'Dirt Line', 'A forest trail from the handlebars.', 'Sport', 12),
    clip(41, 'nasa/weigh-nothing', 'How Do You Weigh Yourself When You Weigh Nothing?', 'Momentum and impulse, shown in orbit.', 'Education', 306),
    clip(18, 'nasa/arctic-lakes', 'Why Arctic Lakes Are Bubbling', 'What is rising from under the ice.', 'Education', 99),
    clip(46, 'nasa/gyroscopes', 'How the Space Station Stays Pointed the Right Way', 'Gyroscopic stabilization, shown in orbit.', 'Education', 392),
    clip(19, 'nasa/where-space-begins', 'Where Does Space Begin?', 'The edge is less obvious than it sounds.', 'Education', 90),
    clip(3, 'animated-shorts/Datariot-The-Thirsty-Seed', 'The Thirsty Seed', 'How water behaves around a plant without gravity.', 'Education', 17),
    clip(44, 'nasa/inner-ear', 'How Your Inner Ear Gets Lost in Space', 'The vestibular system without gravity.', 'Education', 365),
    clip(20, 'nasa/eyesight-in-space', 'Why Astronauts’ Eyesight Changes in Space', 'An unexpected effect of long missions.', 'Education', 250),
    clip(6, 'datariot/short-walk', 'A Short Walk', 'A nice day, a walk and a few ideas along the way.', 'Lifestyle', 20),
    clip(45, 'nasa/friction', 'Shooting Stars and the Science of Friction', 'What friction does, from orbit to the sky.', 'Education', 297),
    clip(21, 'nasa/arctic-wildfires', 'Why Arctic Wildfires Matter to Everyone', 'Fires in the north, effects everywhere.', 'Education', 172),
    clip(5, 'animated-shorts/Datariot-The-Signal-Duet', 'The Signal Duet', 'How a phone sends music to a speaker over Bluetooth.', 'Engineering', 18),
    clip(47, 'nasa/space-teeth', 'Brushing Your Teeth in Space, With Chemistry', 'The chemistry in a daily routine.', 'Education', 495),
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
