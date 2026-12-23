/** Everything about the intro you are likely to want to tune in one place. */
export const INTRO = {
  /** Real seconds the 7.5 s story takes to play. Raise it (e.g. 10) for a calmer film. */
  playbackSeconds: 7.5,
  /** Give up on loading after this long and show the site. */
  loadTimeoutMs: 12000,
  /** Pause between the scene being ready and the film starting, while lightning strikes the full logo and the loading screen fades. */
  openingHoldMs: 1150,
  storageKey: "rsx-intro-seen",
  models: { avatar: "/models/rsx-avatar.glb", laptop: "/models/rsx-laptop.glb", throne: "/models/rsx-throne.glb", desk: "/models/rsx-desk.glb" },
} as const;

export const PALETTE = { midnight: "#050508", carbon: "#141418", electric: "#0088ff", cyan: "#00e5ff", titanium: "#85858f", white: "#f5f7ff" } as const;

/** Laptop dimensions, matching blender/laptop.py. Origin is the centre of the closed laptop. */
export const LAPTOP = {
  width: 0.8, depth: 0.54, half: 0.0205, hinge: [0, 0.0055, 0.26] as const,
  screen: { w: 0.752, h: 0.47, offset: [0, 0.0003, -0.264] as const }, // centre, in lid space when shut
  openAngle: (110 * Math.PI) / 180,
} as const;

export const DESK_TOP = 0.66;

export type Tier = "high" | "medium" | "low";
export const TIERS: Record<Tier, { dpr: number; samples: number; bloom: boolean; motionBlur: boolean; reflect: number; shadow: number; particles: number; dust: number }> = {
  high: { dpr: 1.5, samples: 4, bloom: true, motionBlur: true, reflect: 512, shadow: 2048, particles: 900, dust: 260 },
  medium: { dpr: 1.25, samples: 4, bloom: true, motionBlur: true, reflect: 256, shadow: 1024, particles: 500, dust: 160 },
  low: { dpr: 1, samples: 0, bloom: true, motionBlur: false, reflect: 0, shadow: 512, particles: 220, dust: 70 },
};
