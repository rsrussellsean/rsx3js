# Architecture

How it is built, in what order, and how it is checked.

## How it is built

**Stack:** keep Next.js static export, React, TypeScript, Tailwind, Three.js, React Three Fiber, Drei and GSAP ScrollTrigger. EmailJS sends the contact form. Lenis smooths mouse-wheel scrolling only; touch and reduced motion scroll natively. No Pixi, Rive, Zustand, database or server. Remove `sweetalert2`, plus the postprocessing packages if nothing imports them.

**One fixed canvas behind normal HTML.** Several canvases would each load their own avatar and could not blend between worlds; putting everything in WebGL would hurt accessibility, search and text selection.

**One avatar, four looks.** The same rigged model and poses are drawn differently:

| Look | Method |
|---|---|
| Anime | Flat base colour plus one coloured shadow tone, fringe shadow on the face, hair shine band, thin dark lines from depth and surface direction, sunset rim light |
| Paint | Kuwahara (brush-smoothing) filter at half size, swirling strokes, canvas grain |
| Pixel | Drawn very small, enlarged without smoothing, fixed palette, dithering, dark outline, camera locked to the pixel grid |

**Costumes are built in Three.js** on the same bones. Jacket, shirt, pants and shoes are separate meshes in the model, so they can be hidden. No Blender.

**Scenes are made in code**, modelled and lit, never a flat picture standing in for a set.

**Transitions:** each world draws to its own image and one pass combines two of them. Two worlds are drawn only during a transition; otherwise one.

**Scroll:** one module turns scroll position into `{ world, local progress, transition progress }`. Everything reads from that; no component owns its own scroll logic.

**Home camera:** stored as angle, height, distance and target. On scroll the visitor's angle is saved and blended to the shoulder view by the shorter way round, lifted to clear the chair. Because it depends only on the saved angle and scroll position, reversing is exact.

### Files

