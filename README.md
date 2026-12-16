# YesHesi

[Play YesHesi](https://icodewithvibes.github.io/yeshesi/)

An original WebGL 2 highway game. Choose one of sixteen cars, drag in the showroom to orbit, scroll to zoom and select Customize for per-car paint, wheel, tint, wing, badge and livery settings. The Garage tab offers a 3.456 km loop with six starting districts, a daily seeded 90-second run, three-minute Sprint, ten-minute Endurance, Cruise and free driving. Personal records are local. The daily traffic seed changes at UTC midnight. Settings and personal builds persist where the browser permits local storage.
## Look inside

Pick any car from Wackhawk through Cyphertruck, then click **Interior** or press **I**. Select **Seats** for six upholstery choices or **Cockpit** for the view from the wheel. Drag to look around and scroll to zoom. Left and right select a car. Press C to switch views and Escape to return to the garage. Each car remembers its seat color in this browser.

In the cockpit, a small speed readout appears on the windshield during turns and fades when you straighten out. In Settings, **Windshield speed** offers **On turns**, **Always** and **Off**. It follows your MPH or KM/H choice. The Vivet, Chicane 16 and Volt S also show lateral acceleration on their center screens.

## Cyphertruck and the map

Choose Cyphertruck in My cars. Its default brushed steel, aero covers and creased body are visible in the showroom. Press C while driving to see the steering wheel, mirror and live traffic display. Test Rain or Storm to see the single wiper. The top map shares its vehicle markers with the tablet. Bright blue identifies a friend and a red warning highlights a quickly closing gap in your path.

## Circuit racing

Race one to three laps with CPU rivals, host a five-digit friends room or find a public race for up to six drivers. The road follows an approximation of [Monza’s centerline](https://github.com/bacinger/f1-circuits/blob/master/circuits/it-1922.geojson). See drive/CIRCUIT-LICENSE.txt for attribution. The game assists with following bends. Brake before tight corners and steer to choose a line.


## Leaderboard and credits

Open Leaderboard or press L in the garage. Free drive tracks your ten highest runs. Daily, Sprint and Endurance count finished runs. Rivals compares the best scores seen in your two-driver rooms. A username is required. Connected drivers share public names, car, rank and best scores. This is a casual community leaderboard with client-reported results. Driver ID, XP, credits, builds and progress are saved in this browser. A username is a display name and cannot restore a save on another computer.

Earn one XP per ten points and one credit per six points, rounded up per pass. Threads, cuts and splits add 12, 25 and 35 credits. Seven ranks run from Rookie to Legend. Open Shop to unlock cosmetic sets once and equip them on any car. Cars and repairs are free. Credits have no real-world value.

## Two-driver free drive

Pick your car, open **Online**, then choose **Find match** for automatic pairing or **Create private room**. Share the five-digit code or copy the invite link privately. Your partner opens **Online**, enters the code and selects **Join**. The session starts automatically. Either driver can pause, resume or restart the pair. If the guest leaves, the host keeps driving and the same code stays available for rejoining. The room ends when the host chooses Garage or closes the tab.

The host sets traffic, district, conditions and daylight. Both players see the other car and paint color. Fine custom parts stay local. Drivers can collide with each other, traffic and barriers. The host resolves contact between the two players. Each driver repairs their own car. The second driver regroups near the host when more than 90 m behind or 245 m ahead. The HUD shows the other driver's distance and estimated round-trip time. Rivals uses a separate board. L toggles high beams while driving.

The room uses bundled PeerJS 1.5.4 (MIT), public PeerJS signaling and a browser WebRTC data channel. Hosts register a temporary entry with the original game’s Firebase room service. If a direct connection stalls, guests try this relay after about four seconds. Relayed rooms send fewer updates. The pause screen shows the active connection type. Room codes are temporary invitations, not authentication. Share only with trusted friends. Peers may see network addresses. The relay processes game state including pilot tags, scores and driving inputs. Restrictive networks and service limits can prevent either path from working.

## Playing

Open the packaged YesHesi.html in Chrome or Edge. Solo runs work offline. Online requires an internet connection. To run the source, use `python -m http.server 8239 --bind 127.0.0.1` in the project root, then open [the local game](http://127.0.0.1:8239/).

| Input | Action |
| --- | --- |
| Enter | Drive |
| WASD or arrows | Accelerate, steer, brake |
| Space | Brake |
| J / L | Music / Leaderboard in the garage |
| H | Flash high beams. Traffic signals before it moves and needs a safe opening |
| C | Chase, cockpit or hood camera |
| Z / X | Look left / right in the cockpit |
| Q / E | Manual downshift / upshift |
| V | Pause and inspect damage. Drag to orbit, scroll to zoom, Esc to resume |
| B | Repair your car while keeping speed, position, score and impact count |
| R | Restart the run |
| M / F | Sound / fullscreen |
| Esc or P | Pause. Esc also resumes |
| Standard controller | Left stick, triggers, bottom face button for beams, left face button for camera, bumpers to shift, Start to drive or pause |

Choose light, regular, rush-hour or empty roads. Regular uses 28 vehicles around the loop, down from 46.

A pass scores once when your rear bumper clears traffic. Closing speed and minimum side clearance affect the award. A close pass with less than 65 cm clearance earns a Thread. A clean pass through a pair earns a Split. Alternate sides in quick succession for a Cut. Keep passing within 6.5 seconds to grow a chain. Contact ends the chain. Sport responds faster. Street lowers lateral grip and gives braking a larger effect on steering. These are game physics.

ChromeOS defaults to the Chromebook preset on first launch. Use Settings → Graphics → Chromebook for a render buffer up to 1366 pixels wide that adapts to frame time. Distant traffic uses simpler geometry, with less frequent mirror and reflection updates. Adaptive responds to measured frame time. Settings also has a frame counter. A GPU with hardware WebGL 2 acceleration is recommended.

The Badges control cycles through Off, Factory, Signature and Blackout. Signature uses the larger door graphic. Only the Wackhawk and Hellcat get oversized rear-quarter vinyl. Inspect wheels brings the camera down to the brakes. Wet is pavement after rain. Rain and Storm add falling water, with wipers in the cockpit. Switch to Coastal fog for lower visibility.

## Garage and music

Customize has four panels for bodywork, graphics, wheels and exhaust. Choose carbon fiber panels, LED color, livery scale, logo color and size, rim polish, exhaust tip color and smoke. Smoke responds to braking and lateral slip. A preview is available in the garage. The cockpit display plots nearby traffic using the running simulation.

J opens the in-game player or turns it off. N selects the next video. Tracks play through visible YouTube embeds with provider captions where available. Third-party playback requires the hosted game and may include ads or restrictions. My stream takes a direct HTTPS audio URL with optional artwork and permitted LRC lyrics. No Spotify login or recordings are used.

## Building and testing

- `node tools/test.mjs` uses Node 26 and checks the fixed-step simulation.
- `node tools/audio-test.mjs` checks the engine impulses at two audio sample rates.
- `node tools/dynamics-test.mjs` compares acceleration and braking against the handling targets.
- `node tools/fleet-test.mjs` and `node tools/pickup-test.mjs` check dimensions, wheel positions, trim and detail levels.
- `node tools/radar-test.mjs` checks lane positions and circuit scale.
- `node tools/career-test.mjs` checks credits, rank, purchases and standings.
- `node tools/contact-test.mjs` checks the collision solver, damage, repairs and traffic density.
- `node tools/duo-test.mjs` checks multiplayer synchronization.
- `python tools/package.py YesHesi.html` creates the standalone edition with inline modules, media and textures. Python 3.10+ is sufficient.
- `blender -b --factory-startup --python-exit-code 1 -P tools/coachwork.py` regenerates the sixteen bodies, cabin components and simplified meshes. Tested with Blender 5.3. The command replaces the generated .blend and binary assets. The Blender project is a body workshop. Wheels, paint shaders and tuning parts are attached at runtime.
- Append `?bench` to the local URL to expose the active simulation and frame timings as `window.bench` for browser tests. This view is opt-in and local.
- Legacy play links now forward to YesHesi. The garage can replay the short before-and-after film.

See [the design brief and research](DESIGN.md) for references and asset provenance.
