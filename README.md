# YesHesi

An original WebGL 2 highway game. Choose one of ten cars, drag in the showroom to orbit, scroll to zoom and select Customize for per-car paint, wheel, tint, wing, badge and livery settings. The Garage tab offers a 3.456 km loop with six starting districts, a daily seeded 90-second run three-minute Sprint, ten-minute Endurance, Cruise and free driving. Records are local. The daily traffic seed changes at UTC midnight. Settings and personal builds persist where the browser permits local storage.

## Playing

Open the packaged YesHesi.html in Chrome or Edge. No network requests are needed for that edition. To run the source, use `python -m http.server 8239 --bind 127.0.0.1` in the project root, then open [the local game](http://127.0.0.1:8239/).

| Input | Action |
| --- | --- |
| Enter | Drive |
| WASD or arrows | Accelerate, steer, brake |
| Space | Brake |
| H | Flash high beams. Traffic signals before it moves and needs a safe opening |
| C | Chase, cockpit or hood camera |
| Q / E | Manual downshift / upshift |
| R | Restart the run |
| M / F | Sound / fullscreen |
| Esc or P | Pause. Esc also resumes |
| Standard controller | Left stick, triggers, bottom face button for beams, left face button for camera, bumpers to shift, Start to drive or pause |

A pass scores once when your rear bumper clears traffic. Closing speed and minimum side clearance affect the award. A close pass with less than 65 cm clearance earns a Thread. A clean pass through a pair earns a Split. Alternate sides in quick succession for a Cut. Keep passing within 6.5 seconds to grow a chain. Contact ends the chain. Sport responds faster. Street lowers lateral grip and gives braking a larger effect on steering. These are game physics.

Use Settings → Graphics → Chromebook for a narrower render buffer and shorter scene range. Adaptive responds to measured frame time. Settings also has a frame counter. A GPU with hardware WebGL 2 acceleration is recommended.

The Badges control cycles through Off, Factory, Signature and Blackout. Signature uses the larger door graphic. Only the Wackhawk and Hellcat get oversized rear-quarter vinyl. Inspect wheels brings the camera down to the brakes. Wet is pavement after rain. Rain and Storm add falling water, with wipers in the cockpit. Switch to Coastal fog for lower visibility.

## Building and testing

- `node tools/test.mjs` uses Node 26 and checks the fixed-step simulation.
- `python tools/package.py YesHesi.html` creates the standalone edition with inline modules, media and textures. Python 3.10+ is sufficient.
- `blender -b --factory-startup --python-exit-code 1 -P tools/coachwork.py` regenerates the ten bodies, cabin components and simplified meshes. Tested with Blender 5.3. The command replaces the generated .blend and binary assets. The Blender project is a body workshop. Wheels, paint shaders and tuning parts are attached at runtime.
- Append `?bench` to the local URL to expose the active simulation and frame timings as `window.bench` for browser tests. This view is opt-in and local.
- The source checkout retains the previous game in classic.html, including its separate rooms and save UI. It uses its own assets and external services. The new game is single-player and has no dependency on the original build. The offline edition omits the Classic link.

See [the design brief and research](DESIGN.md) for references and asset provenance.
