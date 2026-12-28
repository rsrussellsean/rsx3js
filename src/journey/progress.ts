/** The scroll map. One unit is about three quarters of a screen; every world reads its moment from here. */
import { PANELS } from "@/content/profile";

export const clamp = (v: number) => Math.max(0, Math.min(1, v));
export const span = (v: number, start: number, end: number) => clamp((v - start) / (end - start));
export const smooth = (v: number) => v * v * (3 - 2 * v);

export const sections = ["Home", "About", "Projects", "Contact"];
export const END = 12.3;
/** Where each section begins, and where a menu click lands. */
const ABOUT = 1, SLASH = [4.67, 5.3], FRAMES = 5.35, FRAME = 1.02, CANVAS = [11.18, 12];
const PANEL = (SLASH[0] - ABOUT) / PANELS.length;
export const panelStop = (i: number) => ABOUT + PANEL * (i + 0.4);
export const frameStop = (i: number) => FRAMES + FRAME * (i + 0.28);
export const stops = [0, panelStop(0), frameStop(0), END];

export function timeline(p: number, reduced: boolean) {
  const part = (a: number, b: number) => (reduced ? Number(p >= b) : span(p, a, b));
  return {
    section: p < ABOUT ? 0 : p < SLASH[1] ? 1 : p < CANVAS[1] ? 2 : 3,
    enter: smooth(part(0.06, ABOUT)),
    panel: Math.min(PANELS.length - 1, Math.max(0, Math.floor((p - ABOUT) / PANEL))),
    slash: part(SLASH[0], SLASH[1]),
    frame: Math.min(5, Math.max(0, Math.floor((p - FRAMES) / FRAME))),
    zoom: smooth(part(CANVAS[0], CANVAS[1])),
    /** How much of his own canvas the painter has finished. */
    paint: span(p, FRAMES, CANVAS[0]),
  };
}
