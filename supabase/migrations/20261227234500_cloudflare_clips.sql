-- Adds the 103 clips that play from Cloudflare R2 to the catalogue, so they stay in the feed once the database
-- is open again. Ids match src/lib/feed/backupClips.ts: links shared during the outage keep working.
-- To undo: delete from public.videos where id::text like 'da7a0000-0000-4000-8000-%';
begin;

-- Site channels: accounts owned by Datariot, same shape as datariot_editorial (nobody can sign in to them).
with ch(id, username, display_name) as (values
    ('da7ac4a0-0000-4000-8000-000000000001'::uuid, 'datariot_space', 'Datariot Space'),
    ('da7ac4a0-0000-4000-8000-000000000002'::uuid, 'datariot_science', 'Datariot Science'),
    ('da7ac4a0-0000-4000-8000-000000000003'::uuid, 'datariot_world', 'Datariot World'),
    ('da7ac4a0-0000-4000-8000-000000000004'::uuid, 'datariot_animation', 'Datariot Animation'),
    ('da7ac4a0-0000-4000-8000-000000000005'::uuid, 'datariot_games', 'Datariot Games'))
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, banned_until, confirmation_token, recovery_token, email_change, email_change_token_new, is_sso_user, is_anonymous)
select '00000000-0000-0000-0000-000000000000', ch.id, 'authenticated', 'authenticated', 'feed-' || replace(ch.username, 'datariot_', '') || '@datariot.invalid',
       extensions.crypt(gen_random_uuid()::text, extensions.gen_salt('bf')), null,
       jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email'), 'datariot_editorial', true),
       jsonb_build_object('username', ch.username, 'full_name', ch.display_name), now(), now(), now() + interval '100 years', '', '', '', '', false, false
from ch on conflict (id) do nothing;

insert into auth.identities (id, provider_id, user_id, identity_data, provider, created_at, updated_at)
select gen_random_uuid(), u.id::text, u.id, jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', false), 'email', now(), now()
from auth.users u where u.id::text like 'da7ac4a0-0000-4000-8000-%'
  and not exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'email');

do $$ begin
    if (select count(*) from public.profiles where id::text like 'da7ac4a0-0000-4000-8000-%') <> 5 then raise exception 'channel profiles missing'; end if;
end $$;

insert into public.videos (id, title, description, category, duration, url, s3_url, thumbnail_url, user_id, created_at, uploaded_at, hashtags, tags, upload_metadata)
select c.id::uuid, c.title, c.description, c.category, c.duration, c.url, c.url, c.cover,
       'c3ed2759-a8f3-4047-a612-ca0ef95ee2c3'::uuid,
       -- One minute apart, so "newest first" keeps the hand-made order.
       now() - make_interval(mins => c.place), now(), '{}'::text[], '{}'::text[], '{"source":"cloudflare-r2"}'::jsonb
