# YesHesi · Pacific Loop

## Current build

The [player guide](README.md) covers the current roster, settings and controls. The earlier build notes below document the changes that led here.

### Garage rewards and mobile performance

Daily goals reserve an unowned item from the current garage. An early Formula finish checks other offers before it issues the power upgrade. The game records the goal, the item and the credits together. The collection retains each award across daily resets. Run `node tools/prize-test.mjs` to exercise each previous save state and exhaust the collection.

The Chromebook setting looks for eight late frames out of ten usable intervals before its first one-second review. Four consecutive slow review periods at a reduced resolution can save one local hint containing the canvas area and timestamp. It expires after a week, only applies to similar canvas sizes and clears when the view can again sustain a sharp picture. Steering and physics use the original clock.

The player’s chase mesh submits solid triangles in depth order before transparent surfaces. The glass, badges, grille and lights retain their relative order. The pickup uses a folded 35-slat cargo shutter in the garage. A filtered representation keeps the seals from flashing as the camera moves. The instrument displays use their original display colors without making the GPU convert a changing canvas twice. This applies to the unlit screens and projected speed readout. The lighting on the dashboard, wheel and seats is independent.

For a paired stress run, set `QUALITY=1`, `LIVE_DIALS=1` and `WORLD_SCALE=0.6875` before running `node tools/benchmark.cjs` against two localhost URLs. Use `REPLAY_HEIGHT=610` or `768` for the two 1366-wide test windows. The results distinguish rendering cost, CPU submission time and display intervals. These numbers do not predict the frame rate of a different device.

### Night lighting

The road and car shaders share a metric lamp layout. Window brightness comes from each elevation. Cold office glass can reflect the moving sky while warm interior lights illuminate the façades. Streetlight reflections use the height and spacing of the actual fixture rows. The hood transitions through the same tunnel entrances as the environment. Lamps on passing vehicles add color to the body. Taillight streaks respond to surface water and brake pressure. Contact, light pools and spray are instanced together.

The sky uses a view-dependent dome and a second cloud layer driven by wind, distance travelled and storm intensity. The skyline has slower parallax than roadside structures. New sky, tower, canopy and grandstand artwork, and eight independent livery prints, were made with Image Gen for this build. The launch reel is a capture of the game. Lobby photos, gauges and time displays are kept separate from art.

Chromebook and Adaptive schedule the mirror, reflection probe and wet road on different frames. Cars in secondary views need only a silhouette. Most of the cabin uses two consolidated groups for the fixed fittings and steering assembly. Trim grain lives on separate mipmapped texture layers and each panel retains its own color, gloss and specular response. The driver instruments and mirror stay independent. A highlight curve keeps white paint below clipping. The final image uses the adjacent samples to resolve the roofline separately from the peripheral speed blur.

The main view reuses up to 22 slots for distant undamaged traffic. Each slot stores the car silhouette once. The renderer updates the transforms, paint and lamps every frame. When the depth order changes it writes the sorted indices for the same geometry so the glass still blends from back to front. An impact or a close car switches to an individual draw.

The adaptive budget looks at sustained frame rate. On lower presets, once both reflection targets have valid frames, the earliest deadline wins when the wet road and either the paint or the rearview mirror request a refresh together. The delayed view keeps its deadline so a slow frame cannot starve it. A single long compilation frame doesn't force a lower resolution. The frame counter and benchmark keep the full interval. Both driving and map positions advance together between simulation ticks and revert together before the next physics step.

The rear image in the cabin uses the road renderer's display color directly. The mirror estimates surface glare from the top of the same view on wet roads. The moving wheels and machined exhaust tips share vertex rings across sectors, keeping their hard edges and removing zero-area triangles at the hubs.

### Traffic and multiplayer

