import { Vector3 } from "three";
import type { SceneState } from "@/animations/masterTimeline";
import { effectsAt, type EffectState } from "@/animations/effectsTimeline";
import { sceneAt } from "@/animations/masterTimeline";
import { CATCH } from "@/animations/laptopTimeline";
import type { AvatarHandle } from "@/components/avatar/RsxAvatar";
import { TIERS, type Tier } from "@/config/introConfig";

/** Live multipliers. All 1 in production; the dev panel edits them. */
export const defaultTuning = () => ({ key: 1, fill: 1, rim: 1, bloom: 1, particles: 1, electricity: 1, motionBlur: 1, reflections: 1, dissolve: 1 });
export type Tuning = ReturnType<typeof defaultTuning>;

/** Shared per-frame state. The conductor writes it once per frame; everything else reads it. */
export class Director {
  clock = { t: 0 };
  state: { scene: SceneState; fx: EffectState; avatar: AvatarHandle | null } | null = null;
  avatar: AvatarHandle | null = null;
  tuning = defaultTuning();
  fps = 0;
  /** True once warm-up is over and the film is on screen. */
  playing = false;
  readonly impactPoint = new Vector3(CATCH[0] + 0.34, CATCH[1] + 0.02, CATCH[2] + 0.02);
  /** Called after each rendered frame with the CSS transform for the page on the display. */
  onScreen: (css: string | null) => void = () => {};
  /** Set by the pipeline. Compiles every material in parallel. */
  compile: () => Promise<void> = async () => {};
  /** Set by the scene. Lowers the render resolution; returns false at the floor. */
  soften: () => boolean = () => false;
  constructor(readonly tier: Tier) {}
  get quality() { return TIERS[this.tier]; }
  update(aspect: number) { const scene = sceneAt(this.clock.t, aspect); this.state = { scene, fx: effectsAt(this.clock.t), avatar: this.avatar }; return this.state; }
}

export function pickTier(): Tier {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const small = Math.min(window.innerWidth, window.innerHeight) < 600, touch = matchMedia("(hover: none)").matches;
  if ((nav.deviceMemory && nav.deviceMemory < 4) || nav.hardwareConcurrency < 4) return "low";
  if (small || touch) return nav.hardwareConcurrency >= 8 ? "medium" : "low";
  return nav.hardwareConcurrency >= 6 ? "high" : "medium";
}
