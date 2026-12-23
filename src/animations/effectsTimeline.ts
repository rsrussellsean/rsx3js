import { BEAT } from "@/config/storyboard";
import { smooth, window4 } from "@/lib/curves";

/** How strong each effect is at time t. All zero means nothing is drawn. */
export function effectsAt(t: number) {
  const hit = t - BEAT.contact;
  return {
    /** Arcs between the fingers. */
    hand: window4(BEAT.energyOn, 0.8, 1.7, 1.95, t),
    /** The bolt that reaches for the laptop. */
    link: window4(BEAT.link, 0.93, 1.02, 1.12, t),
    /** Current crawling over the laptop's edges. */
    laptop: window4(0.86, 0.98, 2.05, 2.35, t) + 0.35 * window4(2.2, 2.3, 2.52, 2.7, t),
    trail: window4(1.32, 1.46, 1.88, 2.03, t),
    impact: hit < 0 ? 0 : Math.exp(-hit * 13) * smooth(0, 0.012, hit),
    burst: hit < 0 ? 0 : Math.min(hit / 0.27, 1),
    /** Arcs thrown around the body in frame 15. */
    release: window4(2.31, 2.38, 2.48, 2.68, t),
    residual: window4(2.42, 2.5, 2.58, 2.7, t),
    wave: t > BEAT.release ? Math.min((t - BEAT.release) / 0.7, 1) : 0,
    screenLight: smooth(BEAT.screenOn, BEAT.screenOn + 0.35, t),
    dissolve: smooth(BEAT.dissolve, BEAT.dissolve + 0.1, t),
  };
}
export type EffectState = ReturnType<typeof effectsAt>;
