# Dune Rider

A dirt bike on an endless field of sand dunes, in the browser. Everything is made by code: no images, no 3D models, no sound files, no game engine. The whole game is one 111 KB `index.html`.

Built on the WebGPU groundwork of [Abyssal Garden](https://github.com/Noniv/abyssal-garden) by Maksymilian Dendura (MIT): the single-file build, the mesh helpers and the no-engine approach come from there. The underwater scene itself is still in this repository's git history (`main` branch).

## Run it

Open `index.html` in a desktop browser with WebGPU (Chrome, Edge, recent Safari), or serve the folder:

```bash
python3 -m http.server 8765
```

then open <http://localhost:8765>.

## How you progress

You start with just the bike. Air time you land cleanly is the currency.

- **The kit opens as your total grows:** rocket boost at 2 s (one good jump), wings at 25 s, tail fin at 60 s, second wings at 150 s.
- **The bank is spent on upgrades** from the menu (click, or keys `1` to `5`): boost tank, wing spars, suspension, engine, paddle tyres. Three levels each, costing 20, 50 and 120 s.
- **Five landmarks** are out there: a radio mast, a stone arch, a wrecked aeroplane, an oasis and the bones of something large. The readout points to the nearest one you have not found. Finding one pays 15 s of air; buzzing one in the air, or threading the arch, pays points. They are solid: hitting the mast, the arch or the wreck is a crash.
- **Daily Dune:** a button on the menu grows a new world from today's date, the same for everyone, and starts a three-minute scored run. Your best for the day is kept in your browser. There is no shared leaderboard.
- Add `?all` to the address for free play with the whole kit open.

Progress is kept in your browser's storage, on that device only.

## Controls

On a phone or tablet the game switches itself to touch: a stick under the left thumb (sideways steers, up and down shifts the rider's weight) and gas, brake, boost, wings and tail fin buttons under the right. It asks for the phone to be held sideways and starts on Low detail. It needs a phone whose browser has WebGPU (recent Chrome on Android, Safari on iOS 26).

| | Keyboard | Gamepad |
|---|---|---|
| Throttle. Gliding with the wings out it is the elevator instead: nose down, engine shut (let go of it once after take-off first) | `W` or `↑` | Right trigger |
| Brake. Gliding: nose up. A tap is a degree or two, a held key is all of it, and it stops just short of the stall | `S`, `↓` or `Space` | Left trigger |
| Steer | `A` `D` or `←` `→` | Left stick |
| Power slide: throttle and brake together in a turn. Gliding, the same two keys open the air brake: steep descent without gaining speed | `W` + `S` | Both triggers |
| Rider weight forward / back (hold back and let go to spring off a lip; in the air it tips the nose down / up to line up a landing; gliding it is the fine pitch control, a few degrees either way, and back with `S` held takes the wings past the stall) | `I` `K` | Right stick |
| Sweep the wings back / spread them, a notch a tap (eight notches), or hold to keep them moving. Spread is the slow floating glide, swept is fast and flat | `V` `G` | D-pad down / up |
| Rocket boost (hold; a full bar is 3 s, refills in 15 s) | `Shift` | A button |
| Wings: tap for main wings, tap again to add the lower pair, tap again to stow. With the wings out, hold to pull them in and stoop like a falcon (nose seventy degrees down, 250 km/h in four seconds, close to 400 in seven; `S` holds the dive shallower, steering swings it round); let go to spread them and the speed comes back as a zoom climb that tops out higher than the dive began | `F` | |
| Tail fin: swing the nose left / right in the air | `Q` `E` | Shoulder buttons |
| Wing trim, nose up / down | `Z` `X` | |
| Reset the bike | `R` | |
| Rider view / chase view | `C` | |
| Speed of time | `T` | |
| Hour back / on | `[` `]` | |
| Mute | `M` | |
| Pause | `Esc` | |

In the air the throttle lifts the nose and the brake drops it, like a real bike. With the wings out it flies like a falcon: hold `F` to pull the wings in and stoop for speed, let go to spread them and turn the speed into lift, brake to pull up and flare, steer to bank. Every stoop costs a little height. Time in the air scores 100 points a second if you land it.

Tricks. Each one is called on screen as you do it and goes into a pot that a landing banks and a crash loses, the same as air time.

- **Barrel roll** (300): wings out, double tap left or right. Once round in under a second; it costs a few metres.
- **Loop** (600): wings out, stoop for at least 4 seconds (about 200 km/h), let go of `F` and hold `S` all the way over the top. It is a big, slow loop, 12 to 14 seconds and about 180 m tall. From a shorter stoop the bike runs out of speed on the way up.
- **360** (400): wings away and at least 2.5 m up, double tap left or right. One flat turn takes about a second, then the bike swings back to face the way it is going.
- **Superman** (250 a second): wings away, hold `Q` and `E` together (both shoulder buttons). The rider lets go of the pegs and trails out behind the bars. Let go about half a second before you land: touch down still stretched out and it is a crash.

In the rider's view the camera now goes all the way round with the bike in a loop or a flip.

Flips: with the wings away and more than about 5 m of air under you, let go of throttle and brake, then hold throttle to go over backward or brake to go over forward. One turn takes about 1.2 seconds; let go and the rider levels the bike. Each flip you land is worth 500 points. Throttle held from the ground does not start a flip.

The air moves. A steady wind is pushed up the windward faces of the dunes and sinks behind them, and by day columns of warm air rise off the sand, each marked by a dust devil. They are common (about two squares in three have one), 90 to 150 m across, and can be felt from 10 m up. With the wings out the readout shows your climb rate and whether you are in lift or sink. The lower wings (a second press of `F`) add area: slower flight and a quarter less sink, which is what lets you circle inside a thermal and climb.

Proximity: gliding fast within 12 m of the sand scores more the closer you are, banked with the air time when you land.

Landings are graded. Coming down without wings, the readout shows the slope you are about to meet and how the nose sits against it; `I` drops the nose, `K` lifts it. Meet a slope that falls away at the angle you are falling, wheels lined up and pointing where you are going, and it is a perfect landing: no speed lost, the points for that air time are worth half as much again, and 1 s is added to the air bank. A clean landing loses a little; a heavy one (flat ground from high up, nose high or low, or sideways) bogs the bike as before. The kickers on the pans are built for it: off the lip at about 75 to 80 km/h puts you on the landing slope.

Crashes: the rider is thrown and tumbles, the bike slides and spins, and both carry on down a slope until they stop. Each hard hit breaks bones, and the tally is kept.

Finer points. The sand varies. The back (lee) face of a dune is loose: it drags hard, forgives a harder hit, and a landing there buries the wheels, which costs speed until you dig out with the throttle. The windward face you climb is a firm crust that rolls easily and grips. Pans and ramps are hardpack. Weight forward (`I`) loads the front tyre and soaks up a lip; weight back (`K`) lightens the front, and holding it then letting go springs the bike into the air. Pull the wings past their stalling angle and one drops: let the nose fall to fly again. Within a wingspan of the sand the wings lift more (ground effect). The air is rough behind crests and at the edges of thermals, and far rougher high up: above about 150 m it worsens with every metre and the wings stall at a smaller angle, so by 500 m the bike is thrown about and will not hold a pull. Pull harder than about 2.7 g for half a second and the wing tips fold back until you have flown slowly for a second.

The tail fin (`Q` `E`) turns the bike flat, the way a helicopter's pedals do. With the wings out it is the fine control: a held fin turns the flight path about 4 degrees a second without banking.

The booster is a bar: hold `Shift` to burn, let go to keep the rest. A full bar is 3 seconds and refills in 15 on the ground, or 45 in the air. It pushes harder the faster you are already going. A full burn in a glide with the wings spread and the brake held is worth about 150 m of climb; in a dive it is worth speed (about 300 km/h) instead. On a flat with the wings out, a burn lifts the nose and the bike takes off like a plane.

Weight, sand and the dive (30 Nov 2026). Gravity was already true (a 20 m drop takes 2.02 s, the same as a stone in a vacuum); what changed is everything that made the bike look light. The springs now give on a landing instead of stopping the bike at the top of its stroke, the view takes more of the hit, the chase camera falls with the bike at once, the rider view is narrower, and the bike no longer levels itself as firmly in the air. The rider's weight (`I` `K`) is now the main control off the ground, the way it is in a trials game: held, it turns the bike over at about 170 degrees a second, and the more of it you use the less the bike helps. On the ground `K` with the throttle brings the front wheel up and lets it go on up; past about sixty degrees it is yours to hold with `I` or lose over the back. Throwing your weight is also a short hard heave on the bars, and `K` held then thrown to `I` is a level hop. The tyres sink into loose sand: deeper with more load, deeper again when the wheel spins, shallower at speed, and the drag follows the depth, so a slow spinning wheel bogs and a fast light one skims. Loose sand on a slope has less grip left for climbing, for braking on the way down and for holding a line across it, so a soft lee face is taken on momentum or not at all, and grip spent on the throttle or the brake is not there for cornering. The stoop answers faster: the wings are in within a fifth of a second, the nose is sixty degrees down in 0.7 s, `S` holds the dive shallow (about 35 degrees), `W` steepens it to nearly straight down, steering swings it round twice as fast, and the wings snap open for a pull of up to six g. The view widens and the bars shake with the speed.

**Jet form.** The last piece of kit (300 s of air landed). A third tap of F after the wings and the second wings closes a shell round the bike, swaps the folding wings for one clean swept wing a side with a rocket under each, and moves the lower pair back to the tail. It rolls and pitches about twice as fast, stalls later, shrugs off rough air, carries less drag, and Shift lights four rockets from a tank that lasts longer and refills in the air. `node source/jet.mjs` measures it against the folding wings.

## What is in it

- **Dunes**: a 2 km square of sand at 1 m resolution that repeats forever. Megadunes up to about 235 m tall with ordinary dunes on their backs. Long windward climbs, sharp crests, slip faces at the angle of repose. Drawn with a quadtree of detail levels out to about 7 km.
- **First person**: you ride from behind the bars, with the horizon rolling into the lean. `C` switches to a chase camera.
- **Time of day**: the clock starts at your local time and the sun moves. A physically based sky (Rayleigh + Mie scattering) is redrawn as it goes; dune shadows follow the sun; stars and a headlight at night.
- **The look**: rendered in high dynamic range, then bloom, sunlight scattering through haze that the dune shadows cut into, and a film-style grade. Stones and dry scrub sit in the low ground with their own shadows. Resolution adjusts itself to hold the frame rate.
- **Sand**: wind ripples at two scales, grain sparkle near the camera, haze toward the horizon.
- **Bike**: a rigid body on two sprung wheels stepped at 240 Hz, with grip limits, wheelspin, weight transfer and jumps. Full steering asks for the tightest turn the tyres can hold at that speed, the rider eases the throttle and shifts forward in a turn, and steers against a slide. A landing stays down: the dampers hold the bike on the ground, the sand takes a bite out of the speed, the engine labours for a moment, and the view drops and shakes with the hit. Tyre tracks and dust follow the wheels.
- **Ramps**: four dunes in ten have a graded strip of packed sand that leads straight to the crest and ends in a lip.
- **Pans**: about an eighth of the field is hard, dead-flat ground, the longest straight about 500 m, where the dunes shrink away to nothing. You start on one. Packed ground rolls easier than soft sand.
- **Kickers**: medium ramp dunes stand alone on the pans (16 in the default world), 6 to 14 m tall, built like tabletop jumps: a graded run-up along the wind to a lip, a flat top, then a landing slope. Flat out clears the lot for about 2 s of air and a heavy landing; the right speed lands on the slope.
- **Rocket boosters**: two pods on the tail. A 3-second tank shown as a bar, stronger the faster you are moving, that refills in 15 seconds on the ground and 45 in the air.
- **Wings**: three metal sections a side flip out from the frame behind the steering head, with tail fins off the rear fender and an upright rudder that stands up when the bike leaves the ground. The brushed skins catch the sun: a soft sheen, and points of light that flash and move as the wing banks. Launch off a crest with speed and the bike glides at about 6.6 to 1.
- **Sound**: a synthesized single-cylinder engine and wind.

## Change it

Source is in [`source`](source). You need Node.js 18 or newer.

```bash
cd source
npm install
npm run build
```

`npm run build:dev` writes an unminified `dev.html` instead. `npm test` runs the terrain and physics headless and prints speeds, air time and crashes. `node ramps.mjs` rides every megadune ramp. `node kickers.mjs` rides every kicker on the pans. `node landing.mjs` grades the landings off every kicker and ramp. `node falcon.mjs` flies stoop-and-climb cycles. `node handling.mjs` measures cornering, braking, runway take-off and what a burn is worth with the wings in each position. `node sim.mjs` runs the longer stress simulations described in [`BRIEF.md`](BRIEF.md), which is the plan for what gets built next.

| File | What's inside |
|---|---|
| `source/src/terrain.js` | The dune shape (`duneH`), sun position, sand colour, shadow bake, sky |
| `source/src/physics.js` | Bike constants (`BK`: power, grip, suspension) and the simulation step |
| `source/src/bike.js` | The bike and rider model |
| `source/src/shaders.js` | Sand, sky, bike, dust, track, prop and post-processing shaders (WGSL) |
| `source/src/props.js` | Stones and scrub: shapes and where they are scattered |
| `source/src/main.js` | Renderer, camera, controls, dust, tracks, HUD |
| `source/src/audio.js` | Engine and wind sound |
| `source/src/math.js` | Noise, matrices, mesh builder |
| `source/template.html` | The page: menu, loading bar, HUD |

Easy first tweaks: `SUN_EL` in `terrain.js` (sun height), `SAND` (sand colour), `Fmax` and `P` in `physics.js` (engine), the camera distance `cd` in `main.js`.

## License

[MIT](LICENSE)
