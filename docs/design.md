# Design

One scroll through four worlds with the same 3D avatar in each. From Russell's master workflow, 2026-12-23. It replaces the earlier ink, sunset-room design.

**Goal:** good enough to win on Awwwards, which scores design 40%, usability 30%, creativity 20% and content 10%. One memorable moment per world, finished properly, beats many small effects.

```
HOME 3D workstation → into the laptop → ABOUT colour anime → katana slash → PROJECTS oil-painted museum → into the canvas → CONTACT snowy pixel café → through the laptop → HOME
```

**Always on screen:** RSX logo top left, the four links in the centre, résumé top right, progress line below; social links bottom left, scroll hint bottom centre, sound bottom right. Each world restyles these but never moves them. Every section is one click away with no animation to sit through.

## Home: the developer (stylised 3D)

- Dark workstation, blue rim light, fine grid and dust. Name split either side of him; role left, Cebu and local time right.
- Already typing when the page opens. Eyes follow the cursor. Drag sideways to turn 360°, up and down to tilt. Click: he looks up and smirks. Double-click: view resets. Idle: back to typing.
- **Into the laptop:** 0–20% text fades, 20–40% he stops typing, 40–65% camera swings to his shoulder, 65–85% the screen shows the live anime world, 85–100% camera enters.

## About: the swordsman (3D drawn as full-colour anime)

- Midnight-blue kimono with gold wave embroidery, katana held across the front. Mountain village at sunset: torii, lanterns, mist, pines, falling maple leaves. Hair stays fixed to his head; sleeves, leaves and clouds move.
- White speech bubbles with black lettering are the only monochrome part. They are real text.
- Scenes: introduction; education, with the setting shifting to an academy; three jobs; four skill groups around him, with more on hover; final words, hand on the hilt.
- **At the cut,** two ink, paper and red drawings with lines rushing in (skipped with reduced motion).
- **The slash:** eyes sharpen, sword drawn, golden glint, one diagonal cut, the picture breaks into uneven pieces, gold and blue paint underneath, pieces fall away into the museum.

## Projects: the artist (animated oil painting)

- Cobalt walls in thick swirling strokes, warm spotlights, gold frames, wooden floor, bench, sunflowers. He sits lower right and paints: strokes, dips the brush, studies the canvas, glances at the featured frame.
- Six frames in order: Likhenyo, CalVision, Kat & Perry, Sereno, Gym Trainer, AI Chatbot. Scrolling brings the next one forward under a brighter light while the others stay on the wall.
- Clicking brings the frame itself to the camera with screenshots, description, technologies and links inside. Closing returns it to the wall.
- **The canvas comes alive:** frames settle, he finishes, the camera nears the easel, strokes turn into pixels, snow starts moving inside the picture, the camera enters.

## Contact: the dreamer (16-bit pixel art)

