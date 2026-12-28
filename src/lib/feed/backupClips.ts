import type { Video } from '../supabase/hooks/useVideos';
import { DATARIOT_MEDIA_HOST } from '../utils/feed.ts';

/** Datariot's own accounts in the main database. Each clip belongs to one of the channels, by topic. */
const channel = (number: number, name: string) => ({ id: `da7ac4a0-0000-4000-8000-${String(number).padStart(12, '0')}`, username: `datariot_${name.toLowerCase()}`, name: `Datariot ${name}` });
export const CHANNELS = {
    space: channel(1, 'Space'), science: channel(2, 'Science'), world: channel(3, 'World'), animation: channel(4, 'Animation'), games: channel(5, 'Games'),
} as const;
export const OWN_PROFILES: ReadonlySet<string> = new Set(['c3ed2759-a8f3-4047-a612-ca0ef95ee2c3', ...Object.values(CHANNELS).map(({ id }) => id)]);

const channelOf = (category: string, description: string) => category === 'E-sports' || category === 'Gaming' ? CHANNELS.games
    : /blender/i.test(description) ? CHANNELS.animation
        : category === 'Engineering' || category === 'AI' ? CHANNELS.science
            : /nasa/i.test(description) ? CHANNELS.space
                : ['Logic', 'Debate', 'Education'].includes(category) ? CHANNELS.science : CHANNELS.world;

const clip = (number: number, path: string, title: string, description: string, category: string, duration: number, credit = path.startsWith('nasa/') ? 'Footage: NASA' : '', owner = channelOf(category, `${description}\n${credit}`)): Video => {
    const about = credit ? `${description}\n${credit}` : description;
    return {
        id: `da7a0000-0000-4000-8000-${String(number).padStart(12, '0')}`,
        videoUrl: `https://${DATARIOT_MEDIA_HOST}/videos/${path}.mp4`,
        thumbnailUrl: `https://${DATARIOT_MEDIA_HOST}/videos/${path}.jpg?v=2`,
        title, category, duration,
        description: about,
        // No account and no numbers: profiles, likes and views live in the database that is offline.
        author: owner.name, authorId: '', profileId: owner.id, likes: 0, comments: 0, saved: 0, views: 0, shares: 0,
        isLiked: false, isSaved: false, isFollowing: false,
    };
};

