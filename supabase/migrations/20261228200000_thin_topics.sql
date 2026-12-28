-- Adds 55 clips for the topics that had the fewest, that play from Cloudflare R2, spread over Datariot's five topic channels
-- (made in 20261227234500_cloudflare_clips.sql). Ids match src/lib/feed/backupClips.ts.
-- Only adds rows. To undo: delete from public.videos where id::text between 'da7a0000-0000-4000-8000-000000000181' and 'da7a0000-0000-4000-8000-000000000235';
begin;

insert into public.videos (id, title, description, category, duration, url, s3_url, thumbnail_url, user_id, created_at, uploaded_at, hashtags, tags, upload_metadata)
select c.id::uuid, c.title, c.description, c.category, c.duration, c.url, c.url, c.cover, c.owner::uuid,
       -- One minute apart, so "newest first" keeps the hand-made order.
       now() - make_interval(mins => c.place), now(), '{}'::text[], '{}'::text[], '{"source":"cloudflare-r2"}'::jsonb
from (values
    (0, 'da7a0000-0000-4000-8000-000000000181', 'da7ac4a0-0000-4000-8000-000000000002', 'The Robot Snake Built to Crawl Into Alien Oceans', 'NASA’s EELS learns to move on sand, snow and ice before anyone sends it to a moon of Saturn.
Footage: NASA', 'AI', 125, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/eels.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/eels.jpg?v=2'),
    (1, 'da7a0000-0000-4000-8000-000000000182', 'da7ac4a0-0000-4000-8000-000000000005', '256 Bots, One Arena, Total Chaos', 'A deathmatch nobody could possibly follow, in the open-source shooter Xonotic.
Excerpt from a video by Miloslav Číž, CC BY-SA 4.0, via Internet Archive', 'E-sports', 175, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/bots256.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/bots256.jpg?v=2'),
    (2, 'da7a0000-0000-4000-8000-000000000183', 'da7ac4a0-0000-4000-8000-000000000003', 'When Can an Immigrant Vote in a US Election?', 'From green card to citizenship, step by step, in under two minutes. News explainer from 2024.
Video: Voice of America, public domain', 'Politics', 104, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/vote.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/vote.jpg?v=2'),
    (3, 'da7a0000-0000-4000-8000-000000000184', 'da7ac4a0-0000-4000-8000-000000000003', 'Old Race Cars, a Dirt Track and Drivers Who Won’t Retire', 'Cars from the 1930s to the 1960s race at a country fair in Pennsylvania. News from 2017.
Video: Voice of America, public domain', 'Sport', 74, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/antique.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/antique.jpg?v=2'),
    (4, 'da7a0000-0000-4000-8000-000000000185', 'da7ac4a0-0000-4000-8000-000000000001', 'Did the Moon Form in Just a Few Hours?', 'A detailed simulation offers a new answer to a very old question.
Footage: NASA', 'Debate', 111, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/moonorigin.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/moonorigin.jpg?v=2'),
    (5, 'da7a0000-0000-4000-8000-000000000186', 'da7ac4a0-0000-4000-8000-000000000005', 'Hunting a Rogue Rider Through a Neon City', 'A first run at a free platform game set in the year 2078.
Excerpt from “Hunt For The Shadow Rider” by Chris Were, CC BY 4.0, via Internet Archive', 'Gaming', 190, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/hunt.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/hunt.jpg?v=2'),
    (6, 'da7a0000-0000-4000-8000-000000000187', 'da7ac4a0-0000-4000-8000-000000000002', 'What Actually Happens Inside a Microwave Oven', 'An engineer takes one apart and shows where the heat comes from.
Video: Bill Hammack, engineerguy.com, CC BY 3.0', 'Engineering', 311, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/microwave.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/microwave.jpg?v=2'),
    (7, 'da7a0000-0000-4000-8000-000000000188', 'da7ac4a0-0000-4000-8000-000000000001', 'Trump Calls the Space Station From Mission Control', 'NASA says no sitting president had called from the control room in Houston before. August 2026.
Footage: NASA', 'Politics', 89, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/trumpiss.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/trumpiss.jpg?v=2'),
    (8, 'da7a0000-0000-4000-8000-000000000189', 'da7ac4a0-0000-4000-8000-000000000002', 'The Clever Machine Hidden in a Click Pen', 'Press once to write, press again to stop. Here is the trick in between.
Video: Bill Hammack and team, engineerguy.com, CC BY 3.0', 'Logic', 283, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/pen.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/pen.jpg?v=2'),
    (9, 'da7a0000-0000-4000-8000-000000000190', 'da7ac4a0-0000-4000-8000-000000000001', 'Students Race the Moon Buggies They Built Themselves', 'NASA’s 2024 rover challenge in Huntsville: pedal hard, and hope the wheels stay on.
Footage: NASA', 'Sport', 190, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/roverrace.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/roverrace.jpg?v=2'),
    (10, 'da7a0000-0000-4000-8000-000000000191', 'da7ac4a0-0000-4000-8000-000000000005', 'A SuperTuxKart Speedrun of Nessie’s Pond', 'One lap plan, no room for mistakes, in the open-source kart racer.
Video: Benrob0329, CC BY-SA 4.0, via Internet Archive', 'E-sports', 56, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/nessie.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/nessie.jpg?v=2'),
    (11, 'da7a0000-0000-4000-8000-000000000192', 'da7ac4a0-0000-4000-8000-000000000002', 'Your First Ride on a Bus With No Driver', 'A shuttle in a California business park stops, turns and waits on its own. News from 2017.
Video: Voice of America, public domain', 'AI', 135, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/busca.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/busca.jpg?v=2'),
    (12, 'da7a0000-0000-4000-8000-000000000193', 'da7ac4a0-0000-4000-8000-000000000003', 'Should Delivery Riders Lose Their Electric Bikes?', 'New York’s riders say they cannot earn a living without them. News from 2018.
Video: Voice of America, public domain', 'Debate', 161, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/ebike.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/ebike.jpg?v=2'),
    (13, 'da7a0000-0000-4000-8000-000000000194', 'da7ac4a0-0000-4000-8000-000000000005', 'A Penguin, a Green World and a Lot of Jumping', 'A playthrough of a small free 3D platformer about Tux.
Excerpt from “Let’s play Tux!” by Kelvin Shadewing, CC BY-SA 4.0, via Internet Archive', 'Gaming', 170, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/tux.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/tux.jpg?v=2'),
    (14, 'da7a0000-0000-4000-8000-000000000195', 'da7ac4a0-0000-4000-8000-000000000001', 'Which Football Spins Best in Zero Gravity?', 'An astronaut spins three balls to show how the spread of weight changes everything.
Footage: NASA', 'Sport', 144, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/distmass.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/distmass.jpg?v=2'),
    (15, 'da7a0000-0000-4000-8000-000000000196', 'da7ac4a0-0000-4000-8000-000000000001', 'Kamala Harris Calls an Astronaut in Orbit', 'The vice president talks to Victor Glover aboard the space station. February 2021.
Footage: NASA', 'Politics', 175, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/harris.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/harris.jpg?v=2'),
    (16, 'da7a0000-0000-4000-8000-000000000197', 'da7ac4a0-0000-4000-8000-000000000002', 'The Hundred-Year-Old Machine That Does Maths With Gears', 'Meet a mechanical computer that takes waves apart by hand crank.
Video: Bill Hammack, engineerguy.com, CC BY 3.0', 'Logic', 208, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/fourier1.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/fourier1.jpg?v=2'),
    (17, 'da7a0000-0000-4000-8000-000000000198', 'da7ac4a0-0000-4000-8000-000000000002', 'The Garage That Parks Your Car for You', 'Leave it at the door in West Hollywood and a robot finds the space. News from 2016.
Video: Voice of America, public domain', 'AI', 99, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/park.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/park.jpg?v=2'),
    (18, 'da7a0000-0000-4000-8000-000000000199', 'da7ac4a0-0000-4000-8000-000000000005', 'Driving a Pickup Truck Flat Out Through the Forest', 'Gravel, blind corners and no mercy in the free game Stunt Rally.
Excerpt from “Stunt Rally” by Chris Were, CC BY 4.0, via Internet Archive', 'Gaming', 170, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/rally.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/rally.jpg?v=2'),
    (19, 'da7a0000-0000-4000-8000-000000000200', 'da7ac4a0-0000-4000-8000-000000000003', '3,000 Kilometres Across Australia on Nothing but Sunlight', 'The World Solar Challenge, seen from inside the teams. News from 2017.
Video: Voice of America, public domain', 'Sport', 119, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/solarrace.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/solarrace.jpg?v=2'),
    (20, 'da7a0000-0000-4000-8000-000000000201', 'da7ac4a0-0000-4000-8000-000000000003', 'Is Polar Ice Really Melting?', 'A NASA scientist gives the short answer, and explains how we know.
Footage: NASA', 'Debate', 77, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/polar.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/polar.jpg?v=2'),
    (21, 'da7a0000-0000-4000-8000-000000000202', 'da7ac4a0-0000-4000-8000-000000000002', 'How a Laser Works, Starting With the Very First One', 'What makes laser light different from any other light.
Video: Bill Hammack, engineerguy.com, CC BY 3.0', 'Engineering', 293, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/laser.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/laser.jpg?v=2'),
    (22, 'da7a0000-0000-4000-8000-000000000203', 'da7ac4a0-0000-4000-8000-000000000005', 'A Xonotic Duel, Explained by the Player', 'Two players, one map, and every choice talked through.
Excerpt from “Xonotic Duel: Draena vs MxCraven on Silent Siege” by Draena, CC BY-SA 4.0, via Internet Archive', 'E-sports', 180, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/xduel2.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/xduel2.jpg?v=2'),
    (23, 'da7a0000-0000-4000-8000-000000000204', 'da7ac4a0-0000-4000-8000-000000000003', 'The Travel Guide That Kept Black Americans Safe', 'The real Green Book listed the places that would welcome them. News from 2019.
Video: Voice of America, public domain', 'Politics', 146, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/greenbook.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/greenbook.jpg?v=2'),
    (24, 'da7a0000-0000-4000-8000-000000000205', 'da7ac4a0-0000-4000-8000-000000000001', 'Why a Flashlight Spins Differently Each Way', 'Two astronauts show the moment of inertia with things floating around the station.
Footage: NASA', 'Logic', 193, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/inertia.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/inertia.jpg?v=2'),
    (25, 'da7a0000-0000-4000-8000-000000000206', 'da7ac4a0-0000-4000-8000-000000000003', 'Indoor Karts That Feel Like the Real Thing', 'Helmets on: racers explain why they keep coming back. News from 2013.
Video: Voice of America, public domain', 'Sport', 155, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/kart.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/kart.jpg?v=2'),
    (26, 'da7a0000-0000-4000-8000-000000000207', 'da7ac4a0-0000-4000-8000-000000000002', 'Why Would Anyone Build a Soft Robot?', 'Two NASA engineers on machines that bend instead of break.
Footage: NASA', 'AI', 190, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/softrobot.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/softrobot.jpg?v=2'),
    (27, 'da7a0000-0000-4000-8000-000000000208', 'da7ac4a0-0000-4000-8000-000000000005', 'A Tiny Car Racer You Can Play for Free', 'A quick look at Yorg, an open-source racing game seen from above.
Excerpt from “A Quick Look At Yorg” by Chris Were, CC BY-SA 4.0, via Internet Archive', 'Gaming', 175, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/yorg.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/yorg.jpg?v=2'),
    (28, 'da7a0000-0000-4000-8000-000000000209', 'da7ac4a0-0000-4000-8000-000000000002', 'Why Are We Still Typing on QWERTY?', 'A faster keyboard has existed for decades. Here is why it never won.
Video: Bill Hammack, engineerguy.com, CC BY 3.0', 'Debate', 228, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/dvorak.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/dvorak.jpg?v=2'),
    (29, 'da7a0000-0000-4000-8000-000000000210', 'da7ac4a0-0000-4000-8000-000000000001', 'Her Office Is a Swimming Pool the Size of a Building', 'The NASA diver who helps astronauts rehearse spacewalks under water.
Footage: NASA', 'Lifestyle', 278, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/diver.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/diver.jpg?v=2'),
    (30, 'da7a0000-0000-4000-8000-000000000211', 'da7ac4a0-0000-4000-8000-000000000002', 'The Radioactive Trick Inside Your Smoke Detector', 'A tiny current, a little smoke, and a very loud alarm.
Video: Bill Hammack, engineerguy.com, CC BY 3.0', 'Engineering', 224, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/smoke.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/smoke.jpg?v=2'),
    (31, 'da7a0000-0000-4000-8000-000000000212', 'da7ac4a0-0000-4000-8000-000000000003', 'In Ohio, the Election Is About Jobs', 'People in a swing state explain what decides their vote. News from 2018.
Video: Voice of America, public domain', 'Politics', 146, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/ohio.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/ohio.jpg?v=2'),
    (32, 'da7a0000-0000-4000-8000-000000000213', 'da7ac4a0-0000-4000-8000-000000000005', 'An Arena Shooter Where You Can Run Up the Walls', 'A match in Red Eclipse, a free game with parkour and laser rifles.
Excerpt from “Red Eclipse: A New Take On The First Person Arena Shooter” by Chris Were, CC BY 4.0, via Internet Archive', 'Gaming', 170, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/redecl.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/redecl.jpg?v=2'),
    (33, 'da7a0000-0000-4000-8000-000000000214', 'da7ac4a0-0000-4000-8000-000000000001', 'Why Bridges Are Made of Triangles', 'An astronaut tests the strongest shape in building, aboard the space station.
Footage: NASA', 'Logic', 265, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/truss.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/truss.jpg?v=2'),
    (34, 'da7a0000-0000-4000-8000-000000000215', 'da7ac4a0-0000-4000-8000-000000000002', 'The Road That Warns Your Car About Danger', 'A test road in Virginia talks to the cars driving on it. News from 2014.
Video: Voice of America, public domain', 'AI', 152, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/smartroad.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/smartroad.jpg?v=2'),
    (35, 'da7a0000-0000-4000-8000-000000000216', 'da7ac4a0-0000-4000-8000-000000000003', 'She Rides Across Pakistan’s Mountains Alone', 'Three weeks on a motorbike to show that the road belongs to women too. News from 2017.
Video: Voice of America, public domain', 'Sport', 79, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/rare.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/rare.jpg?v=2'),
    (36, 'da7a0000-0000-4000-8000-000000000217', 'da7ac4a0-0000-4000-8000-000000000005', 'Does a Free Arena Shooter Still Hold Up?', 'A match in OpenArena, with a running verdict.
Excerpt from “Open Arena: How Well Does The Open Source Arena Shooter Hold Up” by Chris Were, CC BY 4.0, via Internet Archive', 'E-sports', 180, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/oachris.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/oachris.jpg?v=2'),
    (37, 'da7a0000-0000-4000-8000-000000000218', 'da7ac4a0-0000-4000-8000-000000000001', 'Could Astronauts Really Drink Water From the Moon?', 'NASA plans to drill for ice at the lunar south pole.
Footage: NASA', 'Debate', 100, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/moonwater.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/moonwater.jpg?v=2'),
    (38, 'da7a0000-0000-4000-8000-000000000219', 'da7ac4a0-0000-4000-8000-000000000005', 'A Whole City Built Out of Blocks', 'Shops, car parks and towers, made by players in the open-source game Minetest.
Video: “The Variety Of VE Creative” by Benrob0329, CC BY-SA 4.0. Music: “Night Owl” by Broke For Free, CC BY', 'Gaming', 210, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/minet.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/minet.jpg?v=2'),
    (39, 'da7a0000-0000-4000-8000-000000000220', 'da7ac4a0-0000-4000-8000-000000000001', 'The Room Where Astronauts Walk on a Virtual Moon', 'Treadmills, sand and VR headsets in Houston, before anyone goes for real.
Footage: NASA', 'Engineering', 170, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/apache.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/apache.jpg?v=2'),
    (40, 'da7a0000-0000-4000-8000-000000000221', 'da7ac4a0-0000-4000-8000-000000000003', 'Hundreds of Women, One Motorbike Ride', 'A campaign in Pakistan teaches women to ride, and to feel safe in the street. News from 2018.
Video: Voice of America, public domain', 'Politics', 95, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/wow.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/wow.jpg?v=2'),
    (41, 'da7a0000-0000-4000-8000-000000000222', 'da7ac4a0-0000-4000-8000-000000000002', 'Can Maths Get Every Child to School Faster?', 'Scientists use an algorithm to redraw the routes of yellow buses. News from 2017.
Video: Voice of America, public domain', 'Logic', 132, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/busnet.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/busnet.jpg?v=2'),
    (42, 'da7a0000-0000-4000-8000-000000000223', 'da7ac4a0-0000-4000-8000-000000000002', 'The Video Call of 1964 That Nobody Wanted', 'Was the PicturePhone a flop, or just fifty years early?
Video: Bill Hammack, engineerguy.com, CC BY 3.0', 'Debate', 239, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/picphone.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/picphone.jpg?v=2'),
    (43, 'da7a0000-0000-4000-8000-000000000224', 'da7ac4a0-0000-4000-8000-000000000005', 'Building a Small Empire, One Road at a Time', 'A first settlement in Widelands, a free strategy game.
Excerpt from “Widelands: A Free, Open Source Real Time Strategy Game” by Chris Were, CC BY 4.0, via Internet Archive', 'Gaming', 170, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/wide.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/wide.jpg?v=2'),
    (44, 'da7a0000-0000-4000-8000-000000000225', 'da7ac4a0-0000-4000-8000-000000000002', 'Seeing Invisible Drone Traffic in the Sky', 'Put on a headset and every flight path lights up above you.
Footage: NASA', 'AI', 121, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/ardrone.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/ardrone.jpg?v=2'),
    (45, 'da7a0000-0000-4000-8000-000000000226', 'da7ac4a0-0000-4000-8000-000000000001', 'The Man Who Keeps Astronauts in Shape', 'He has trained athletes and soldiers. Now his clients float.
Footage: NASA', 'Sport', 175, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/fitness.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/fitness.jpg?v=2'),
    (46, 'da7a0000-0000-4000-8000-000000000227', 'da7ac4a0-0000-4000-8000-000000000001', 'How Much Room Is There Inside the Space Station?', 'Area and volume, measured by the people who live in it.
Footage: NASA', 'Logic', 249, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/area.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/area.jpg?v=2'),
    (47, 'da7a0000-0000-4000-8000-000000000228', 'da7ac4a0-0000-4000-8000-000000000002', 'How Your Phone Knows Which Way Is Up', 'A tiny moving part in every smartphone, taken apart and explained.
Video: Bill Hammack, engineerguy.com, CC BY 3.0', 'Engineering', 264, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/accel.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/accel.jpg?v=2'),
    (48, 'da7a0000-0000-4000-8000-000000000229', 'da7ac4a0-0000-4000-8000-000000000005', 'One Human Against Some Very Tough Bots', 'A developer tests a new map in Liblast, an open-source shooter.
Video: Liblast project, CC BY-SA 4.0, via Internet Archive', 'E-sports', 236, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/liblast.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/liblast.jpg?v=2'),
    (49, 'da7a0000-0000-4000-8000-000000000230', 'da7ac4a0-0000-4000-8000-000000000003', 'The Great American Road Trip, Seen by New Arrivals', 'Immigrant families stop at Niagara Falls. News from 2017.
Video: Voice of America, public domain', 'Lifestyle', 128, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/roadtrip.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/roadtrip.jpg?v=2'),
    (50, 'da7a0000-0000-4000-8000-000000000231', 'da7ac4a0-0000-4000-8000-000000000003', 'What Will a Warmer Planet Change for People?', 'Rain, coastlines, food and oceans: a NASA scientist picks four things.
Footage: NASA', 'Debate', 82, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/humans.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/humans.jpg?v=2'),
    (51, 'da7a0000-0000-4000-8000-000000000232', 'da7ac4a0-0000-4000-8000-000000000002', 'Trucks That Follow Each Other Without Help', 'Japan tests convoys of big rigs that keep their own distance. News from 2018.
Video: Voice of America, public domain', 'AI', 72, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/bigrigs.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/bigrigs.jpg?v=2'),
    (52, 'da7a0000-0000-4000-8000-000000000233', 'da7ac4a0-0000-4000-8000-000000000005', 'Dodging Everything in an Old-School Space Shooter', 'A run through Chromium B.S.U., a free arcade classic.
Excerpt from “Chromium BSU: A Fast Paced, Arcade Style, Top Scrolling Space Shooter” by Chris Were, CC BY 4.0, via Internet Archive', 'Gaming', 180, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/bsu.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/bsu.jpg?v=2'),
    (53, 'da7a0000-0000-4000-8000-000000000234', 'da7ac4a0-0000-4000-8000-000000000005', 'A Pro-Style Arena Duel, With Commentary', 'Ehrees against Wolf-Snipe, called shot by shot.
Excerpt from “Openarena Aftershock Duel commentary: Ehrees vs Wolf-Snipe” by Draena, CC BY-SA 4.0, via Internet Archive', 'E-sports', 170, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/oaduel.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/oaduel.jpg?v=2'),
    (54, 'da7a0000-0000-4000-8000-000000000235', 'da7ac4a0-0000-4000-8000-000000000001', 'Where Does the Oxygen on the Space Station Come From?', 'Nothing is lost: an astronaut explains the conservation of mass.
Footage: NASA', 'Logic', 266, 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/mass.mp4', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/mass.jpg?v=2')
) as c(place, id, owner, title, description, category, duration, url, cover)
on conflict (id) do nothing;

do $$
declare added integer := (
    select count(*) from public.videos v join public.profiles p on p.id = v.user_id
    where v.id::text between 'da7a0000-0000-4000-8000-000000000181' and 'da7a0000-0000-4000-8000-000000000235'
      and not v.file_missing and p.id::text like 'da7ac4a0-0000-4000-8000-%'
      and v.url like 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/more3/%'
);
begin
    if added <> 55 then raise exception 'expected 55 clips, found %', added; end if;
end $$;

commit;