```
src/content/        profile.ts, projects.ts      all real text, one source
src/journey/        progress.ts, Stage.tsx, transitions.ts, quality.ts
src/worlds/home/    Workstation, orbit.ts, camera.ts, Hud
src/worlds/about/   Village, Bubbles, Slash
src/worlds/projects/ Museum, Frames, Painter, ProjectDialog
src/worlds/contact/ ContactWorld, room (shell, fireplace corner, his table), parlour (piano, counter, guest tables), garden, camera (close-up, box view and the blend), dreamer, kit, MenuBoard, cafeSound (the music loop and when each effect plays), sounds/ (each effect as samples made in code)
src/styles3d/       anime.ts, paint.ts, pixel.ts
src/components/avatar/  kept, plus outfits.ts (kimono, painter, hoodie) and acts.ts

**Reuse**
- `src/components/avatar/{RsxAvatar,rig,poses,expressions,dress}`: rig, hands, blinking, `HANDS.typing`, seated pose
- `src/lib/{ik,curves,springs,gsap}.ts`: arm reach (brush hand follows the stroke), easing, inertia, reduced-motion check
- `src/components/intro/{Furniture,Laptop,Environment,Pipeline,prewarm,LoadingMark}`: move into `worlds/home` and `journey`, with the materialise effect removed
- The render-speed check in `IntroScene.tsx`, which lowers resolution on slow machines → `quality.ts`
- Seated-at-desk placement from `characterTimeline.ts` and `cameraConfig.ts`
- `src/shaders/{chunks,composite}.ts`; `scripts/{e2e,capture,gputime,loadtime}.mjs`

**Delete once replaced:** `CinematicIntro`, `IntroScene`, `director.ts`, `src/animations/*`, `src/components/effects/*`, `storyboard.ts`, `materialize.ts`, `attachment.ts`, `src/components/portfolio/*`, `src/app/works/*`, `intro.css`, `film.mjs`, `tests/film.test.ts`, unused fonts and images.

## Phones, slow machines, accessibility

- **Phone, upright:** avatar centred with the name above and labels below; bubbles sit above and below him; one frame fills the width; the café sits above the menu board. **Phone, sideways:** same scenes, compact text at the side. **Tablet:** desktop layout with fewer labels.
- **Lighter avatar for phones:** the model has about 162,000 triangles. Make a version near 50,000 with the already-installed glTF Transform; no Blender needed.
- **Reduced motion:** no camera flight or redrawing lines. Each world is a still scene and changes with a short fade; the signature animations show their finished state.
- **No WebGL or a failed file:** the same page text with still pictures. Nothing essential lives only in the canvas.
- Real headings, buttons and links; visible focus; readable contrast in each world; a skip link; page title, description, share image and Person data for search.

**Targets, to be measured rather than assumed**

| | Desktop | Phone |
|---|---|---|
| Frame rate | 60 fps | 30 fps or better |
| Main text visible | under 1.5 s | under 2.5 s |
| 3D download for Home | under 3 MB | under 2 MB |
| Each screenshot | under 250 KB, loaded when near | same |

## Build order

Each step ends with something Russell can look at, and stops for his approval. On 2026-12-27 he moved Contact ahead of the unfinished worlds: he approved it on 2026-12-30 and it is now in the page (`src/journey/Cafe.tsx`, `CafeScene.tsx`). It loads while the visitor is in Projects, its clock runs only while they are in the café, and without 3D the form lies on a still picture. `/look-test/contact` stays for testing.

1. **Install the zip and correct it.** Done 2026-12-23, awaiting approval. The whole page works with stand-in pictures.
2. **Look proof.** In `/look-test`: the avatar in his kimono drawing the katana, at finished quality, plus rough painter and café versions.
3. **Stage and Home**, then the camera move into the laptop.
4. **About**, then the slash.
5. **Projects**, then the canvas coming alive. `/works/*` pages become redirects.
6. **Contact**, then the return to Home.
7. **Sound, phones, speed**, and removing old code.
8. **Award polish.** Timing pass, score against Awwwards' four criteria, fix the weakest three points, repeat once. Launch and entry only when Russell says so.

## Risks

| Risk | What we do |
|---|---|
| A live style looks like a filter, not real art | Step 1 tests this first, with a per-world fallback |
| Museum looks plain beside the reference painting | Expected: detail goes into light, brush texture and the canvases |
| Avatar's short arms can't reach a whole canvas | Canvas sized to the avatar; the hand follows the stroke within reach and paint carries further |
| So much animation becomes tiring or slow | One big moment at a time; anything that misses the frame-rate target is simplified, starting with pointer effects |
| Physical acts (climb, dive, straighten frame) look stiff | They are posed in code on the existing rig and judged in the motion test; any weak one is swapped for a simpler act |
| Transitions draw two worlds at once | Lower resolution during them; measure on a phone from step 3 |
| Dragging and scrolling clash on touch | Sideways belongs to the scene, vertical to the page |
| Too much scrolling before Projects | Top-bar jumps; About stays about 4–5 screens long |

## How we check it

- **Unit tests (Vitest):** scroll-to-world mapping, shortest-way camera blend from any angle, forward then backward returning the same state, content completeness.
- **Browser tests (Playwright, extending `scripts/e2e.mjs`):** Home usable with no intro; full 360° drag; scroll down and back restores the angle; swipes on a phone; top-bar jumps; overlay open, Esc and focus return; copy email; every project link; reduced motion; WebGL off; a missing model file.
- **Pictures:** `scripts/scenes.mjs` at fixed scroll points (add width and height for other screens), compared with the approved look at each step.
- **Café:** `scripts/contact.mjs` uses it like a visitor (click, type, send, fail, four screen sizes, reduced motion) against the dev server. `scripts/cafe-box.mjs` does the same for the box view and prints frame times. `scripts/cafe-cat.mjs` picks up, carries, drops and pets the cat by mouse and touch.
- **Speed:** `gputime.mjs`, `loadtime.mjs` and Lighthouse against the targets, plus one real phone.
- **Every step:** `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run e2e`.

**Done when** the avatar is recognisable in all four worlds; Home can be dragged at once; every transition runs both ways without a jump; resume, projects and email are one click from anywhere; the site works by keyboard and without WebGL; and no fact on it is missing from the resume or Russell's own words.