/** A small selection from the feed (Datariot shorts, NASA films, open animated films and public-domain news), kept outside the database so the feed still plays while the database is unavailable. */
export const BACKUP_CLIPS: readonly Video[] = [
    clip(148, 'info/comet-crash', 'The Day a Comet Hit Jupiter', 'July 1994: telescopes around the world watch the pieces of Shoemaker-Levy 9 strike the planet.', 'Viral', 239, 'Footage: NASA', CHANNELS.space),
    clip(7, 'nasa/moon-near-horizon', 'Why the Moon Looks Huge Near the Horizon', 'The size never changes. Your brain does the rest.', 'Education', 79),
    clip(149, 'info/swim-robots', 'NASA’s Swimming Robots Practise in a Pool', 'They are being tested to look for life in the oceans of icy moons.', 'AI', 59, 'Footage: NASA', CHANNELS.science),
    clip(96, 'archive/llama-road', 'A Llama Tries to Cross the Road', 'How hard can it be? Caminandes, episode 1.', 'Comedy', 90, 'Caminandes by Pablo Vazquez, Blender Foundation, CC BY 3.0, studio.blender.org'),
    clip(150, 'info/volcano-clouds', 'How Volcanoes Change the Clouds Above Them', 'What an eruption does to the sky, explained by a NASA scientist.', 'Education', 86, 'Footage: NASA', CHANNELS.world),
    clip(38, 'nasa/artemis', 'Artemis I: The Most Powerful Rocket NASA Ever Launched', 'Launch night, in brief.', 'Viral', 152),
    clip(151, 'info/tears-1', 'Tears of Steel, Part 1: The Break-Up That Doomed Amsterdam', 'A bad goodbye on a bridge, and forty years later the robots have not forgotten.', 'Viral', 253, 'Excerpt from “Tears of Steel”, Blender Foundation, CC BY 3.0, mango.blender.org', CHANNELS.animation),
    clip(79, 'archive/xonotic', 'Xonotic: Three Minutes of Arena Shooter Speed', 'Gameplay from the free, open-source shooter.', 'E-sports', 183, 'Video: Drummyfish, Xonotic developers, GPLv3, via Wikimedia Commons'),
    clip(152, 'info/castle-1', 'A Castle Village Built Block by Block', 'A walk through a fan-built world in the open-source game Minetest.', 'Gaming', 146, 'Excerpt from “A Tour of Castle Village in Minetest” by Chris Were, CC BY 4.0, via Internet Archive', CHANNELS.games),
    clip(122, 'archive/tear-down-wall', '“Tear Down This Wall”: Reagan in Berlin, 1987', 'The most famous line of the Cold War, at the Brandenburg Gate.', 'Politics', 64, 'Footage: White House Television Office, public domain'),
    clip(153, 'info/lightning', 'The Strange Lightning That Strikes Upwards', 'Colourful flashes above thunderstorms, watched from the space station.', 'Viral', 272, 'Footage: NASA', CHANNELS.world),
    clip(24, 'nasa/flying-robots', 'Meet Honey, Bumble and Queen, the Space Station’s Flying Robots', 'Three free-flying helpers on board.', 'AI', 84),
    clip(154, 'info/water-recycle', 'How the Space Station Recycles 98% of Its Water', 'Breath, sweat and urine, collected in the US segment and cleaned for reuse.', 'Engineering', 95, 'Footage: NASA', CHANNELS.science),
    clip(39, 'nasa/olympics-2024', 'The Space Station Olympics, 2024', 'Sport in orbit.', 'Sport', 133),
    clip(155, 'info/europa-life', 'Could Something Live on Europa?', 'Why Jupiter’s icy moon is one of the best places to look.', 'Debate', 96, 'Footage: NASA', CHANNELS.space),
    clip(95, 'archive/chess-kids', 'How Chess Teaches Children to Think', 'A chess academy on planning, patience and problem-solving.', 'Logic', 161, 'Footage: Voice of America, public domain'),
    clip(156, 'info/senegal', 'Senegal Says Goodbye to Its Painted Buses', 'The “cars rapides” of Dakar, a national icon, head for retirement. News from 2016.', 'Lifestyle', 110, 'Video: Voice of America, public domain', CHANNELS.world),
    clip(27, 'nasa/space-food', 'What Do Astronauts Actually Eat in Space?', 'Dinner without gravity.', 'Lifestyle', 86),
    clip(157, 'info/organ-chips', 'Tiny Human Organs, Grown on a Chip and Sent to Space', 'Why scientists test living tissue in orbit.', 'Engineering', 246, 'Footage: NASA', CHANNELS.science),
    clip(111, 'archive/glass-half', 'Two Art Critics Cannot Agree on Anything', 'A gallery, two experts and zero common ground. The short “Glass Half”.', 'Debate', 193, '“Glass Half”, Blender Foundation, CC BY 3.0, studio.blender.org'),
    clip(158, 'info/moon-phases', 'Why the Moon Changes Shape, Shown With a Lamp and a Ball', 'A demonstration you can repeat at home.', 'Logic', 261, 'Footage: NASA', CHANNELS.space),
    clip(30, 'nasa/coral-game', 'NASA’s Video Game Where Players Map Real Coral Reefs', 'Playing helps to chart the reefs.', 'Gaming', 106),
    clip(159, 'info/cosmos-2', 'Cosmos Laundromat: A Lonely Sheep and a Very Strange Salesman', 'He sets a timer. Then the sky opens.', 'Viral', 260, 'Excerpt from “Cosmos Laundromat”, Blender Foundation, CC BY 4.0, studio.blender.org', CHANNELS.animation),
    clip(9, 'nasa/zero-g-lab', 'How Do You Run a Lab Without Gravity?', 'Doing research where nothing stays put.', 'Engineering', 132),
    clip(160, 'info/ozone', 'What Happened to the Hole in the Ozone Layer?', 'The environmental problem the world agreed to fix.', 'Education', 103, 'Footage: NASA', CHANNELS.world),
    clip(8, 'nasa/black-hole', 'What Exactly Is a Black Hole?', 'What black holes are, in a minute and a half.', 'Education', 93),
    clip(161, 'info/family-cars', 'Would You Let Your Family Test a Self-Driving Car?', 'Families try Volvo’s automated cars on real roads. News from 2017.', 'AI', 140, 'Video: Voice of America, public domain', CHANNELS.science),
    clip(97, 'archive/llama-fence', 'Llama vs Electric Fence', 'The grass is greener on the other side. Caminandes, episode 2.', 'Comedy', 146, 'Caminandes by Pablo Vazquez, Blender Foundation, CC BY 3.0, studio.blender.org'),
    clip(162, 'info/neptune', 'Neptune: The Planet You Cannot See With the Naked Eye', 'What we know about the windy blue world at the edge of the solar system.', 'Education', 195, 'Footage: NASA', CHANNELS.space),
    clip(34, 'nasa/engine-fireplace', 'NASA’s Rocket Engine Fireplace', 'A cosy fire, rocket edition.', 'Viral', 60),
    clip(163, 'info/helium-cold', 'How Do You Cool a Telescope With Helium?', 'The trick that keeps the James Webb Space Telescope cold enough to see.', 'Engineering', 200, 'Footage: NASA', CHANNELS.science),
    clip(31, 'nasa/space-workout', 'Two Hours a Day: How Astronauts Work Out in Space', 'Training when nothing weighs anything.', 'Lifestyle', 89),
    clip(164, 'info/food-climate', 'Will Climate Change Shrink Our Food Supply?', 'A NASA climate scientist takes the question.', 'Debate', 114, 'Footage: NASA', CHANNELS.world),
    clip(10, 'nasa/sun-burn-out', 'Will the Sun Ever Burn Out?', 'What happens to our star in the end.', 'Education', 79),
    clip(165, 'info/tears-2', 'Tears of Steel, Part 2: One Last Try at an Apology', 'The team rebuilds a memory to stop the machines.', 'Viral', 318, 'Excerpt from “Tears of Steel”, Blender Foundation, CC BY 3.0, mango.blender.org', CHANNELS.animation),
    clip(13, 'nasa/fresh-water', 'How Satellites Track Earth’s Fresh Water', 'Measuring water from orbit.', 'Engineering', 216),
    clip(166, 'info/moon-rocks', 'Where Are the Moon Rocks Now?', 'Inside the lab that looks after them.', 'Education', 70, 'Footage: NASA', CHANNELS.space),
    clip(123, 'archive/mlk-day', 'Reagan Signs Martin Luther King Day Into Law, 1983', 'From the Rose Garden speech at the signing.', 'Politics', 147, 'Footage: White House Television Office, public domain'),
    clip(167, 'info/five-senses', 'What Happens to Your Five Senses in Space?', 'Sight, sound, smell, taste and touch without gravity.', 'Lifestyle', 255, 'Footage: NASA', CHANNELS.science),
    clip(26, 'nasa/rover-drives', 'How a Rover Drives Itself on Mars', 'How Perseverance finds its own way.', 'AI', 100),
    clip(168, 'info/sea-level', 'Why Is the Sea Level Rising?', 'A minute and a half on ice, heat and the oceans.', 'Education', 98, 'Footage: NASA', CHANNELS.world),
    clip(43, 'nasa/water-no-gravity', 'What Water Does When Gravity Is Gone', 'The properties of water, shown in orbit.', 'Education', 351),
    clip(169, 'info/castle-2', 'Inside the Castle Village After Dark', 'Lanterns, gardens and hidden rooms in the open-source game Minetest.', 'Gaming', 148, 'Excerpt from “A Tour of Castle Village in Minetest” by Chris Were, CC BY 4.0, via Internet Archive', CHANNELS.games),
    clip(98, 'archive/llama-penguin', 'Llama vs Penguin: The Last Berries', 'Winter, one bush and two hungry rivals. Caminandes, episode 3.', 'Comedy', 150, 'Caminandes by Pablo Vazquez, Blender Foundation, CC BY 3.0, studio.blender.org'),
    clip(170, 'info/venus-hot', 'Why Is Venus So Hot?', 'Being closer to the Sun is only half of the story.', 'Education', 79, 'Footage: NASA', CHANNELS.space),
    clip(2, 'datariot/cold-drop', 'Cold Drop', 'Fresh snow, a steep start and a long line down.', 'Sport', 12),
    clip(171, 'info/wind-tunnels', 'The Engineers Who Make Wind for a Living', 'Inside NASA’s wind tunnels, where aircraft are tested before they fly.', 'Engineering', 324, 'Footage: NASA', CHANNELS.science),
    clip(112, 'archive/flat-earth', 'How Do We Know the Earth Isn’t Flat?', 'Ships, shadows and stars: the evidence, step by step.', 'Logic', 114, 'Footage: NASA'),
    clip(172, 'info/stars-life', 'How a Star Can Fake a Sign of Alien Life', 'Starlight changes a planet’s air, and that can fool our telescopes.', 'Logic', 103, 'Footage: NASA', CHANNELS.space),
    clip(11, 'nasa/uranus', 'The Only Time We Visited Uranus', 'One flyby, and what it told us.', 'Education', 109),
    clip(173, 'info/laser-forests', 'Weighing the World’s Forests With a Laser', 'From orbit, light measures how tall and dense the trees are.', 'Education', 223, 'Footage: NASA', CHANNELS.world),
    clip(117, 'archive/aliens', 'Do Aliens Exist? A NASA Scientist Answers', 'No proof so far. That is not the same as no.', 'Debate', 93, 'Footage: NASA'),
    clip(174, 'info/angular', 'What a Yo-Yo in Orbit Teaches You About Momentum', 'Angular momentum, demonstrated on the space station.', 'Logic', 278, 'Footage: NASA', CHANNELS.science),
    clip(37, 'nasa/dart', 'NASA Crashed a Spacecraft Into an Asteroid, and It Worked', 'The DART mission, start to finish.', 'Viral', 107),
    clip(175, 'info/planet-names', 'How Do Planets Get Their Names?', 'From Roman gods to the committee that decides today.', 'Education', 106, 'Footage: NASA', CHANNELS.space),
    clip(80, 'archive/tuxkart-race', 'SuperTuxKart Grand Prix: Rockets on the Straight', 'Online racing in the open-source kart game.', 'E-sports', 150, 'Excerpt from a video by kimden STK, CC BY 3.0, via Wikimedia Commons'),
    clip(176, 'info/space-cement', 'Why Astronauts Mix Cement in Space', 'Without gravity it hardens differently, and that is useful on Earth.', 'Engineering', 255, 'Footage: NASA', CHANNELS.science),
    clip(12, 'nasa/body-in-space', 'What Space Does to the Human Body', 'The risks astronauts prepare for.', 'Education', 89),
    clip(177, 'info/solar-wind', 'The Wind That Blows From the Sun', 'It never stops, and it reaches far beyond the planets.', 'Education', 225, 'Footage: NASA', CHANNELS.space),
    clip(32, 'nasa/daily-life', 'Sleep, Toilet, Shampoo: Daily Life on the Space Station', 'The everyday questions, answered.', 'Lifestyle', 190),
    clip(178, 'info/station-microbes', 'Who Else Lives on the Space Station?', 'Mice, fruit flies and microbes, all of them part of the science.', 'Education', 286, 'Footage: NASA', CHANNELS.science),
    clip(99, 'archive/wing-it', 'A Cat, a Dog and One Very Bad Spaceship', 'The launch does not go to plan. The animated short “Wing It!”.', 'Comedy', 238, '“Wing It!”, Blender Foundation, CC BY 4.0, studio.blender.org'),
    clip(179, 'info/heat-transfer', 'How Heat Moves, Explained Inside the Space Station', 'From spacesuits to ocean currents.', 'Education', 257, 'Footage: NASA', CHANNELS.science),
    clip(1, 'animated-shorts/Datariot-The-Address-Machine', 'The Address Machine', 'How DNS turns a domain name into the number computers use.', 'Engineering', 17),
    clip(180, 'info/plant-scientist', 'The Scientist Who Grows Salad for Astronauts', 'Fresh greens for the way to Mars, and why packed food is not enough.', 'Lifestyle', 320, 'Footage: NASA', CHANNELS.science),
    clip(14, 'nasa/star-stuff', 'You Really Are Made of Star Stuff', 'Where the elements in your body came from.', 'Education', 94),
    clip(124, 'archive/obama-sotu', 'Obama on Why America Should Not Rebuild the World', 'From his last State of the Union address, 2016.', 'Politics', 128, 'Video: U.S. Department of State'),
    clip(25, 'nasa/robot-sock', 'A Flying Robot Tracks Down a Sock Blocking an Air Vent', 'A test of robots looking after a spacecraft.', 'AI', 66),
    clip(29, 'nasa/missing-tomatoes', 'The Tomatoes That Went Missing in Space for a Year', 'A small space station mystery.', 'Viral', 118),
    clip(15, 'nasa/quakes-on-planets', 'Are There Earthquakes on Other Planets?', 'Shaking ground beyond Earth.', 'Education', 103),
    clip(100, 'archive/coffee-run', 'Coffee Run: A Whole Life Before the First Sip', 'One caffeine rush through everything that got you here.', 'Comedy', 185, '“Coffee Run”, Blender Foundation, CC BY 4.0, studio.blender.org'),
    clip(33, 'nasa/thanksgiving', 'Thanksgiving Dinner 400 km Above Earth', 'A holiday message from orbit.', 'Lifestyle', 81),
    clip(40, 'nasa/olympics-first', 'The First-Ever Space Olympics', 'Highlights from the station’s own games.', 'Sport', 58),
    clip(42, 'nasa/never-falls', 'Why the Space Station Never Falls Down', 'Centripetal force, shown in orbit.', 'Education', 200),
    clip(113, 'archive/day-moon', 'Why Can You See the Moon During the Day?', 'It makes sense once you know where to look.', 'Logic', 86, 'Footage: NASA'),
    clip(118, 'archive/mars-life', 'Is There Life on Mars?', 'What we have found, and what we have not.', 'Debate', 66, 'Footage: NASA'),
    clip(16, 'nasa/space-gardening', 'Gardening Without Gravity', 'Growing plants on the space station.', 'Engineering', 268),
    clip(17, 'nasa/how-big-is-space', 'How Big Is Space?', 'A sense of scale.', 'Education', 96),
    clip(125, 'archive/arab-spring', 'Obama at the UN on the Arab Spring, 2012', 'Two minutes from his General Assembly speech.', 'Politics', 122, 'Video: U.S. Department of State'),
    clip(36, 'nasa/mars-sound', 'This Is What a Helicopter Sounds Like on Mars', 'Ingenuity, with the sound on.', 'Viral', 165),
    clip(81, 'archive/tuxkart-night', 'SuperTuxKart Grand Prix: The Night Race', 'Online racing in the open-source kart game.', 'E-sports', 140, 'Excerpt from a video by kimden STK, CC BY 3.0, via Wikimedia Commons'),
    clip(41, 'nasa/weigh-nothing', 'How Do You Weigh Yourself When You Weigh Nothing?', 'Momentum and impulse, shown in orbit.', 'Education', 306),
    clip(101, 'archive/agent-327', 'Agent 327 Walks Into the Wrong Barbershop', 'A secret agent, a suspicious barber and a very close shave.', 'Comedy', 232, '“Agent 327: Operation Barbershop”, Blender Foundation, CC BY-ND 4.0, studio.blender.org'),
    clip(128, 'archive/robot-truck', 'The First Self-Driving Truck Hits a Real Highway', 'A driver in the seat, hands off the wheel. News from 2015.', 'AI', 116, 'Video: Voice of America'),
    clip(6, 'datariot/short-walk', 'A Short Walk', 'A nice day, a walk and a few ideas along the way.', 'Lifestyle', 20),
    clip(18, 'nasa/arctic-lakes', 'Why Arctic Lakes Are Bubbling', 'What is rising from under the ice.', 'Education', 99),
    clip(102, 'archive/bunny-1', 'Big Buck Bunny, Part 1: Do Not Touch His Butterflies', 'The biggest, kindest rabbit in the forest meets three bullies.', 'Comedy', 189, 'Excerpt from “Big Buck Bunny”, (c) 2008 Blender Foundation, CC BY 3.0, www.bigbuckbunny.org'),
    clip(108, 'archive/hero', 'Hero: A Whole Cartoon Drawn Inside 3D Software', 'A hand-drawn action short, and how it was made in the credits.', 'Viral', 237, '“Hero”, Blender Foundation, CC BY 4.0, studio.blender.org'),
    clip(5, 'animated-shorts/Datariot-The-Signal-Duet', 'The Signal Duet', 'How a phone sends music to a speaker over Bluetooth.', 'Engineering', 18),
    clip(46, 'nasa/gyroscopes', 'How the Space Station Stays Pointed the Right Way', 'Gyroscopic stabilization, shown in orbit.', 'Education', 392),
    clip(126, 'archive/saudi-drive', 'Saudi Women Get Ready to Drive, 2018', 'The last weeks before the ban ended.', 'Politics', 122, 'Video: Voice of America'),
    clip(4, 'datariot/dirt-line', 'Dirt Line', 'A forest trail from the handlebars.', 'Sport', 12),
    clip(114, 'archive/lagrange', 'The Five Points in Space Where Things Stay Put', 'What Lagrange points are, and who parks there.', 'Logic', 103, 'Footage: NASA'),
    clip(119, 'archive/climate-warming', 'Is Climate Change the Same as Global Warming?', 'Two terms people mix up in every argument.', 'Debate', 77, 'Footage: NASA'),
    clip(19, 'nasa/where-space-begins', 'Where Does Space Begin?', 'The edge is less obvious than it sounds.', 'Education', 90),
    clip(110, 'archive/spring', 'Spring: A Shepherd Girl Wakes Up the Season', 'A quiet fantasy short about the end of winter.', 'Lifestyle', 464, '“Spring”, Blender Foundation, CC BY 4.0, studio.blender.org'),
    clip(129, 'archive/robot-mirror', 'The Robot That Copies Your Every Move', 'Toyota’s humanoid mirrors the person controlling it. News from 2017.', 'AI', 82, 'Video: Voice of America'),
    clip(103, 'archive/bunny-2', 'Big Buck Bunny, Part 2: The Bunny Has a Plan', 'Sharp sticks, vines and a lot of patience.', 'Comedy', 145, 'Excerpt from “Big Buck Bunny”, (c) 2008 Blender Foundation, CC BY 3.0, www.bigbuckbunny.org'),
    clip(3, 'animated-shorts/Datariot-The-Thirsty-Seed', 'The Thirsty Seed', 'How water behaves around a plant without gravity.', 'Education', 17),
    clip(109, 'archive/charge', 'Charge: An Old Man, a Robot and the Last Battery', 'A dark science-fiction short made with free software.', 'Viral', 263, '“Charge”, Blender Foundation, CC BY 4.0, studio.blender.org'),
    clip(82, 'archive/tuxkart-corners', 'SuperTuxKart Grand Prix: Mountain Corners', 'Online racing in the open-source kart game.', 'E-sports', 140, 'Excerpt from a video by kimden STK, CC BY 3.0, via Wikimedia Commons'),
    clip(139, 'archive/dead-satellites', 'What Happens to Old Satellites?', 'Burn, drift or get repaired.', 'Engineering', 88, 'Footage: NASA'),
    clip(44, 'nasa/inner-ear', 'How Your Inner Ear Gets Lost in Space', 'The vestibular system without gravity.', 'Education', 365),
    clip(127, 'archive/inauguration-2017', 'Trump Leaves the Capitol After Being Sworn In, 2017', 'The motorcade forms up on inauguration day.', 'Politics', 77, 'Video: Voice of America'),
    clip(104, 'archive/bunny-3', 'Big Buck Bunny, Part 3: Revenge', 'Three bullies walk into a forest full of traps.', 'Comedy', 155, 'Excerpt from “Big Buck Bunny”, (c) 2008 Blender Foundation, CC BY 3.0, www.bigbuckbunny.org'),
    clip(138, 'archive/northern-lights', 'How to See the Northern Lights', 'When to go, where to look and what to hope for.', 'Lifestyle', 103, 'Footage: NASA'),
    clip(20, 'nasa/eyesight-in-space', 'Why Astronauts’ Eyesight Changes in Space', 'An unexpected effect of long missions.', 'Education', 250),
    clip(142, 'archive/formula-e', 'Will Racing Go Fully Electric?', 'Inside Formula E. News from 2017.', 'Sport', 135, 'Video: Voice of America'),
    clip(115, 'archive/found-life', 'What Would It Take to Say We Found Life?', 'How scientists decide that evidence is good enough.', 'Logic', 207, 'Footage: NASA'),
    clip(120, 'archive/asteroid-hit', 'Will an Asteroid Ever Hit Earth?', 'An asteroid expert on what is really out there.', 'Debate', 54, 'Footage: NASA'),
    clip(45, 'nasa/friction', 'Shooting Stars and the Science of Friction', 'What friction does, from orbit to the sky.', 'Education', 297),
    clip(132, 'archive/mars-selfie', 'How a Rover Takes a Selfie on Mars', 'One arm, one camera and dozens of pictures.', 'Viral', 133, 'Footage: NASA'),
    clip(130, 'archive/robot-pizza', 'Would You Take Pizza From a Car With No Driver?', 'A driverless delivery test in Michigan. News from 2017.', 'AI', 64, 'Video: Voice of America'),
    clip(105, 'archive/sprite-1', 'Sprite Fright, Part 1: Teenagers vs the Forest', 'A rowdy school trip meets some very cute mushroom creatures.', 'Comedy', 198, 'Excerpt from “Sprite Fright”, Blender Foundation, CC BY 4.0, studio.blender.org'),
    clip(21, 'nasa/arctic-wildfires', 'Why Arctic Wildfires Matter to Everyone', 'Fires in the north, effects everywhere.', 'Education', 172),
    clip(140, 'archive/spacecraft-brakes', 'How Do You Slow Down a Spacecraft?', 'Brakes for something moving faster than a bullet.', 'Engineering', 108, 'Footage: NASA'),
    clip(146, 'archive/reagan-newyear', 'Reagan’s New Year Message to the Soviet People, 1988', 'For one evening, an American president spoke on Soviet TV.', 'Politics', 127, 'Footage: U.S. Information Agency, public domain'),
    clip(144, 'archive/rv-life', 'Living on Wheels: Inside America’s RV Life', 'What a house with an engine looks like. News from 2018.', 'Lifestyle', 163, 'Video: Voice of America'),
    clip(47, 'nasa/space-teeth', 'Brushing Your Teeth in Space, With Chemistry', 'The chemistry in a daily routine.', 'Education', 495),
    clip(133, 'archive/mars-touchdown', 'Real Video of a Rover Landing on Mars', 'Cameras on board filmed the whole descent.', 'Viral', 205, 'Footage: NASA'),
    clip(83, 'archive/supertux-ice', 'Speedrun: Ice in the Hole in One Minute', 'A SuperTux level, as fast as it goes.', 'E-sports', 63, 'Video: brmbrmcar, SuperTux Development Team, CC BY 3.0, via Wikimedia Commons'),
    clip(106, 'archive/sprite-2', 'Sprite Fright, Part 2: The Forest Fights Back', 'The cute creatures have had enough.', 'Comedy', 201, 'Excerpt from “Sprite Fright”, Blender Foundation, CC BY 4.0, studio.blender.org'),
    clip(22, 'nasa/photosynthesis', 'Photosynthesis, Explained From Orbit', 'A lesson from the space station.', 'Education', 267),
    clip(143, 'archive/moto-60', 'She Is 60 and Still Races Motocross', 'Lori Payne has been riding since she was 11.', 'Sport', 226, 'Video: Voice of America'),
    clip(116, 'archive/how-long', 'How Long Does It Take to Reach the Moon, Mars or Jupiter?', 'Why the shortest line is not the route.', 'Logic', 117, 'Footage: NASA'),
    clip(121, 'archive/asteroid-mining', 'Is NASA Mining Asteroids?', 'What the mission to a metal world is really for.', 'Debate', 58, 'Footage: NASA'),
    clip(23, 'nasa/life-on-earth', 'How Did Life Begin on Earth?', 'What scientists know, and what they are still looking for.', 'Education', 102),
    clip(131, 'archive/space-robots', 'Do Robots Help Humans in Space?', 'Who does the dirty and dangerous work off Earth.', 'AI', 100, 'Footage: NASA'),
    clip(141, 'archive/solar-bus', 'India’s Bus With a Roof Full of Solar Panels', 'News from Delhi, 2017.', 'Engineering', 148, 'Video: Voice of America'),
    clip(147, 'archive/gorbachev-newyear', 'Gorbachev’s New Year Message to Americans, 1988', 'The other half of a Cold War holiday exchange.', 'Politics', 130, 'Footage: U.S. Information Agency, public domain'),
    clip(135, 'archive/landing-mars', 'What’s It Like Landing on Mars?', 'Hard, every single time.', 'Education', 71, 'Footage: NASA'),
    clip(145, 'archive/drive-in', 'Drive-In Movies Are Still Alive', 'A summer night at an American classic. News from 2013.', 'Lifestyle', 185, 'Video: Voice of America'),
    clip(134, 'archive/mars-descent', 'Seven Minutes to Mars: The Landing, Animated', 'The plan for Perseverance, from space to touchdown.', 'Viral', 190, 'Footage: NASA'),
    clip(107, 'archive/sprite-3', 'Sprite Fright, Part 3: Run', 'One girl, a lot of angry mushrooms.', 'Comedy', 169, 'Excerpt from “Sprite Fright”, Blender Foundation, CC BY 4.0, studio.blender.org'),
    clip(136, 'archive/evil-twin', 'Why Venus Is Called Earth’s Evil Twin', 'Same size, very different fate.', 'Education', 109, 'Footage: NASA'),
    clip(137, 'archive/mars-rainbow', 'Are There Rainbows on Mars?', 'What the Martian sky can and cannot do.', 'Education', 83, 'Footage: NASA'),
];

/** True when the database itself cannot be reached. Errors about a single request stay visible as errors. */
export function isServiceOutage(message: unknown): boolean {
    return typeof message === 'string'
        && /service for this project is restricted|failed to fetch|networkerror|network request failed|load failed|bad gateway|service unavailable|gateway time-?out/i.test(message);
}

// Arena is for arguing: clips that take a side or test a claim come first there.
const ARGUABLE = ['Debate', 'Logic', 'Politics'];
export const arenaFirst = (clips: Video[]): Video[] => [...clips].sort((a, b) =>
    Number(ARGUABLE.includes(b.category ?? '')) - Number(ARGUABLE.includes(a.category ?? '')));

export function backupClips({ category, search, videoId }: { category?: string | null; search?: string; videoId?: string }, members: readonly Video[] = []): Video[] {
    const term = (search || '').trim().replace(/^#/, '').toLowerCase();
    return [...members, ...BACKUP_CLIPS].filter(item => (!videoId || item.id === videoId)
        && (!category || item.category === category)
        && (!term || `${item.title} ${item.description} ${item.category}`.toLowerCase().includes(term)));
}