from (values
    (0, 'da7a0000-0000-4000-8000-000000000007', 'Why the Moon Looks Huge Near the Horizon', 'The size never changes. Your brain does the rest.
Footage: NASA', 'Education', 79, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/moon-near-horizon.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/moon-near-horizon.jpg?v=2'),
    (1, 'da7a0000-0000-4000-8000-000000000096', 'A Llama Tries to Cross the Road', 'How hard can it be? Caminandes, episode 1.
Caminandes by Pablo Vazquez, Blender Foundation, CC BY 3.0, studio.blender.org', 'Comedy', 90, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/llama-road.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/llama-road.jpg?v=2'),
    (2, 'da7a0000-0000-4000-8000-000000000038', 'Artemis I: The Most Powerful Rocket NASA Ever Launched', 'Launch night, in brief.
Footage: NASA', 'Viral', 152, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/artemis.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/artemis.jpg?v=2'),
    (3, 'da7a0000-0000-4000-8000-000000000079', 'Xonotic: Three Minutes of Arena Shooter Speed', 'Gameplay from the free, open-source shooter.
Video: Drummyfish, Xonotic developers, GPLv3, via Wikimedia Commons', 'E-sports', 183, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/xonotic.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/xonotic.jpg?v=2'),
    (4, 'da7a0000-0000-4000-8000-000000000122', '“Tear Down This Wall”: Reagan in Berlin, 1987', 'The most famous line of the Cold War, at the Brandenburg Gate.
Footage: White House Television Office, public domain', 'Politics', 64, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/tear-down-wall.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/tear-down-wall.jpg?v=2'),
    (5, 'da7a0000-0000-4000-8000-000000000024', 'Meet Honey, Bumble and Queen, the Space Station’s Flying Robots', 'Three free-flying helpers on board.
Footage: NASA', 'AI', 84, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/flying-robots.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/flying-robots.jpg?v=2'),
    (6, 'da7a0000-0000-4000-8000-000000000039', 'The Space Station Olympics, 2024', 'Sport in orbit.
Footage: NASA', 'Sport', 133, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/olympics-2024.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/olympics-2024.jpg?v=2'),
    (7, 'da7a0000-0000-4000-8000-000000000095', 'How Chess Teaches Children to Think', 'A chess academy on planning, patience and problem-solving.
Footage: Voice of America, public domain', 'Logic', 161, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/chess-kids.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/chess-kids.jpg?v=2'),
    (8, 'da7a0000-0000-4000-8000-000000000027', 'What Do Astronauts Actually Eat in Space?', 'Dinner without gravity.
Footage: NASA', 'Lifestyle', 86, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/space-food.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/space-food.jpg?v=2'),
    (9, 'da7a0000-0000-4000-8000-000000000111', 'Two Art Critics Cannot Agree on Anything', 'A gallery, two experts and zero common ground. The short “Glass Half”.
“Glass Half”, Blender Foundation, CC BY 3.0, studio.blender.org', 'Debate', 193, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/glass-half.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/glass-half.jpg?v=2'),
    (10, 'da7a0000-0000-4000-8000-000000000030', 'NASA’s Video Game Where Players Map Real Coral Reefs', 'Playing helps to chart the reefs.
Footage: NASA', 'Gaming', 106, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/coral-game.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/coral-game.jpg?v=2'),
    (11, 'da7a0000-0000-4000-8000-000000000009', 'How Do You Run a Lab Without Gravity?', 'Doing research where nothing stays put.
Footage: NASA', 'Engineering', 132, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/zero-g-lab.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/zero-g-lab.jpg?v=2'),
    (12, 'da7a0000-0000-4000-8000-000000000008', 'What Exactly Is a Black Hole?', 'What black holes are, in a minute and a half.
Footage: NASA', 'Education', 93, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/black-hole.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/black-hole.jpg?v=2'),
    (13, 'da7a0000-0000-4000-8000-000000000097', 'Llama vs Electric Fence', 'The grass is greener on the other side. Caminandes, episode 2.
Caminandes by Pablo Vazquez, Blender Foundation, CC BY 3.0, studio.blender.org', 'Comedy', 146, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/llama-fence.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/llama-fence.jpg?v=2'),
    (14, 'da7a0000-0000-4000-8000-000000000034', 'NASA’s Rocket Engine Fireplace', 'A cosy fire, rocket edition.
Footage: NASA', 'Viral', 60, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/engine-fireplace.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/engine-fireplace.jpg?v=2'),
    (15, 'da7a0000-0000-4000-8000-000000000031', 'Two Hours a Day: How Astronauts Work Out in Space', 'Training when nothing weighs anything.
Footage: NASA', 'Lifestyle', 89, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/space-workout.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/space-workout.jpg?v=2'),
    (16, 'da7a0000-0000-4000-8000-000000000010', 'Will the Sun Ever Burn Out?', 'What happens to our star in the end.
Footage: NASA', 'Education', 79, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/sun-burn-out.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/sun-burn-out.jpg?v=2'),
    (17, 'da7a0000-0000-4000-8000-000000000013', 'How Satellites Track Earth’s Fresh Water', 'Measuring water from orbit.
Footage: NASA', 'Engineering', 216, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/fresh-water.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/fresh-water.jpg?v=2'),
    (18, 'da7a0000-0000-4000-8000-000000000123', 'Reagan Signs Martin Luther King Day Into Law, 1983', 'From the Rose Garden speech at the signing.
Footage: White House Television Office, public domain', 'Politics', 147, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/mlk-day.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/mlk-day.jpg?v=2'),
    (19, 'da7a0000-0000-4000-8000-000000000026', 'How a Rover Drives Itself on Mars', 'How Perseverance finds its own way.
Footage: NASA', 'AI', 100, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/rover-drives.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/rover-drives.jpg?v=2'),
    (20, 'da7a0000-0000-4000-8000-000000000043', 'What Water Does When Gravity Is Gone', 'The properties of water, shown in orbit.
Footage: NASA', 'Education', 351, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/water-no-gravity.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/water-no-gravity.jpg?v=2'),
    (21, 'da7a0000-0000-4000-8000-000000000098', 'Llama vs Penguin: The Last Berries', 'Winter, one bush and two hungry rivals. Caminandes, episode 3.
Caminandes by Pablo Vazquez, Blender Foundation, CC BY 3.0, studio.blender.org', 'Comedy', 150, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/llama-penguin.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/llama-penguin.jpg?v=2'),
    (22, 'da7a0000-0000-4000-8000-000000000002', 'Cold Drop', 'Fresh snow, a steep start and a long line down.', 'Sport', 12, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/datariot/cold-drop.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/datariot/cold-drop.jpg?v=2'),
    (23, 'da7a0000-0000-4000-8000-000000000112', 'How Do We Know the Earth Isn’t Flat?', 'Ships, shadows and stars: the evidence, step by step.
Footage: NASA', 'Logic', 114, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/flat-earth.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/flat-earth.jpg?v=2'),
    (24, 'da7a0000-0000-4000-8000-000000000011', 'The Only Time We Visited Uranus', 'One flyby, and what it told us.
Footage: NASA', 'Education', 109, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/uranus.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/uranus.jpg?v=2'),
    (25, 'da7a0000-0000-4000-8000-000000000117', 'Do Aliens Exist? A NASA Scientist Answers', 'No proof so far. That is not the same as no.
Footage: NASA', 'Debate', 93, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/aliens.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/aliens.jpg?v=2'),
    (26, 'da7a0000-0000-4000-8000-000000000037', 'NASA Crashed a Spacecraft Into an Asteroid, and It Worked', 'The DART mission, start to finish.
Footage: NASA', 'Viral', 107, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/dart.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/dart.jpg?v=2'),
    (27, 'da7a0000-0000-4000-8000-000000000080', 'SuperTuxKart Grand Prix: Rockets on the Straight', 'Online racing in the open-source kart game.
Excerpt from a video by kimden STK, CC BY 3.0, via Wikimedia Commons', 'E-sports', 150, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/tuxkart-race.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/tuxkart-race.jpg?v=2'),
    (28, 'da7a0000-0000-4000-8000-000000000012', 'What Space Does to the Human Body', 'The risks astronauts prepare for.
Footage: NASA', 'Education', 89, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/body-in-space.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/body-in-space.jpg?v=2'),
    (29, 'da7a0000-0000-4000-8000-000000000032', 'Sleep, Toilet, Shampoo: Daily Life on the Space Station', 'The everyday questions, answered.
Footage: NASA', 'Lifestyle', 190, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/daily-life.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/daily-life.jpg?v=2'),
    (30, 'da7a0000-0000-4000-8000-000000000099', 'A Cat, a Dog and One Very Bad Spaceship', 'The launch does not go to plan. The animated short “Wing It!”.
“Wing It!”, Blender Foundation, CC BY 4.0, studio.blender.org', 'Comedy', 238, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/wing-it.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/wing-it.jpg?v=2'),
    (31, 'da7a0000-0000-4000-8000-000000000001', 'The Address Machine', 'How DNS turns a domain name into the number computers use.', 'Engineering', 17, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/animated-shorts/Datariot-The-Address-Machine.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/animated-shorts/Datariot-The-Address-Machine.jpg?v=2'),
    (32, 'da7a0000-0000-4000-8000-000000000014', 'You Really Are Made of Star Stuff', 'Where the elements in your body came from.
Footage: NASA', 'Education', 94, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/star-stuff.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/star-stuff.jpg?v=2'),
    (33, 'da7a0000-0000-4000-8000-000000000124', 'Obama on Why America Should Not Rebuild the World', 'From his last State of the Union address, 2016.
Video: U.S. Department of State', 'Politics', 128, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/obama-sotu.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/obama-sotu.jpg?v=2'),
    (34, 'da7a0000-0000-4000-8000-000000000025', 'A Flying Robot Tracks Down a Sock Blocking an Air Vent', 'A test of robots looking after a spacecraft.
Footage: NASA', 'AI', 66, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/robot-sock.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/robot-sock.jpg?v=2'),
    (35, 'da7a0000-0000-4000-8000-000000000029', 'The Tomatoes That Went Missing in Space for a Year', 'A small space station mystery.
Footage: NASA', 'Viral', 118, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/missing-tomatoes.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/missing-tomatoes.jpg?v=2'),
    (36, 'da7a0000-0000-4000-8000-000000000015', 'Are There Earthquakes on Other Planets?', 'Shaking ground beyond Earth.
Footage: NASA', 'Education', 103, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/quakes-on-planets.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/quakes-on-planets.jpg?v=2'),
    (37, 'da7a0000-0000-4000-8000-000000000100', 'Coffee Run: A Whole Life Before the First Sip', 'One caffeine rush through everything that got you here.
“Coffee Run”, Blender Foundation, CC BY 4.0, studio.blender.org', 'Comedy', 185, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/coffee-run.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/coffee-run.jpg?v=2'),
    (38, 'da7a0000-0000-4000-8000-000000000033', 'Thanksgiving Dinner 400 km Above Earth', 'A holiday message from orbit.
Footage: NASA', 'Lifestyle', 81, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/thanksgiving.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/thanksgiving.jpg?v=2'),
    (39, 'da7a0000-0000-4000-8000-000000000040', 'The First-Ever Space Olympics', 'Highlights from the station’s own games.
Footage: NASA', 'Sport', 58, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/olympics-first.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/olympics-first.jpg?v=2'),
    (40, 'da7a0000-0000-4000-8000-000000000042', 'Why the Space Station Never Falls Down', 'Centripetal force, shown in orbit.
Footage: NASA', 'Education', 200, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/never-falls.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/never-falls.jpg?v=2'),
    (41, 'da7a0000-0000-4000-8000-000000000113', 'Why Can You See the Moon During the Day?', 'It makes sense once you know where to look.
Footage: NASA', 'Logic', 86, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/day-moon.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/day-moon.jpg?v=2'),
    (42, 'da7a0000-0000-4000-8000-000000000118', 'Is There Life on Mars?', 'What we have found, and what we have not.
Footage: NASA', 'Debate', 66, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/mars-life.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/mars-life.jpg?v=2'),
    (43, 'da7a0000-0000-4000-8000-000000000016', 'Gardening Without Gravity', 'Growing plants on the space station.
Footage: NASA', 'Engineering', 268, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/space-gardening.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/space-gardening.jpg?v=2'),
    (44, 'da7a0000-0000-4000-8000-000000000017', 'How Big Is Space?', 'A sense of scale.
Footage: NASA', 'Education', 96, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/how-big-is-space.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/how-big-is-space.jpg?v=2'),
    (45, 'da7a0000-0000-4000-8000-000000000125', 'Obama at the UN on the Arab Spring, 2012', 'Two minutes from his General Assembly speech.
Video: U.S. Department of State', 'Politics', 122, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/arab-spring.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/arab-spring.jpg?v=2'),
    (46, 'da7a0000-0000-4000-8000-000000000036', 'This Is What a Helicopter Sounds Like on Mars', 'Ingenuity, with the sound on.
Footage: NASA', 'Viral', 165, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/mars-sound.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/mars-sound.jpg?v=2'),
    (47, 'da7a0000-0000-4000-8000-000000000081', 'SuperTuxKart Grand Prix: The Night Race', 'Online racing in the open-source kart game.
Excerpt from a video by kimden STK, CC BY 3.0, via Wikimedia Commons', 'E-sports', 140, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/tuxkart-night.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/tuxkart-night.jpg?v=2'),
    (48, 'da7a0000-0000-4000-8000-000000000041', 'How Do You Weigh Yourself When You Weigh Nothing?', 'Momentum and impulse, shown in orbit.
Footage: NASA', 'Education', 306, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/weigh-nothing.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/weigh-nothing.jpg?v=2'),
    (49, 'da7a0000-0000-4000-8000-000000000101', 'Agent 327 Walks Into the Wrong Barbershop', 'A secret agent, a suspicious barber and a very close shave.
“Agent 327: Operation Barbershop”, Blender Foundation, CC BY-ND 4.0, studio.blender.org', 'Comedy', 232, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/agent-327.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/agent-327.jpg?v=2'),
    (50, 'da7a0000-0000-4000-8000-000000000128', 'The First Self-Driving Truck Hits a Real Highway', 'A driver in the seat, hands off the wheel. News from 2015.
Video: Voice of America', 'AI', 116, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/robot-truck.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/robot-truck.jpg?v=2'),
    (51, 'da7a0000-0000-4000-8000-000000000006', 'A Short Walk', 'A nice day, a walk and a few ideas along the way.', 'Lifestyle', 20, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/datariot/short-walk.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/datariot/short-walk.jpg?v=2'),
    (52, 'da7a0000-0000-4000-8000-000000000018', 'Why Arctic Lakes Are Bubbling', 'What is rising from under the ice.
Footage: NASA', 'Education', 99, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/arctic-lakes.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/arctic-lakes.jpg?v=2'),
    (53, 'da7a0000-0000-4000-8000-000000000102', 'Big Buck Bunny, Part 1: Do Not Touch His Butterflies', 'The biggest, kindest rabbit in the forest meets three bullies.
Excerpt from “Big Buck Bunny”, (c) 2008 Blender Foundation, CC BY 3.0, www.bigbuckbunny.org', 'Comedy', 189, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/bunny-1.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/bunny-1.jpg?v=2'),
    (54, 'da7a0000-0000-4000-8000-000000000108', 'Hero: A Whole Cartoon Drawn Inside 3D Software', 'A hand-drawn action short, and how it was made in the credits.
“Hero”, Blender Foundation, CC BY 4.0, studio.blender.org', 'Viral', 237, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/hero.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/hero.jpg?v=2'),
    (55, 'da7a0000-0000-4000-8000-000000000005', 'The Signal Duet', 'How a phone sends music to a speaker over Bluetooth.', 'Engineering', 18, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/animated-shorts/Datariot-The-Signal-Duet.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/animated-shorts/Datariot-The-Signal-Duet.jpg?v=2'),
    (56, 'da7a0000-0000-4000-8000-000000000046', 'How the Space Station Stays Pointed the Right Way', 'Gyroscopic stabilization, shown in orbit.
Footage: NASA', 'Education', 392, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/gyroscopes.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/gyroscopes.jpg?v=2'),
    (57, 'da7a0000-0000-4000-8000-000000000126', 'Saudi Women Get Ready to Drive, 2018', 'The last weeks before the ban ended.
Video: Voice of America', 'Politics', 122, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/saudi-drive.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/saudi-drive.jpg?v=2'),
    (58, 'da7a0000-0000-4000-8000-000000000004', 'Dirt Line', 'A forest trail from the handlebars.', 'Sport', 12, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/datariot/dirt-line.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/datariot/dirt-line.jpg?v=2'),
    (59, 'da7a0000-0000-4000-8000-000000000114', 'The Five Points in Space Where Things Stay Put', 'What Lagrange points are, and who parks there.
Footage: NASA', 'Logic', 103, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/lagrange.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/lagrange.jpg?v=2'),
    (60, 'da7a0000-0000-4000-8000-000000000119', 'Is Climate Change the Same as Global Warming?', 'Two terms people mix up in every argument.
Footage: NASA', 'Debate', 77, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/climate-warming.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/climate-warming.jpg?v=2'),
    (61, 'da7a0000-0000-4000-8000-000000000019', 'Where Does Space Begin?', 'The edge is less obvious than it sounds.
Footage: NASA', 'Education', 90, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/where-space-begins.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/where-space-begins.jpg?v=2'),
    (62, 'da7a0000-0000-4000-8000-000000000110', 'Spring: A Shepherd Girl Wakes Up the Season', 'A quiet fantasy short about the end of winter.
“Spring”, Blender Foundation, CC BY 4.0, studio.blender.org', 'Lifestyle', 464, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/spring.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/spring.jpg?v=2'),
    (63, 'da7a0000-0000-4000-8000-000000000129', 'The Robot That Copies Your Every Move', 'Toyota’s humanoid mirrors the person controlling it. News from 2017.
Video: Voice of America', 'AI', 82, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/robot-mirror.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/robot-mirror.jpg?v=2'),
    (64, 'da7a0000-0000-4000-8000-000000000103', 'Big Buck Bunny, Part 2: The Bunny Has a Plan', 'Sharp sticks, vines and a lot of patience.
Excerpt from “Big Buck Bunny”, (c) 2008 Blender Foundation, CC BY 3.0, www.bigbuckbunny.org', 'Comedy', 145, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/bunny-2.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/bunny-2.jpg?v=2'),
    (65, 'da7a0000-0000-4000-8000-000000000003', 'The Thirsty Seed', 'How water behaves around a plant without gravity.', 'Education', 17, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/animated-shorts/Datariot-The-Thirsty-Seed.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/animated-shorts/Datariot-The-Thirsty-Seed.jpg?v=2'),
    (66, 'da7a0000-0000-4000-8000-000000000109', 'Charge: An Old Man, a Robot and the Last Battery', 'A dark science-fiction short made with free software.
“Charge”, Blender Foundation, CC BY 4.0, studio.blender.org', 'Viral', 263, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/charge.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/charge.jpg?v=2'),
    (67, 'da7a0000-0000-4000-8000-000000000082', 'SuperTuxKart Grand Prix: Mountain Corners', 'Online racing in the open-source kart game.
Excerpt from a video by kimden STK, CC BY 3.0, via Wikimedia Commons', 'E-sports', 140, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/tuxkart-corners.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/tuxkart-corners.jpg?v=2'),
    (68, 'da7a0000-0000-4000-8000-000000000139', 'What Happens to Old Satellites?', 'Burn, drift or get repaired.
Footage: NASA', 'Engineering', 88, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/dead-satellites.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/dead-satellites.jpg?v=2'),
    (69, 'da7a0000-0000-4000-8000-000000000044', 'How Your Inner Ear Gets Lost in Space', 'The vestibular system without gravity.
Footage: NASA', 'Education', 365, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/inner-ear.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/inner-ear.jpg?v=2'),
    (70, 'da7a0000-0000-4000-8000-000000000127', 'Trump Leaves the Capitol After Being Sworn In, 2017', 'The motorcade forms up on inauguration day.
Video: Voice of America', 'Politics', 77, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/inauguration-2017.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/inauguration-2017.jpg?v=2'),
    (71, 'da7a0000-0000-4000-8000-000000000104', 'Big Buck Bunny, Part 3: Revenge', 'Three bullies walk into a forest full of traps.
Excerpt from “Big Buck Bunny”, (c) 2008 Blender Foundation, CC BY 3.0, www.bigbuckbunny.org', 'Comedy', 155, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/bunny-3.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/bunny-3.jpg?v=2'),
    (72, 'da7a0000-0000-4000-8000-000000000138', 'How to See the Northern Lights', 'When to go, where to look and what to hope for.
Footage: NASA', 'Lifestyle', 103, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/northern-lights.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/northern-lights.jpg?v=2'),
    (73, 'da7a0000-0000-4000-8000-000000000020', 'Why Astronauts’ Eyesight Changes in Space', 'An unexpected effect of long missions.
Footage: NASA', 'Education', 250, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/eyesight-in-space.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/eyesight-in-space.jpg?v=2'),
    (74, 'da7a0000-0000-4000-8000-000000000142', 'Will Racing Go Fully Electric?', 'Inside Formula E. News from 2017.
Video: Voice of America', 'Sport', 135, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/formula-e.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/formula-e.jpg?v=2'),
    (75, 'da7a0000-0000-4000-8000-000000000115', 'What Would It Take to Say We Found Life?', 'How scientists decide that evidence is good enough.
Footage: NASA', 'Logic', 207, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/found-life.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/found-life.jpg?v=2'),
    (76, 'da7a0000-0000-4000-8000-000000000120', 'Will an Asteroid Ever Hit Earth?', 'An asteroid expert on what is really out there.
Footage: NASA', 'Debate', 54, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/asteroid-hit.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/asteroid-hit.jpg?v=2'),
    (77, 'da7a0000-0000-4000-8000-000000000045', 'Shooting Stars and the Science of Friction', 'What friction does, from orbit to the sky.
Footage: NASA', 'Education', 297, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/friction.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/friction.jpg?v=2'),
    (78, 'da7a0000-0000-4000-8000-000000000132', 'How a Rover Takes a Selfie on Mars', 'One arm, one camera and dozens of pictures.
Footage: NASA', 'Viral', 133, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/mars-selfie.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/mars-selfie.jpg?v=2'),
    (79, 'da7a0000-0000-4000-8000-000000000130', 'Would You Take Pizza From a Car With No Driver?', 'A driverless delivery test in Michigan. News from 2017.
Video: Voice of America', 'AI', 64, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/robot-pizza.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/robot-pizza.jpg?v=2'),
    (80, 'da7a0000-0000-4000-8000-000000000105', 'Sprite Fright, Part 1: Teenagers vs the Forest', 'A rowdy school trip meets some very cute mushroom creatures.
Excerpt from “Sprite Fright”, Blender Foundation, CC BY 4.0, studio.blender.org', 'Comedy', 198, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/sprite-1.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/sprite-1.jpg?v=2'),
    (81, 'da7a0000-0000-4000-8000-000000000021', 'Why Arctic Wildfires Matter to Everyone', 'Fires in the north, effects everywhere.
Footage: NASA', 'Education', 172, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/arctic-wildfires.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/arctic-wildfires.jpg?v=2'),
    (82, 'da7a0000-0000-4000-8000-000000000140', 'How Do You Slow Down a Spacecraft?', 'Brakes for something moving faster than a bullet.
Footage: NASA', 'Engineering', 108, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/spacecraft-brakes.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/spacecraft-brakes.jpg?v=2'),
    (83, 'da7a0000-0000-4000-8000-000000000146', 'Reagan’s New Year Message to the Soviet People, 1988', 'For one evening, an American president spoke on Soviet TV.
Footage: U.S. Information Agency, public domain', 'Politics', 127, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/reagan-newyear.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/reagan-newyear.jpg?v=2'),
    (84, 'da7a0000-0000-4000-8000-000000000144', 'Living on Wheels: Inside America’s RV Life', 'What a house with an engine looks like. News from 2018.
Video: Voice of America', 'Lifestyle', 163, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/rv-life.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/rv-life.jpg?v=2'),
    (85, 'da7a0000-0000-4000-8000-000000000047', 'Brushing Your Teeth in Space, With Chemistry', 'The chemistry in a daily routine.
Footage: NASA', 'Education', 495, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/space-teeth.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/space-teeth.jpg?v=2'),
    (86, 'da7a0000-0000-4000-8000-000000000133', 'Real Video of a Rover Landing on Mars', 'Cameras on board filmed the whole descent.
Footage: NASA', 'Viral', 205, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/mars-touchdown.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/mars-touchdown.jpg?v=2'),
    (87, 'da7a0000-0000-4000-8000-000000000083', 'Speedrun: Ice in the Hole in One Minute', 'A SuperTux level, as fast as it goes.
Video: brmbrmcar, SuperTux Development Team, CC BY 3.0, via Wikimedia Commons', 'E-sports', 63, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/supertux-ice.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/supertux-ice.jpg?v=2'),
    (88, 'da7a0000-0000-4000-8000-000000000106', 'Sprite Fright, Part 2: The Forest Fights Back', 'The cute creatures have had enough.
Excerpt from “Sprite Fright”, Blender Foundation, CC BY 4.0, studio.blender.org', 'Comedy', 201, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/sprite-2.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/sprite-2.jpg?v=2'),
    (89, 'da7a0000-0000-4000-8000-000000000022', 'Photosynthesis, Explained From Orbit', 'A lesson from the space station.
Footage: NASA', 'Education', 267, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/photosynthesis.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/photosynthesis.jpg?v=2'),
    (90, 'da7a0000-0000-4000-8000-000000000143', 'She Is 60 and Still Races Motocross', 'Lori Payne has been riding since she was 11.
Video: Voice of America', 'Sport', 226, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/moto-60.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/moto-60.jpg?v=2'),
    (91, 'da7a0000-0000-4000-8000-000000000116', 'How Long Does It Take to Reach the Moon, Mars or Jupiter?', 'Why the shortest line is not the route.
Footage: NASA', 'Logic', 117, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/how-long.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/how-long.jpg?v=2'),
    (92, 'da7a0000-0000-4000-8000-000000000121', 'Is NASA Mining Asteroids?', 'What the mission to a metal world is really for.
Footage: NASA', 'Debate', 58, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/asteroid-mining.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/asteroid-mining.jpg?v=2'),
    (93, 'da7a0000-0000-4000-8000-000000000023', 'How Did Life Begin on Earth?', 'What scientists know, and what they are still looking for.
Footage: NASA', 'Education', 102, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/life-on-earth.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/nasa/life-on-earth.jpg?v=2'),
    (94, 'da7a0000-0000-4000-8000-000000000131', 'Do Robots Help Humans in Space?', 'Who does the dirty and dangerous work off Earth.
Footage: NASA', 'AI', 100, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/space-robots.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/space-robots.jpg?v=2'),
    (95, 'da7a0000-0000-4000-8000-000000000141', 'India’s Bus With a Roof Full of Solar Panels', 'News from Delhi, 2017.
Video: Voice of America', 'Engineering', 148, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/solar-bus.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/solar-bus.jpg?v=2'),
    (96, 'da7a0000-0000-4000-8000-000000000147', 'Gorbachev’s New Year Message to Americans, 1988', 'The other half of a Cold War holiday exchange.
Footage: U.S. Information Agency, public domain', 'Politics', 130, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/gorbachev-newyear.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/gorbachev-newyear.jpg?v=2'),
    (97, 'da7a0000-0000-4000-8000-000000000135', 'What’s It Like Landing on Mars?', 'Hard, every single time.
Footage: NASA', 'Education', 71, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/landing-mars.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/landing-mars.jpg?v=2'),
    (98, 'da7a0000-0000-4000-8000-000000000145', 'Drive-In Movies Are Still Alive', 'A summer night at an American classic. News from 2013.
Video: Voice of America', 'Lifestyle', 185, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/drive-in.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/drive-in.jpg?v=2'),
    (99, 'da7a0000-0000-4000-8000-000000000134', 'Seven Minutes to Mars: The Landing, Animated', 'The plan for Perseverance, from space to touchdown.
Footage: NASA', 'Viral', 190, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/mars-descent.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/mars-descent.jpg?v=2'),
    (100, 'da7a0000-0000-4000-8000-000000000107', 'Sprite Fright, Part 3: Run', 'One girl, a lot of angry mushrooms.
Excerpt from “Sprite Fright”, Blender Foundation, CC BY 4.0, studio.blender.org', 'Comedy', 169, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/sprite-3.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/sprite-3.jpg?v=2'),
    (101, 'da7a0000-0000-4000-8000-000000000136', 'Why Venus Is Called Earth’s Evil Twin', 'Same size, very different fate.
Footage: NASA', 'Education', 109, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/evil-twin.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/evil-twin.jpg?v=2'),
    (102, 'da7a0000-0000-4000-8000-000000000137', 'Are There Rainbows on Mars?', 'What the Martian sky can and cannot do.
Footage: NASA', 'Education', 83, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/mars-rainbow.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/archive/mars-rainbow.jpg?v=2')
) as c(place, id, title, description, category, duration, url, cover)
on conflict (id) do nothing;

do $$
declare added integer := (
    select count(*) from public.videos
    where id::text like 'da7a0000-0000-4000-8000-%' and not file_missing
      and user_id is not null and url like 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/%'
);
begin
    if added <> 103 then raise exception 'expected 103 Cloudflare clips, found %', added; end if;
end $$;

-- Spread these 103 clips over the channels by topic (the same rule as channelOf in backupClips.ts).
update public.videos v set user_id = p.id
from public.profiles p
where v.id::text between 'da7a0000-0000-4000-8000-000000000001' and 'da7a0000-0000-4000-8000-000000000147'
  and p.username = case
      when v.category in ('E-sports', 'Gaming') then 'datariot_games'
      when v.description ilike '%Blender%' then 'datariot_animation'
      when v.category in ('Engineering', 'AI') then 'datariot_science'
      when v.description ilike '%NASA%' then 'datariot_space'
      when v.category in ('Logic', 'Debate', 'Education') then 'datariot_science'
      else 'datariot_world' end;

commit;
