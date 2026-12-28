-- Adds 33 informative clips that play from Cloudflare R2, spread over Datariot's five topic channels
-- (made in 20261227234500_cloudflare_clips.sql). Ids match src/lib/feed/backupClips.ts.
-- Only adds rows. To undo: delete from public.videos where id::text between 'da7a0000-0000-4000-8000-000000000148' and 'da7a0000-0000-4000-8000-000000000180';
begin;

insert into public.videos (id, title, description, category, duration, url, s3_url, thumbnail_url, user_id, created_at, uploaded_at, hashtags, tags, upload_metadata)
select c.id::uuid, c.title, c.description, c.category, c.duration, c.url, c.url, c.cover, c.owner::uuid,
       -- One minute apart, so "newest first" keeps the hand-made order.
       now() - make_interval(mins => c.place), now(), '{}'::text[], '{}'::text[], '{"source":"cloudflare-r2"}'::jsonb
from (values
    (0, 'da7a0000-0000-4000-8000-000000000148', 'da7ac4a0-0000-4000-8000-000000000001', 'The Day a Comet Hit Jupiter', 'July 1994: telescopes around the world watch the pieces of Shoemaker-Levy 9 strike the planet.
Footage: NASA', 'Viral', 239, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/comet-crash.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/comet-crash.jpg?v=2'),
    (1, 'da7a0000-0000-4000-8000-000000000149', 'da7ac4a0-0000-4000-8000-000000000002', 'NASA’s Swimming Robots Practise in a Pool', 'They are being tested to look for life in the oceans of icy moons.
Footage: NASA', 'AI', 59, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/swim-robots.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/swim-robots.jpg?v=2'),
    (2, 'da7a0000-0000-4000-8000-000000000150', 'da7ac4a0-0000-4000-8000-000000000003', 'How Volcanoes Change the Clouds Above Them', 'What an eruption does to the sky, explained by a NASA scientist.
Footage: NASA', 'Education', 86, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/volcano-clouds.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/volcano-clouds.jpg?v=2'),
    (3, 'da7a0000-0000-4000-8000-000000000151', 'da7ac4a0-0000-4000-8000-000000000004', 'Tears of Steel, Part 1: The Break-Up That Doomed Amsterdam', 'A bad goodbye on a bridge, and forty years later the robots have not forgotten.
Excerpt from “Tears of Steel”, Blender Foundation, CC BY 3.0, mango.blender.org', 'Viral', 253, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/tears-1.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/tears-1.jpg?v=2'),
    (4, 'da7a0000-0000-4000-8000-000000000152', 'da7ac4a0-0000-4000-8000-000000000005', 'A Castle Village Built Block by Block', 'A walk through a fan-built world in the open-source game Minetest.
Excerpt from “A Tour of Castle Village in Minetest” by Chris Were, CC BY 4.0, via Internet Archive', 'Gaming', 146, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/castle-1.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/castle-1.jpg?v=2'),
    (5, 'da7a0000-0000-4000-8000-000000000153', 'da7ac4a0-0000-4000-8000-000000000003', 'The Strange Lightning That Strikes Upwards', 'Colourful flashes above thunderstorms, watched from the space station.
Footage: NASA', 'Viral', 272, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/lightning.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/lightning.jpg?v=2'),
    (6, 'da7a0000-0000-4000-8000-000000000154', 'da7ac4a0-0000-4000-8000-000000000002', 'How the Space Station Recycles 98% of Its Water', 'Breath, sweat and urine, collected in the US segment and cleaned for reuse.
Footage: NASA', 'Engineering', 95, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/water-recycle.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/water-recycle.jpg?v=2'),
    (7, 'da7a0000-0000-4000-8000-000000000155', 'da7ac4a0-0000-4000-8000-000000000001', 'Could Something Live on Europa?', 'Why Jupiter’s icy moon is one of the best places to look.
Footage: NASA', 'Debate', 96, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/europa-life.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/europa-life.jpg?v=2'),
    (8, 'da7a0000-0000-4000-8000-000000000156', 'da7ac4a0-0000-4000-8000-000000000003', 'Senegal Says Goodbye to Its Painted Buses', 'The “cars rapides” of Dakar, a national icon, head for retirement. News from 2016.
Video: Voice of America, public domain', 'Lifestyle', 110, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/senegal.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/senegal.jpg?v=2'),
    (9, 'da7a0000-0000-4000-8000-000000000157', 'da7ac4a0-0000-4000-8000-000000000002', 'Tiny Human Organs, Grown on a Chip and Sent to Space', 'Why scientists test living tissue in orbit.
Footage: NASA', 'Engineering', 246, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/organ-chips.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/organ-chips.jpg?v=2'),
    (10, 'da7a0000-0000-4000-8000-000000000158', 'da7ac4a0-0000-4000-8000-000000000001', 'Why the Moon Changes Shape, Shown With a Lamp and a Ball', 'A demonstration you can repeat at home.
Footage: NASA', 'Logic', 261, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/moon-phases.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/moon-phases.jpg?v=2'),
    (11, 'da7a0000-0000-4000-8000-000000000159', 'da7ac4a0-0000-4000-8000-000000000004', 'Cosmos Laundromat: A Lonely Sheep and a Very Strange Salesman', 'He sets a timer. Then the sky opens.
Excerpt from “Cosmos Laundromat”, Blender Foundation, CC BY 4.0, studio.blender.org', 'Viral', 260, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/cosmos-2.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/cosmos-2.jpg?v=2'),
    (12, 'da7a0000-0000-4000-8000-000000000160', 'da7ac4a0-0000-4000-8000-000000000003', 'What Happened to the Hole in the Ozone Layer?', 'The environmental problem the world agreed to fix.
Footage: NASA', 'Education', 103, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/ozone.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/ozone.jpg?v=2'),
    (13, 'da7a0000-0000-4000-8000-000000000161', 'da7ac4a0-0000-4000-8000-000000000002', 'Would You Let Your Family Test a Self-Driving Car?', 'Families try Volvo’s automated cars on real roads. News from 2017.
Video: Voice of America, public domain', 'AI', 140, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/family-cars.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/family-cars.jpg?v=2'),
    (14, 'da7a0000-0000-4000-8000-000000000162', 'da7ac4a0-0000-4000-8000-000000000001', 'Neptune: The Planet You Cannot See With the Naked Eye', 'What we know about the windy blue world at the edge of the solar system.
Footage: NASA', 'Education', 195, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/neptune.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/neptune.jpg?v=2'),
    (15, 'da7a0000-0000-4000-8000-000000000163', 'da7ac4a0-0000-4000-8000-000000000002', 'How Do You Cool a Telescope With Helium?', 'The trick that keeps the James Webb Space Telescope cold enough to see.
Footage: NASA', 'Engineering', 200, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/helium-cold.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/helium-cold.jpg?v=2'),
    (16, 'da7a0000-0000-4000-8000-000000000164', 'da7ac4a0-0000-4000-8000-000000000003', 'Will Climate Change Shrink Our Food Supply?', 'A NASA climate scientist takes the question.
Footage: NASA', 'Debate', 114, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/food-climate.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/food-climate.jpg?v=2'),
    (17, 'da7a0000-0000-4000-8000-000000000165', 'da7ac4a0-0000-4000-8000-000000000004', 'Tears of Steel, Part 2: One Last Try at an Apology', 'The team rebuilds a memory to stop the machines.
Excerpt from “Tears of Steel”, Blender Foundation, CC BY 3.0, mango.blender.org', 'Viral', 318, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/tears-2.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/tears-2.jpg?v=2'),
    (18, 'da7a0000-0000-4000-8000-000000000166', 'da7ac4a0-0000-4000-8000-000000000001', 'Where Are the Moon Rocks Now?', 'Inside the lab that looks after them.
Footage: NASA', 'Education', 70, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/moon-rocks.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/moon-rocks.jpg?v=2'),
    (19, 'da7a0000-0000-4000-8000-000000000167', 'da7ac4a0-0000-4000-8000-000000000002', 'What Happens to Your Five Senses in Space?', 'Sight, sound, smell, taste and touch without gravity.
Footage: NASA', 'Lifestyle', 255, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/five-senses.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/five-senses.jpg?v=2'),
    (20, 'da7a0000-0000-4000-8000-000000000168', 'da7ac4a0-0000-4000-8000-000000000003', 'Why Is the Sea Level Rising?', 'A minute and a half on ice, heat and the oceans.
Footage: NASA', 'Education', 98, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/sea-level.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/sea-level.jpg?v=2'),
    (21, 'da7a0000-0000-4000-8000-000000000169', 'da7ac4a0-0000-4000-8000-000000000005', 'Inside the Castle Village After Dark', 'Lanterns, gardens and hidden rooms in the open-source game Minetest.
Excerpt from “A Tour of Castle Village in Minetest” by Chris Were, CC BY 4.0, via Internet Archive', 'Gaming', 148, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/castle-2.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/castle-2.jpg?v=2'),
    (22, 'da7a0000-0000-4000-8000-000000000170', 'da7ac4a0-0000-4000-8000-000000000001', 'Why Is Venus So Hot?', 'Being closer to the Sun is only half of the story.
Footage: NASA', 'Education', 79, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/venus-hot.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/venus-hot.jpg?v=2'),
    (23, 'da7a0000-0000-4000-8000-000000000171', 'da7ac4a0-0000-4000-8000-000000000002', 'The Engineers Who Make Wind for a Living', 'Inside NASA’s wind tunnels, where aircraft are tested before they fly.
Footage: NASA', 'Engineering', 324, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/wind-tunnels.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/wind-tunnels.jpg?v=2'),
    (24, 'da7a0000-0000-4000-8000-000000000172', 'da7ac4a0-0000-4000-8000-000000000001', 'How a Star Can Fake a Sign of Alien Life', 'Starlight changes a planet’s air, and that can fool our telescopes.
Footage: NASA', 'Logic', 103, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/stars-life.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/stars-life.jpg?v=2'),
    (25, 'da7a0000-0000-4000-8000-000000000173', 'da7ac4a0-0000-4000-8000-000000000003', 'Weighing the World’s Forests With a Laser', 'From orbit, light measures how tall and dense the trees are.
Footage: NASA', 'Education', 223, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/laser-forests.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/laser-forests.jpg?v=2'),
    (26, 'da7a0000-0000-4000-8000-000000000174', 'da7ac4a0-0000-4000-8000-000000000002', 'What a Yo-Yo in Orbit Teaches You About Momentum', 'Angular momentum, demonstrated on the space station.
Footage: NASA', 'Logic', 278, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/angular.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/angular.jpg?v=2'),
    (27, 'da7a0000-0000-4000-8000-000000000175', 'da7ac4a0-0000-4000-8000-000000000001', 'How Do Planets Get Their Names?', 'From Roman gods to the committee that decides today.
Footage: NASA', 'Education', 106, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/planet-names.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/planet-names.jpg?v=2'),
    (28, 'da7a0000-0000-4000-8000-000000000176', 'da7ac4a0-0000-4000-8000-000000000002', 'Why Astronauts Mix Cement in Space', 'Without gravity it hardens differently, and that is useful on Earth.
Footage: NASA', 'Engineering', 255, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/space-cement.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/space-cement.jpg?v=2'),
    (29, 'da7a0000-0000-4000-8000-000000000177', 'da7ac4a0-0000-4000-8000-000000000001', 'The Wind That Blows From the Sun', 'It never stops, and it reaches far beyond the planets.
Footage: NASA', 'Education', 225, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/solar-wind.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/solar-wind.jpg?v=2'),
    (30, 'da7a0000-0000-4000-8000-000000000178', 'da7ac4a0-0000-4000-8000-000000000002', 'Who Else Lives on the Space Station?', 'Mice, fruit flies and microbes, all of them part of the science.
Footage: NASA', 'Education', 286, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/station-microbes.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/station-microbes.jpg?v=2'),
    (31, 'da7a0000-0000-4000-8000-000000000179', 'da7ac4a0-0000-4000-8000-000000000002', 'How Heat Moves, Explained Inside the Space Station', 'From spacesuits to ocean currents.
Footage: NASA', 'Education', 257, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/heat-transfer.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/heat-transfer.jpg?v=2'),
    (32, 'da7a0000-0000-4000-8000-000000000180', 'da7ac4a0-0000-4000-8000-000000000002', 'The Scientist Who Grows Salad for Astronauts', 'Fresh greens for the way to Mars, and why packed food is not enough.
Footage: NASA', 'Lifestyle', 320, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/plant-scientist.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/plant-scientist.jpg?v=2')
) as c(place, id, owner, title, description, category, duration, url, cover)
on conflict (id) do nothing;

do $$
declare added integer := (
    select count(*) from public.videos v join public.profiles p on p.id = v.user_id
    where v.id::text between 'da7a0000-0000-4000-8000-000000000148' and 'da7a0000-0000-4000-8000-000000000180'
      and not v.file_missing and p.id::text like 'da7ac4a0-0000-4000-8000-%'
      and v.url like 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/info/%'
);
begin
    if added <> 33 then raise exception 'expected 33 informative clips, found %', added; end if;
end $$;

commit;
