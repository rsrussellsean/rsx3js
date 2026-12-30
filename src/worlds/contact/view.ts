import type { ContactWorld } from "./ContactWorld";
import type { View } from "./MenuBoard";

/** The board's line to the picture. The world may not be there yet, or never come, so every call asks for it afresh. */
export const viewOf = (world: () => ContactWorld | null): View => ({
  look: (b) => world()?.look(b), turnBy: (d) => world()?.turnBy(d), glide: (s) => world()?.glide(s),
  carry: (x, y) => world()?.carry(x, y), letGo: () => world()?.letGo(), pet: () => world()?.petCat(),
  follow: (f) => { const w = world(); if (w) w.onCat = f; }, listen: (f) => { const w = world(); if (w) w.onHear = f; }, nudged: (f) => { const w = world(); if (w) w.onNudge = f; },
});
