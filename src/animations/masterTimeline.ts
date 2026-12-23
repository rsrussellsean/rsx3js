import { gsap } from "gsap";
import { DURATION, frameAt } from "@/config/storyboard";
import { INTRO } from "@/config/introConfig";
import { cameraAt } from "./cameraTimeline";
import { poseAt } from "./characterTimeline";
import { deskAt, throneAt } from "./furnitureTimeline";
import { laptopAt } from "./laptopTimeline";

/** Everything on screen at time t. */
export function sceneAt(t: number, aspect: number) {
  const laptop = laptopAt(t); return { t, frame: frameAt(t), laptop, pose: poseAt(t, laptop), camera: cameraAt(t, aspect), throne: throneAt(t), desk: deskAt(t) };
}
export type SceneState = ReturnType<typeof sceneAt>;

/** The single clock. Everything else reads `clock.t`. */
export function createClock(onDone: () => void) {
  const clock = { t: 0 };
  const tl = gsap.timeline({ paused: true, onComplete: onDone }).to(clock, { t: DURATION, duration: INTRO.playbackSeconds, ease: "none" });
  return { clock, tl };
}
