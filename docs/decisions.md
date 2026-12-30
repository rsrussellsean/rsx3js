# Decisions

Settled choices, what is still needed, and what the build has taught us.

## Decisions

| Topic | Decision | Source |
|---|---|---|
| Motion | Every section has its own signature animations, and each transition is a set piece | Russell |
| Art method | Everything live in Three.js, no generated images, no ElevenLabs. RSXClips is the model for building sets | Russell, 2026-12-23 |
| Quality | Good enough to win on Awwwards | Russell, 2026-12-23 |
| Blender | No new work. Reuse the existing avatar, desk, chair and laptop files | Russell |
| Working method | Three.js code only, no Blender | Russell, 2026-12-27 |
| Order | Contact (pixel art) built before the other worlds are finished | Russell, 2026-12-27 |
| Intro film | Removed. It stays in git history | Brief |
| Home | Avatar and workstation in the centre, thin lines and labels around | Russell |
| About | 3D drawn as full-colour anime: kimono, katana, sunset village (replaces black ink) | Russell, 2026-12-23 |
| Projects | Cobalt oil-painted museum; six gold frames; the avatar paints the café that leads to Contact | Russell, 2026-12-23 |
| Projects look | The look-test paint style with a swirling Starry Night wall: big frame in the centre, five around it, avatar seated lower right at his easel, painted brass name plates, soft daylight. Full screen, no "Selected works" title. In `/look-test/projects`, not yet on the home page | Russell, 2026-12-30 |
| Featured projects | Likhenyo, CalVision, Kat & Perry, Sereno, Gym Trainer, AI Chatbot | Russell, 2026-12-23 |
| Hatchit Solutions | Left out | Russell, 2026-12-23 |
| EzSign | Left out until Russell sends screenshots. Its address is a company sign-in page, so never link it | Russell |
| Contact | Pixel-art café on a snowy night (replaces the sunset room) | Russell, 2026-12-23 |
| Contact views | Close-up by default, zoom-out button to a turnable box; box stays pixel art, on a snowy garden base | Russell, 2026-12-27 |
| Café layout | Fireplace corner, piano, long counter (standing room behind it) and three guest tables, after his picture; the form frame hangs between fireplace and piano | Russell, 2026-12-27 |
| Café furniture | One table size and one chair for everyone, him included; only the low table by the fire differs | Russell, 2026-12-28 |
| Café layout | Guest tables stay right of the board; the aisle from the entrance to the board stays clear | Russell, 2026-12-28 |
| Board writing | The live form lies behind the canvas and shows through the board (`kind: "window"`), so the cat, chairs and vines pass in front of it | Russell, 2026-12-28 |
| Café cat | Kept in its own flat colours (`kind: "sprite"`), because the café palette turns black fur navy | Russell, 2026-12-28 |
| Painted avatar | Painted from scratch as clean line art with layered colour, not filtered 3D | Russell asked for a redo |
| Resume | Copy without phone number or home area | Russell |
| Outfit | Changes per world: bomber, kimono, painter's clothes, hoodie with glasses and headphones | Russell, 2026-12-23 |
| Project pages | `/works/*` pages become overlays, so there are exactly four sections | Claude's call, from the brief |
| Contact form | Kept, sent with EmailJS, on the café menu board | Russell, 2026-12-23 |
| Instagram / Facebook | Left out; only professional links stay | **Claude's call: please check** |

## Needed from Russell

Nothing blocks steps 2–4.

- Resume PDF without phone number, and location shortened to "Cebu City"
- For each featured project: the problem in a sentence, his own part, and its status. Until then only resume wording is used
- Any signed-in screenshots of Likhenyo and CalVision. Public pages can be captured from the live sites
- Later: EzSign screenshots he is allowed to publish; Sakura Haven and RSXClips details

## Learned while building

- **Look test (2026-12-23).** The earlier ink, paint and pixel styles run live from the one avatar. See `/look-test` in development.
- **Ink needs only the recorded facts pass** (`src/styles3d/gbuffer.ts`), not lighting, so it is the cheapest style.
- **Shader loops must use `textureLod`.** Otherwise Windows drivers unroll them and compile slowly.
- **Drawing the avatar twice in one frame** kept the previous world's pose, because three tracks updated skeletons by a frame number that only moves partway through `render()`. Call `newPose(gl)` (`src/styles3d/screen.ts`) after each re-pose.
- **Startup:** all four worlds together compile about 25 shader programs one after another, roughly 18 s on the dev machine. The real site must compile Home first, in parallel (`prewarm.ts`), and the others while idle.
- **Run `typecheck` after `build`, not beside it.** The build rewrites Next's route types and the check fails halfway through.
- **The zip's text had wrong facts** (Likhenyo as an engineering marketplace, SwissPKI, a different Accenture title). `tests/journey.test.ts` now guards these.
- **Likhenyo's page shows figures** such as "50k+ freelancers". They are kept out of the screenshots and text.
- **Costumes are cloth grids** (`src/components/avatar/cloth.ts`) re-laid from the joints at each drawing. No bone weights or Blender, and sleeves hang with gravity.
- **The sword leads the hand.** Its position is set first and the wrist is worked out from it, so the fist stays on the hilt.
- **Sharpness decides the anime speed:** on an RX 570 at 1440 x 810, 19 ms a frame at 1.5 times size, 12 at 1.25, 6 at 1. `src/styles3d/pace.ts` caps drawing at 60 a second and lowers sharpness only if the computer falls behind. Without the cap a 120 Hz screen stalled for 50 ms at a time.
- **The ink style is no longer shown** in `/look-test`. Its files stay until the step 7 clean-up.
- **The café is redrawn ten times a second** and the last picture is shown again in between, so a large scene costs little. While the camera moves it is redrawn every frame, but he and the shadows still change ten times a second.
- **The café draws the box view once, unseen, at load.** Without that the first zoom out froze for half a second. Still scenery is merged (`Kit.merge`): plain colours go into the corners of one shape, and each piece keeps its own number (`aId`) because the pixel style outlines wherever that number changes.
- **The close-up does not tilt its camera.** It stands far right and shifts the picture (`setViewOffset`), so uprights stay upright and the window wall opens up. The far village lines up only from there and is hidden once the camera leaves.
- **Small light things vanish in pixel art** against a light background or below one art pixel (about 0.013 m at the bar). Check steam, logos and snow at full size.
