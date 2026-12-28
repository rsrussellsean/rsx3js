# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.

# RSX — Beyond the Screen

One scroll through four worlds, one avatar: 3D → colour anime → oil painting → pixel art, all live in Three.js. Read only what the task needs.

| File | For |
|---|---|
| `docs/design.md` | What each section shows, its animations and transitions |
| `docs/architecture.md` | Structure, build order, targets, testing |
| `docs/decisions.md` | Settled choices, open questions, lessons learned |

- Build in the order given; each step needs Russell's approval of its look before the next.
- No invented facts: text comes from the resume or Russell. Never link EzSign.
- `src/styles3d/` holds the art styles. `npm run dev`, then `/look-test` shows them; `node scripts/look.mjs` takes screenshots.