- A corner café on a snowy night. **Close-up (default):** tall window wall left, him at a small table turned towards the visitor, brick fireplace and leather sofa behind him, the big framed board with the form on the right, and open floor in front (no table blocks this view). Black hoodie, glasses, headphones, laptop.
- **Box view:** a button pulls the camera back to show the whole room as an open box on a snowy garden base, still pixel art. Drag, swipe or arrow keys turn it 34° each way; the button, Esc or a click on the board returns. The form hides but keeps its text. The rest of the room shows here: piano, record player, flower pictures, three guest tables grouped by the counter, the way in (a red mat between two planters, straight ahead of the board), and the long green counter with its pastry case; pines and bare trees stand behind both walls.
- The framed board is a hand-lettered café chalkboard: brush-script title between leafy sprigs, dotted menu lines to write on, a chalk ribbon as the send button, a cup and a cake slice in the corners. It holds the working form, email, copy button and links.
- A tuxedo cat, drawn like the pixel sprite Russell chose (blocky head, plain dark eyes, charcoal and cream), roams the café. **It is asleep when the café opens**, beside the board (on his table on upright phones), and wakes after about 8 seconds. It naps about half the time, 40–70 seconds each, after kneading or a tucked-in loaf while its eyes grow heavy; about 20% it loafs or kneads awake, 18% it potters (sits, washes, stretches, rolls, reaches up beside him) and only about 12% it walks, finding a way round the furniture. In the close-up it keeps mostly to the floor that shows and does not lie down under the board, where it would cover the links. **It is curious about Send message:** when it wakes from a nap by itself, the first one included, and at most every two minutes, it goes to sit beside the button, puzzles at it, taps it twice and looks at the visitor; the button wobbles, stays white, and is never pressed. On upright phones it peeks down from his table instead. Then it goes back to sleep. It stops for good once the visitor types (written to before it wakes, it sleeps on), and jumps for joy when a message is sent. **Hold it** to carry it by the scruff: long and limp, paws dangling, swinging as it moves; let go and it lands on free floor and wanders on. Each place gets its own answer (`perches.ts`, `replies.ts`): he pets it on his desk; it rubs past and begs beside him while he glances down; kneads the sofa and sleeps on the arm; stretches, rolls and naps on the hearth; bats the flowers on any guest table; plays the piano; watches, paws and rides the record; and creeps along the counter to fish in the pastry case. Then it hops down and wanders on. A tap pets it. With reduced motion it stays asleep but can still be carried.
- Typing in the form makes him type. Hovering a button makes the small chibi cursor raise its hand. Click him: he waves. Click the coffee: more steam. Idle: he watches the snow.
- **Sent:** a pixel envelope flies to his laptop and he says "Thanks for stopping by!" **Failed:** retry and direct email, with the message kept.
- **Back to Home:** he stops typing, the laptop shows RSX, the camera approaches, black, then blue light brings the workstation back.

## Look

| | Home | About | Projects | Contact |
|---|---|---|---|---|
| Main | `#05070B` | `#191831` | `#153D83` | `#21213F` |
| Accent | `#398BFF` | `#E84B45` | `#F6C453` | `#FFB347` |
| Display type now | Space Grotesk | Reggae One | Georgia | Silkscreen |
| Avatar drawings a second | smooth | about 12 | about 12 | about 10 |
| Sound | keyboard, electronic hum | Japanese instruments, wind | piano, brush | lo-fi, café, snow |

- Type is reviewed in steps 2 and 3 as part of the quality bar.
- Motion tied to scrolling runs backwards exactly. Reactions last under a second and never block a click. Nothing moves behind text being read.
- Sound is off until asked for. The pixel café has two buttons, Music for its own loop (ten seconds of lo-fi pixel-game jazz, made with ElevenLabs) and SFX for four quiet sounds made in code: the fire, a purr while the cat is petted or kneads, piano notes for the keys it presses, and a small mew when it is picked up. They are heard only in the café, and pause while the tab is hidden or the visitor scrolls away.

## What strong 3D sites do

Seen live on 2026-12-23: Ronin161, Messenger, Igloo Inc, Bushido Alpha. Lando Norris and Bruno Simon could not be captured.

- Bold flat shading, coloured shadows and one strong silhouette beat small detail.
- Few colours a screen, with one accent. Shadows are blue or violet, never grey.
- Very large type crossing the character, with small plain text beside it.
- Fast change, then a long hold.

## References

The zip's four pictures are the target mood for each world. They are references and stand-ins only, never the final scene. Sites and articles studied, ideas only:

| Source | What we take |
|---|---|
| [Ronin161](https://tympanus.net/codrops/2024/02/20/case-study-ronin161s-portfolio-2024/) | Two flat tones, coloured shadows, slightly rough shadow edge, blended page pictures |
| [Igloo Inc](https://www.awwwards.com/igloo-inc-case-study.html) | Measure speed from the start; vary repeated objects |
| [Aurel's Grand Theater](https://tympanus.net/codrops/2025/05/20/behind-the-curtain-building-aurels-grand-theater-from-design-to-code/) | Deliberate camera easing; 3D objects that are also real buttons |
| [Joseph Santamaria](https://tympanus.net/codrops/?p=114641) | Free scrolling with rests only at key moments; muffle music while a project is open |
| [Susurrus](https://tympanus.net/codrops/2026/04/24/susurrus-crafting-a-cozy-watercolor-world-with-three-js-and-shaders/) | Paint filter as a single pass |
| RSXClips Matcha lessons | Modelled sets, held poses, a glance before a head turn, planted feet |