[Traffic 2.0](https://nohesi.gg/garage/huge-traffic-2-0-update-1-v3vx3gh) informed the yielding, following and overtake behavior. Each driver in YesHesi checks available lanes on a staggered clock. Wrecks, closing speed, indicator lead time and possible conflicts with simultaneous mergers affect the decision. Steering edges are queued against the 100 Hz highway simulation. The top map shares the rendered cars’ longitudinal and lateral positions and the contact hull dimensions.

Up to six guests connect to one highway host. Pose packets carry timestamps and sequence numbers. Clients interpolate a short history, estimate movement across short gaps and skip stale cars in collision checks. A regroup starts a new motion history. Between slow display frames the host checks the path of a closing car to keep a bumper hit from turning into a missed impact. Traffic follows each occupied stretch of road. Nearby drivers share a compact 17-byte update per vehicle. When the group spreads out, 19-byte updates carry absolute positions and preserve vehicle identity across splits and merges. Player names, picture numbers and visual options travel with the roster. A single 640 × 640 WebP sheet contains all 16 original driver pictures. The chosen number stays in local storage, with a stable fallback for older saves. No image uploads or generation run during play. A solo driver can upgrade to a room without restarting the run. Invitations and the public match queue expire separately from the active session.

### Road cars and Formula

The three additional road cars are original interpretations informed by the [Jesko Absolut specifications](https://www.koenigsegg.com/technical-specifications-jesko-absolut), [Venom F5 specifications](https://www.ultimatecarpage.com/spec/8081/Hennessey-Venom-F5.html) and [Tuatara specifications](https://sscnorthamerica.com/model/tuatara). Top speeds, tuning, steering, collision deformation and synthesized sound are game parameters. The 911 Turvo S has reworked fenders, inset four-point lighting and a shaped rear valance. Each car keeps its save slot across display-name changes.

The circuit is an original 3D interpretation of [Monza](https://www.formula1.com/en/information/italy-autodromo-nazionale-monza.FiJN1jnQlRLeHqOxIt13m) using a [licensed centerline](drive/CIRCUIT-LICENSE.txt). Drivers control their own heading. Surface, camber, load and speed feed grip and braking. The CPU pilot has its own target line, braking and passing strategy. The four open-wheel designs draw on the [FIA regulations](https://api.fia.com/system/files/documents/fia_2026_f1_regulations_-_section_c_technical_-_iss11_-_2025-02-26.pdf#page=11) and the [MCL40](https://www.mclaren.com/racing/formula-1/2026/mcl40-launch/), [W17](https://www.mercedesamgf1.com/news/mercedes-amg-f1-2026-challenger-w17-revealed) and [RB22](https://www.redbullracing.com/int-en/races/season-launch-2026/season-launch-2026-recap) reveals. All geometry and liveries were made for this game.

The circuit projects the grandstands, trusses, barriers and actual tree silhouettes along a common sun direction. A single-channel texture stores the result on first entry. The road and four Formula liveries use that texture at their own world positions. Each car's existing underbody pass also projects its tires, sidepods and wings over the surface. The shadow follows the banking and fades when scenery already blocks the sun.

## Earlier production brief

Build an original highway driving game that opens in a browser and still plays with the network disabled. The first screen is a working showroom. Give the player a clear view of their car, fast switching across sixteen distinct silhouettes, and a single Drive action. Remember each car’s paint, finish, livery, accents, badges, wheels, glass tint and spoiler. Keep the Wackhawk, Dinero, Hellcat and Vivet recognizable through proportions and detail even with all marks switched off.

Make a clean pass at speed feel earned. Signal traffic intentions, test space before a lane change, track side clearance through a pass and reward a narrow gap only once the cars clear each other. Provide free driving, a repeatable 90-second daily challenge, automatic and manual shifts, two handling presets and local records. Let players control density and traffic speed. Communicate changes through body motion, the sound of engine load, reflected brake lights and a short HUD response.

Keep the road readable against a layered city, bridge, two tunnels and a wooded ridge. Use independent building sections, light patterns and depth changes. Give roadside objects the same scrutiny as the skyline. Make dry pavement, a wet road after rain, active rain, coastal fog and a storm visibly different at the same location. Add effects in order of value to the driver and reduce reflection resolution, view distance and post-processing first on slower machines.

Check camera clearance, transparent cabins, panel seams, lamp fit, all wheel and wing variants, roadside geometry, traffic transitions and offline startup. Measure frame times. Test game logic separately from rendering. A physical ChromeOS run remains the final hardware check.

## What informed the design

I reviewed sampled frames and audio at selected moments. The footage is reference material. None of the clips or their soundtracks are bundled.

### Driving and traffic

[No Hesi](https://nohesi.gg/) and its [launcher](https://nohesi.gg/garage/no-hesi-launcher-mm7ke7q) describe traffic settings, cars, maps, rankings and online rooms. Traffic V2, Traffic 2.0 and 110 V2 appear under different names in the footage. I kept the references separate.

| Reference | Observation and design choice |
| --- | --- |
| [Traffic V2 Legacy at 0:58](https://www.youtube.com/watch?v=3Rm45lSp0ac&t=58s) | The relative speed of near cars sells the pass. The tunnel at 1:26 changes how the road reads. YesHesi changes light and sound at tunnel entries. |
| [Traffic 2.0 at 0:29](https://www.youtube.com/watch?v=_o5Fq9DpSCE&t=29s) | A high-beam request gives the player a way to interact with traffic. The AI checks the target lane twice and signals before moving. |
| [110 V2 at 3:07](https://www.youtube.com/watch?v=XiNOP0YMiKQ&t=187s) | Shoulders and greenery give useful speed cues. The loop has close reflectors, segmented walls, drains, rails, trees and a second road level. |
| [Driving audio at 1:22](https://www.youtube.com/watch?v=qmaKUeGrQFE&t=82s) | Engine pitch drops during shifts. The game synthesizes combustion pulses, wind, tire noise, nearby passes and tunnel echoes with Web Audio. |
| [Paint at 0:40](https://www.youtube.com/watch?v=XhtKB4kdOYQ&t=40s) and [selection at 0:48](https://www.youtube.com/watch?v=SdKoqtlowtQ&t=48s) | Keep the selected car visible while tuning. Show actual road and weather previews. |
| [Scoring at 3:34](https://www.youtube.com/watch?v=C7fFfJSS2QU&t=214s), [quick controls at 0:31](https://www.youtube.com/watch?v=Ln2zfS9ewe0&t=31s) and [traffic prediction at 1:40](https://www.youtube.com/watch?v=D6i27Z6zQvM&t=100s) | Short feedback for a clean pass, live lane radar and a chain timer preserve the view ahead. |

In [a discussion about physics](https://www.reddit.com/r/assettocorsa/comments/1qcycvm/no_hesi_needs_actual_realistic_physics/) players praised traffic and activity but criticized the way some cars sound and handle. In [a second discussion](https://www.reddit.com/r/assettocorsa/comments/1mw66e3/why_alot_of_people_despise_nohesi/) players disagreed about the grip and accessibility. These are individual reactions. I kept the responsive Sport setting and offered Street with lower lateral grip, eased steering, braking load and weather-dependent traction. YesHesi supports two-driver online free drive. Classic retains the original larger room system.

### Why some viral cars look better

The references were identified from a [collection of game clips](https://agentplugins.pro/ai-games/gpt-6-3-astra/). No specific post was supplied. I watched several candidates including [Bayside Cut](https://x.com/_MaxBlade/status/2131582084250567106) and the [Shibuya driving experiment](https://agentplugins.pro/ai-games/gpt-6-3-astra/shibuya-open-world-driving-game/).

[LINEA GT](https://x.com/skirano/status/2131468244158726622) shows the showroom near 0:07, wet running near 0:22 and a bridge near 0:30. The strongest cue is how a highlight moves along a shoulder and wheel arch. [SHUTO / EDENFALL](https://x.com/TokenGremlin/status/2132062028676112460) shows city reflections at 0:16 and a side-view color change around 0:39. The [reported workflow](https://amusehall.com/games/shuto-edenfall/) describes Blender projects generated with Python and synthesized sound. I could not independently verify the complete development history of these posts.

YesHesi builds curved body panels, window openings, pillars, interior parts, lamp housings, door hardware and trim in Blender. The game adds rotating wheels and spoilers and captures the surroundings in a cube map. A separate mirrored pass makes the road reflect changing traffic. The distant skyline and foliage use texture layers. Repeated materials and a finite loop are deliberate performance constraints.

### Four reference builds

- **Wackhawk** draws on the [Trackhawk walkaround](https://www.youtube.com/watch?v=8ZQLxENkC3k) at 0:05, 0:16 and 0:35, [vehicle specifications](https://www.caranddriver.com/jeep/grand-cherokee-trackhawk/specs) and the [head and lettering grille badge](https://www.blackopsautoworks.com/products/srt-hawk-head-grille-badge). The game uses a wolf, a WRT grille mark and a roof-mounted spoiler.
- **Dinero** uses the [Camaro ZL1 1LE walkaround](https://www.youtube.com/watch?v=412Ev9NGXyc) at 0:10, 0:20 and 1:00 for its hood, cooling openings and wing. The [fender lettering](https://gscreations.com/6th-gen-chevrolet-camaro-chrome-or-black-oem-fender-badge-w-logo-set-of-2/) informed the narrow tricolor insert. The car has a bull emblem.
- **Vivet** takes cues from the [Stingray walkaround](https://www.youtube.com/watch?v=NuUXGabtbJA) at 0:18, 0:27, 0:36 and 0:54. The [crossed flag emblem](https://accessories.chevrolet.com/product/front-crossed-flags-emblem-in-carbon-flash-metallic-86563245) informed the red and checkered inserts in the original split chevron.

- **Hellcat** takes its wide arches, front openings and continuous rear light from the [Charger widebody walkaround](https://www.youtube.com/watch?v=KqvQnZAtbFU) at 0:22, 0:33, 0:55 and 1:18. A black cat and lettering follow the rear quarter. Only this car and the Wackhawk get large side vinyl. The other cars use small emblems.

The [Traffic 2.0 update](https://nohesi.gg/garage/huge-traffic-2-0-update-1-v3vx3gh) and [Series 7 modes](https://nohesi.gg/garage/traffic-2-fixed-series-7-game-modes-dvmm2cp) informed the yield request, aborting an unsafe merge, scoring and timed runs. In [Big Bodies at 3:15](https://www.youtube.com/watch?v=WDq9jOU3h4o&t=195s), the driver reverses steering between a red car and a white one. The game checks for consecutive close passes on opposite sides and cancels the bonus on impact. [Daylight footage at 3:05](https://www.youtube.com/watch?v=WNrSADrWq4Y&t=185s) informed the chase view, contact shadows and brake lights.

### Assets and credits

All car meshes and game logic were built for this project. Image Gen supplied the new sky, façade and tree atlases and nine chrome emblem designs and the two vinyl motifs. The game uses original fictional marks. No prior game textures are loaded by YesHesi. The project includes the MIT license for Three.js and the OFL notices for Geist and Instrument Serif. The garage uses selected design tokens, motion and chrome controls from the owner's interface kit. No private channel footage or channel artwork is included.

New [Poly Haven CC0](https://polyhaven.com/license) material sources include [asphalt](https://polyhaven.com/a/asphalt_02), [concrete wall](https://polyhaven.com/a/concrete_wall_004), [leather](https://polyhaven.com/a/fabric_leather_01), [tile](https://polyhaven.com/a/square_tiled_wall), [chipped concrete](https://polyhaven.com/a/chipped_concrete) and [concrete panels](https://polyhaven.com/a/concrete_panels).


## Checks on the packaged game

Chrome ran the standalone HTML with its network disabled. The browser exercise loaded every vehicle, accelerated, changed views, started all six districts and five weather conditions, checked a saved build after reload and retried a daily run. The simulation tests cover 20 full 90-second scenarios at a 100 Hz step. The model tests validate the dimensions and triangle indices of all ten detailed shells and ten traffic versions. The browser test also cycled through all 60 car and rim combinations.

The cabin uses a separate perspective camera, steering assembly, rotating pointers, an in-world display, a rear camera rendering to a mirror texture and head movement from the physics. The road camera responds to speed, countersteer and suspension. Wall scrapes and traffic impacts drive different spring impulses. The sparks and dust are depth tested. Eight body zones drive local mesh deformation until the driver repairs the vehicle or traffic recycles. The simulation uses oriented rectangles, mass, friction and angular impulses. This approximates sheet metal damage without a soft-body solver.

The Chromebook preset reduces the render buffer as needed, renders the rear mirror at a lower rate, limits rain and reflection updates and uses a lightweight five-tap image filter. Both driving modes still simulate at 100 Hz when rendering keeps up with the fixed-step accumulator. Steering stays local in a room. The host transmits the traffic state separately from the faster player updates. Clients reject stale position packets, estimate travel in transit and ease small position corrections.

Physical ChromeOS performance, battery use, real controller behavior and cross-network latency remain unverified. Desktop CPU slowdown does not change the GPU.

## Sixteen-car build

The first six cars use fictional specifications. The next ten have dry performance targets informed by Car and Driver instrumented tests, with estimates for missing values. These are game approximations. Sport adds assistance and lateral authority. See tools/dynamics-test.mjs for the 100 Hz standing launch, stopping and speed checks.

Wackhawk — https://www.caranddriver.com/reviews/a15078588/2018-jeep-grand-cherokee-trackhawk-full-test-review/

Dinero — https://www.caranddriver.com/reviews/a15097562/2017-chevrolet-camaro-zl1-test-review/

Vivet — https://www.caranddriver.com/reviews/a29462701/2020-chevy-corvette-by-the-numbers/

Hellcat — https://www.caranddriver.com/reviews/a30622605/2020-dodge-charger-hellcat-widebody-by-the-numbers/

Alpen R — https://www.caranddriver.com/reviews/a32065924/2021-porsche-911-turbo-s-drive/

Avantor 6 — https://www.caranddriver.com/reviews/a69619676/2026-audi-rs6-avant-performance-test/

Kaizen 35 — https://www.caranddriver.com/reviews/a23405694/2018-nissan-gt-r-by-the-numbers/

Chicane 16 — https://www.caranddriver.com/news/a35105452/bugatti-chiron-tested-quickest-car-ever/

Volt S — https://www.caranddriver.com/reviews/a38423992/2021-tesla-model-s-plaid-by-the-numbers/

Cyphertruck — https://www.caranddriver.com/reviews/a60115630/2024-tesla-cybertruck-beast-test/

Motion and timbre study on YouTube used hAEovJf_2mo, bC7k-V1EENg, SzPoPTNfDbs, Rl074svYSEw, i9Mq9GMi0QA and 6ndDlN6X-lM. The game synthesizes its own engine, motor and road sound. Video sources are not bundled.


## Stainless pickup and instruments

The Cyphertruck is an original hard-surface mesh built in Blender from folded panels. The [manufacturer's dimensions](https://www.tesla.com/ownersmanual/cybertruck/en_us/GUID-12A976DD-EB60-431B-AFF1-5A37E95006DB.html) guided body length, height, track, wheelbase, mirror width and unequal overhangs. The wheel centres, tread contact, steering, skid tracks and impact bounds share metre-based sizes. The digital model approximates a fixed ride height. It does not simulate the production vehicle's adjustable suspension.

The [side view](https://www.youtube.com/watch?v=IUDZ-H6IP3A&t=119s) informed the arch cuts and spoke covers. The [front](https://www.youtube.com/watch?v=x6obSoVNKYc&t=2s) and [rear](https://www.youtube.com/watch?v=x6obSoVNKYc&t=19s) guided lamp and bumper placement. The [cabin walkaround](https://www.youtube.com/watch?v=9MJ_awZe-RQ&t=168s) and [night lighting demonstration](https://www.youtube.com/watch?v=TwjmE0CHj08&t=1s) guided the angular steering rim, light reveal, cabin tablet and light bar. These videos were used for reference only.

The driving HUD uses Michroma for live numbers and Geist for secondary information. The Michroma Open Font License is in `drive/michroma-LICENSE.txt`. The map and cockpit use one original frosted glass sprite, tinted and cached in four states. Markers follow physical X and distance. Width is deliberately reduced for close passes. The pickup display shows live speed, simulated power, points and nearby cars.

Run `node tools/pickup-test.mjs` to verify the exported bounds and all six wheel options. For a fast pickup-only asset export, pass `-- --truck-only` after Blender's script argument. Run the full export before releasing the Blender scene.

## City and streaming

The street and tower materials use an original 3 × 6 atlas of eighteen generated elevations. Upper and lower walls are separate, with hotel entrances, balconies, fire escapes, office glass, warehouses, vehicle decks and mechanical rooms. White and warm highlights follow real interior details in the texture. Transparent acoustic screens draw after the solid buildings in their chunk. This keeps material changes inside the existing batch.

The garage starts with the selected detailed mesh, then loads another on selection. It can use the driving mesh while waiting. A four-car cache limits the number of decoded showroom meshes. No network code is needed to do this in the single-file copy, which embeds every model.

## Coachwork and cabin inspection

These nine bodies use the published test car's length, width, height and wheelbase. Taper, hard points, seating and trim are visual estimates. The designs are original meshes and badges. The references below link to dimensions and selected walkaround frames. No reference footage ships with the models.

| Vehicle and dimensional reference | Walkaround cues |
| --- | --- |
| [Wackhawk](https://www.caranddriver.com/reviews/a15078588/2018-jeep-grand-cherokee-trackhawk-full-test-review/) | [0:05](https://www.youtube.com/watch?v=8ZQLxENkC3k&t=5s) · [0:17](https://www.youtube.com/watch?v=8ZQLxENkC3k&t=17s) · [0:38](https://www.youtube.com/watch?v=8ZQLxENkC3k&t=38s) · [1:29](https://www.youtube.com/watch?v=8ZQLxENkC3k&t=89s) |
| [Dinero](https://www.caranddriver.com/reviews/a15097562/2017-chevrolet-camaro-zl1-test-review/) | [0:14](https://www.youtube.com/watch?v=412Ev9NGXyc&t=14s) · [0:35](https://www.youtube.com/watch?v=412Ev9NGXyc&t=35s) · [0:55](https://www.youtube.com/watch?v=412Ev9NGXyc&t=55s) · [1:09](https://www.youtube.com/watch?v=412Ev9NGXyc&t=69s) |
| [Vivet](https://www.caranddriver.com/reviews/a29462701/2020-chevy-corvette-by-the-numbers/) | [0:10](https://www.youtube.com/watch?v=NuUXGabtbJA&t=10s) · [0:20](https://www.youtube.com/watch?v=NuUXGabtbJA&t=20s) · [0:41](https://www.youtube.com/watch?v=NuUXGabtbJA&t=41s) · [1:20](https://www.youtube.com/watch?v=NuUXGabtbJA&t=80s) |
| [Hellcat](https://www.caranddriver.com/reviews/a30622605/2020-dodge-charger-hellcat-widebody-by-the-numbers/) | [0:04](https://www.youtube.com/watch?v=KqvQnZAtbFU&t=4s) · [1:04](https://www.youtube.com/watch?v=KqvQnZAtbFU&t=64s) · [1:28](https://www.youtube.com/watch?v=KqvQnZAtbFU&t=88s) · [1:40](https://www.youtube.com/watch?v=KqvQnZAtbFU&t=100s) |
| [Alpen R](https://www.caranddriver.com/reviews/a32065924/2021-porsche-911-turbo-s-drive/) | [0:00](https://www.youtube.com/watch?v=3caKptYv7hw&t=0s) · [1:04](https://www.youtube.com/watch?v=3caKptYv7hw&t=64s) · [2:30](https://www.youtube.com/watch?v=3caKptYv7hw&t=150s) · [2:51](https://www.youtube.com/watch?v=3caKptYv7hw&t=171s) |
| [Avantor 6](https://www.caranddriver.com/reviews/a69619676/2026-audi-rs6-avant-performance-test/) | [0:10](https://www.youtube.com/watch?v=lWAIW-n31NM&t=10s) · [3:25](https://www.youtube.com/watch?v=lWAIW-n31NM&t=205s) · [8:05](https://www.youtube.com/watch?v=lWAIW-n31NM&t=485s) · [11:34](https://www.youtube.com/watch?v=lWAIW-n31NM&t=694s) |
| [Kaizen 35](https://www.caranddriver.com/reviews/a23405694/2018-nissan-gt-r-by-the-numbers/) | [0:09](https://www.youtube.com/watch?v=4tZmT-07pHk&t=9s) · [0:21](https://www.youtube.com/watch?v=4tZmT-07pHk&t=21s) · [1:00](https://www.youtube.com/watch?v=4tZmT-07pHk&t=60s) · [2:47](https://www.youtube.com/watch?v=4tZmT-07pHk&t=167s) |
| [Chicane 16](https://www.caranddriver.com/news/a35105452/bugatti-chiron-tested-quickest-car-ever/) | [1:30](https://www.youtube.com/watch?v=XTfMcy4QP6c&t=90s) · [6:10](https://www.youtube.com/watch?v=XTfMcy4QP6c&t=370s) · [7:16](https://www.youtube.com/watch?v=XTfMcy4QP6c&t=436s) · [8:18](https://www.youtube.com/watch?v=XTfMcy4QP6c&t=498s) |
| [Volt S](https://www.caranddriver.com/reviews/a38423992/2021-tesla-model-s-plaid-by-the-numbers/) | [0:04](https://www.youtube.com/watch?v=wF_N985Bfa4&t=4s) · [1:35](https://www.youtube.com/watch?v=wF_N985Bfa4&t=95s) · [2:14](https://www.youtube.com/watch?v=wF_N985Bfa4&t=134s) · [3:01](https://www.youtube.com/watch?v=wF_N985Bfa4&t=181s) |

Use Interior or I in the garage, then C to switch views. Left and right change car. Up and down change upholstery while inspecting seats. Drag to look around, scroll to zoom and press Escape to go back. On a standard gamepad use the top face button, bottom face button, directional pad and right face button respectively. The left stick and triggers control the view. Each car keeps its own choice.

The shape stations in `tools/patterns.py` feed both the Blender mesh and the generated attachment data in `drive/fitment.js`. Run the full Blender export to regenerate the source scene and both detail levels. For fast iteration add `-- --models=6,8` after the script argument to export individual car meshes. Run `node tools/fleet-test.mjs` to check the nine cars, including factory and custom running gear, body size, badge positions and lamp anchors. The six launch cars still use their original meshes.

## Cockpit and performance

On turns, a steering spoke can cover the speedometer. The optional windshield display follows steering input, with a brief hold on direction changes. The settings are On turns, Always and Off. The display shares the units of the cluster. The Vivet, Chicane 16 and Volt S use the secondary screen for lateral acceleration from the handling simulation. Other dashboards show live engine speed.

The start screen and updated film use captures of the game. The loading messages follow the actual renderer, asset and scene stages. The game prepares the first map and gauge art during garage idle time. Engine sound synthesis computes the common harmonic envelope once per buffer and retains the timing, level and seeded noise of each ignition.

The nine bodies have an additional traffic silhouette in `drive/road-cars.js`. Each silhouette follows the original section curves in `drive/fitment.js`. The detailed traffic model stays on screen to 49 m on the Chromebook preset and 78 m at higher quality. In the lower resolution wet-road reflection the switch is at 24 m. The render pass restores the visible geometry. The six launch cars keep their original body, preview and traffic assets.

For a repeatable geometry comparison place four vehicles at 49.2 m and four at 66.2 m, one per lane in each row, in a fixed 1366 × 768 wet chase scene. Cycle through three groups of eight bodies starting at car IDs 6, 9 and 12, wrapping at 14. In the three matched main renders the triangle count fell from 459,275 to 154,112 when compared with forcing the older detail range. The comparison measures geometry in a controlled stress case. Frame rates depend on the device. Physical ChromeOS performance depends on graphics hardware, browser and thermal limits.
