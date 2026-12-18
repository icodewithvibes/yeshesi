# YesHesi

[Play YesHesi](https://icodewithvibes.github.io/yeshesi/) · [Game menu](https://icodewithvibes.github.io/) · [Design and references](DESIGN.md)

An original WebGL 2 driving game. Pick a nickname, choose one of 19 road cars in **My cars** and press **Drive**. Use **Race** to take one of four single-seaters to Monza.

[The rebuild](drive/rebuild22.mp4) opens once on each browser for both new and returning drivers. The 64-second film starts muted. Choose **Sound on** for the original score and game audio, select a chapter to jump ahead or choose **Enter garage** to skip. Direct room invitations come first. Press **U** in the garage to replay the film, read the full notes or open Rewards.

## Pacific Loop

Choose one of six districts on a 3.456 km highway loop. Free drive, Cruise, the daily 90-second challenge, a three-minute Sprint and ten-minute Endurance share the same road. The daily traffic seed changes at UTC midnight. Try rolling or standing starts in Free drive. Regular traffic uses 28 vehicles. Light, rush-hour and empty roads are available.

The road map draws the same oriented vehicle footprints the contact solver uses. Its perspective compresses distant gaps. A pass scores once your rear bumper clears the other car. Speed difference and minimum side clearance affect the award. Leave under 65 cm to earn a Thread, take a clean gap between two vehicles for a Split, or alternate sides in quick succession for a Cut. Contact breaks your chain. Keep the next pass within 6.5 seconds.

Use Sport for faster response or Street to give braking and lateral grip more influence. Traffic can follow, indicate, change lanes, give way and abandon a move if the gap closes. Flash the lights with **H** to ask for space.

Passing traffic, friends and Formula rivals move through stereo space. Pitch follows the speed at which the gap closes. Tire spray, air displacement, the tunnel return and the engine note have separate sources. Up to three nearby cars play at once. The mono sound bank is original synthesis. Rebuild it with `python tools/acoustics.py` using NumPy and FFmpeg with libvorbis.

## Play together

**Online → Find match** searches for open highway seats. It can also send a request with your nickname and car to a solo driver or a private group. A driver can press **Y** to accept or **U** to decline. The first answer settles the request. A host who accepts during Free drive or Cruise can keep driving. Turn off **Settings → Driving → Join requests** to stop receiving these prompts.

Host a five-digit private room for **seven drivers including the host**. Share the code or the invitation link privately. Direct invitations let the recipient join without a prompt. The host sets the road, traffic, daylight and weather. The room stays open while the host is waiting or driving, even after the last guest leaves. After a disconnect, try **Online** again with the previous code. Leaving for the garage or closing the host tab ends the room.

Driver names and pictures appear above each car. You can see friends’ paint, prints, badges, wheels, glass and body accessories. Each driver repairs their own damage. The host resolves contact between players and synchronizes traffic. In a pair, either driver can pause the room. In a larger group, guests can pause independently.

Drive as far ahead or behind as you like. Resuming keeps your position. As a guest, **Pause → Regroup** or **R** puts just your car near the host, checks for traffic and keeps your score and trip distance. Regrouping ends the current combo. Only the host can use **Restart all** to start a new drive for the room.

Highway play uses PeerJS 1.5.4 (MIT), public signaling and WebRTC. A guest with a stalled direct connection tries the Firebase relay after about four seconds. The relay sends updates less often. The pause screen shows the connection status. Room codes are temporary invitations. Peers may see network addresses. The room service processes public player identifiers, room information and relayed driving data. An approved request returns the code encrypted for the requesting browser. Network policies, service availability and host performance affect connections.

## Monza

Select **Race**, a chassis and one to three laps. Set CPU rivals from zero to five. Zero starts a solo time trial. Private grids can mix friends and CPU drivers, up to six cars total. **Find a race** searches for an online grid. Public races use one lap. Race menus leave an online race running.

The game uses an approximation of [Monza’s centerline](https://github.com/bacinger/f1-circuits/blob/master/circuits/it-1922.geojson) with an original 3D environment. See [circuit attribution](drive/CIRCUIT-LICENSE.txt). Steer through every bend, brake before the chicanes and watch the surface under the tires. **R** recovers your car. **C** toggles the cockpit. A finish earns 140 credits per lap, 32 per position gained over last place and a 70-credit bonus with no penalty.

## Customize and upgrade

**Customize → Graphics → Body vinyl** adds animal, water and foil designs to the classic and earned collections. Choose **Sides**, **Full body** or **Rear fade**. All ten new designs are available from the start. Clear just one layer with × or set an independent print under **Hood**.

**Tint** opens a color field directly in the game, including white, custom hex colors and opacity. Original restores the source art. **Fit** changes placement, size, angle and direction. Inspect the car from five angles or drag to orbit. Reset fit preserves your tint. **Revert** restores the look you entered Customize with.

Filter by car class, top speed or name. Drag the garage view to orbit and scroll to zoom. **Interior** or **I** opens the seat and cockpit view on cars from the Trackhauk through the Tuatera. Choose upholstery, drag to look around and switch views with **C**. Select **Windshield** in Display to show speed on turns, always or never.

Use **Customize** for paint, glass, carbon fiber, lamps, wings, rims, calipers, exhaust, backfire and tire smoke. Set a precise shade, enter a hex color or pick a white from the palette. Choose a finish and a second tone for color shift. Choose different artwork for the sides and hood, with position, rotation, tint, size, opacity and mirroring. The large signature graphics are exclusive to the Trackhauk and Hellcat.

In **Upgrades**, select a part to move the camera to it. Each of 12 categories has three stages. Pay only for stages you have yet to unlock. Refit unlocked stages or return to stock for free. Each car keeps its own setup. Hold **Shift** above 20 mph with nitrous or electric overboost installed. Clean passes refill boost. Highway builds apply in Free drive, Cruise and online. Timed challenges use stock performance.

## Daily prizes

Open your balance or choose **Leaderboard → Rewards**. Each scored goal grants one item and its listed credits automatically. The three goals pay up to 680 CR a day before any collection bonus. They reset at midnight UTC. Cruise is unscored. Finishing a Formula race counts for Full stride and awards a part for your selected road car.

* **On the move** unlocks a new vinyl for all cars until you have all eight. Find it under **Customize → Graphics → Earned**. Applying a reward replaces only the side graphic. Use **Revert** before leaving Customize to restore your previous design.
* **Precision** or **Lane change** prioritizes handling parts. **Full stride** prioritizes power. Each item unlocks the next unowned stage. Open **View part** to inspect it on the right car, then fit it for free. Your active setup stays unchanged until you fit the part.
* **Collection** keeps the items you've earned on this browser. The game checks purchases and current inventory again at the finish. If your selected car is complete it looks for a missing stage on another car. Once you own all 684 upgrade stages and eight reward vinyls, each goal pays an extra 400 CR instead.

## Progress and music

Choose a public nickname of 3–16 letters, numbers or underscores and one of 16 pictures. To change your picture, select it in the garage or leaderboard, press **G** in the garage or use **D-pad up** there. Use the arrow keys to preview, then select **Save picture**. Friends see your picture in join requests, beside your name in a room, over your car and in standings. All artwork ships with the game and works offline.

Connected drivers share their name, picture, car, rank and best scores. This is a casual, client-reported leaderboard. Free drive keeps your best ten runs. Timed boards count finishes. Rivals lists online scores. Each pass earns one XP per ten points and one credit per six points, rounded up. Thread, Cut and Split add 12, 25 and 35 credits. Seven ranks run from Rookie to Legend. Shop cosmetics unlock across the garage. Cars and repairs are free. Credits have no cash value.

Your display name, profile picture, driver ID, progress, settings and builds are saved in this browser. Local music is kept separately in IndexedDB. Clearing site data or switching browser profiles can lose these saves. A nickname alone cannot restore them.

**Music → My files → Add files** plays audio on the device. Select audio, artwork and lyrics together, including files from a mounted drive. A matching set can be named `song.mp3`, `song.jpg` and `song.lrc`. The player can also use embedded cover art and timed tags. **Edit** lets you change artwork, load LRC, VTT or SRT files, adjust the timing or mark lines while you listen. Optional **Find lyrics** sends the title and artist to [LRCLIB](https://lrclib.net/docs). Matches and timing depend on availability. Display the cover and lines in the corner, in supported cockpit displays or in both locations. A direct HTTPS audio stream is optional. The game includes no commercial recordings.

**Music → My files → Save game with music** builds a private, standalone HTML file from this game and the local songs in your library. Open that copy on another device, press **J** to start or pause and **N** to skip. The built-in library is separate from that browser's saved music. Save a new copy after editing it. Keep copies private. The game doesn’t upload the music or include driver profiles and wallet data in the file. A saved playlist, a stream or a subscription's offline cache does not supply audio files.

For a music-only backup, use **Music → My files → Move music to another device → Save music backup**. Move the resulting `.yhm` file to the other device and select it with **Add files**. It includes your local audio, artwork, lyrics and timing edits. Keep this file private. Imports skip existing tracks. Streaming links stay out of the backup.

## Controls

| Input | Action |
| --- | --- |
| Enter | Drive |
| WASD or arrows | Accelerate, steer, brake |
| Space | Brake |
| Shift | Boost with the upgrade fitted |
| J / N | Open music or play and pause / next track |
| G | Profile picture in garage |
| L | Leaderboard in garage / toggle high beams while driving |
| H | Flash high beams on highway |
| C | Chase, cockpit or hood on highway / switch track view |
| Z / X | Look left / right in highway cockpit |
| Q / E | Manual downshift / upshift |
| V | Inspect damage. Drag to orbit and scroll to zoom |
| B | Repair without clearing the score or impact count |
| R | Restart, regroup as a guest or recover on track |
| M / F | Engine sound / fullscreen |
| Esc or P | Pause and resume |
| Standard controller | Left stick, triggers, bottom face button for beams, right for boost, left for camera, top for repair, bumpers to shift, Start to drive or pause |

## Performance and local builds

ChromeOS starts with the **Chromebook** preset. After several consistently slow seconds, a similar-sized window can start the next drive at a lighter setting. The game keeps testing for a return to full detail. Set it in **Settings → Display → Graphics**. It keeps gauges and the cockpit sharp, caps the main display buffer at 1366 pixels wide and reduces secondary views before scaling the 3D scene. Adaptive uses more detail when headroom allows. High uses a fixed scale. The frame counter is in Display. Hardware-accelerated WebGL 2 is recommended.

Start the source with `python -m http.server 8239 --bind 127.0.0.1` and open [the local game](http://127.0.0.1:8239/). Use Node 22.18+ and run `node tools/package.cjs YesHesi.html` for the standalone edition. The Python entry point `python tools/package.py YesHesi.html` also requires Node. Run `node tools/package.cjs --catalog` when adding or removing runtime files. For a private build with your own music, use `node tools/package.cjs ../YesHesi-Private.html ../YesHesi-Music.yhm` outside the published directory. Solo driving and circuit races work offline. Use the hosted site for multiplayer.

- Run every `tools/*-test.mjs` and `node tools/test.mjs` with Node 26. Tests cover simulation, traffic, steering, collision shapes, dashboard mapping, engine audio, upgrades, progression, multiplayer, Formula racing and mesh dimensions.
- `node tools/play-test.cjs http://127.0.0.1:8239/` opens an isolated Chrome profile with Playwright. It checks first launch, profile pictures, paint and vinyl, a paid part installation, local lyrics, exporting and restoring music, the cockpit, a Formula start, controller menu input and saved progress. Pass a standalone HTML path to test offline with networking disabled.
- `node tools/portable-test.cjs http://127.0.0.1:8241/` exports a generated test library, plays it in a fresh offline Chrome profile and saves a second copy after deleting one track.
- `node tools/part-sheet.cjs http://127.0.0.1:8241/` renders the workshop meshes for Rewards. Run again after changing part geometry.
- `node tools/multiplayer-test.cjs http://127.0.0.1:8241/` runs seven isolated Chrome profiles and a guest who tries to enter the full room. This test needs the live signaling and relay services. It uses separate test rooms, forces two relay paths, delays updates and drops one pose in sixteen. Run it separately from frame measurements.
- `node tools/separation-test.cjs http://127.0.0.1:8241/` checks long gaps, missing packets, independent pause, manual regroup and a room restart in Chrome. Set `RELAY=1` to force the slow guest onto the room relay. Set `TRAFFIC=1` to check occupied stretches of highway and the transition to solo play when the host leaves.
- `node tools/vinyl-test.cjs http://127.0.0.1:8241/` checks all ten new vinyls, color controls, fit, layering and save restoration. Pass an offline HTML path to check the portable edition instead.
- `node tools/launch-test.cjs http://127.0.0.1:8242/` checks returning players, sound, chapters, six screen sizes, skipping, replay, room invites and failed downloads. Use a server with HTTP byte ranges for video seeking, the public game link or the standalone HTML file.
- `node tools/benchmark.cjs http://127.0.0.1:8240/ http://127.0.0.1:8241/` compares two locally served revisions in Chrome with Playwright. It reports frame intervals, GPU queries where supported, scene geometry and render width. By default it pins both scenes to 1366 × 768. Set `AUTO_SCALE=1` for a separate adaptive-resolution test or `CPU=5` for Chrome's fivefold CPU slowdown. The harness blocks outside connections. Appending `?bench` to a development URL exposes the simulation and frame timings for tests.
- `blender -b --factory-startup --python-exit-code 1 -P tools/coachwork.py` regenerates the 19 bodies, cabins and reduced traffic meshes. Tested with Blender 5.3. This replaces the generated Blender project and binaries. The game adds wheels, paint, accessories and upgrades at runtime. The single-seaters are built in `drive/single-seater.js`.
