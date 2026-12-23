import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Object3D, PerspectiveCamera, Vector3 } from "three";
import { Rig } from "@/components/avatar/rig";
import { poseAt } from "@/animations/characterTimeline";
import { laptopAt } from "@/animations/laptopTimeline";
import { applyCamera, cameraAt } from "@/animations/cameraTimeline";
import { deskAt, throneAt } from "@/animations/furnitureTimeline";
import { screenMatrix } from "@/animations/transitionTimeline";
import { laptopDistance } from "@/lib/attachment";
import { BEAT, DURATION, FRAMES } from "@/config/storyboard";
import { DESK_TOP, LAPTOP } from "@/config/introConfig";

/** Rebuild the real skeleton from the shipped GLB. */
function skeleton() {
  const b = readFileSync("public/models/rsx-avatar.glb"), g = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString());
  const n = g.nodes.map((x: { name: string; translation?: number[]; rotation?: number[] }) => { const o = new Object3D(); o.name = x.name; if (x.translation) o.position.fromArray(x.translation); if (x.rotation) o.quaternion.fromArray(x.rotation as never); return o; });
  g.nodes.forEach((x: { children?: number[] }, i: number) => x.children?.forEach((c) => n[i].add(n[c])));
  const root = new Object3D(); g.scenes[0].nodes.forEach((i: number) => root.add(n[i])); return new Rig(root);
}
const rig = skeleton(), N = 450, times = Array.from({ length: N + 1 }, (_, i) => (i / N) * DURATION);
const film = times.map((t) => {
  const L = laptopAt(t), pose = poseAt(t, L); rig.apply(pose); const p = (n: string) => rig.position(n).clone();
  const tips = ["index", "middle", "ring", "pinky", "thumb"].map((f) => { const a = rig.j(`${f}3R`).restP, b = rig.j(`${f}2R`).restP; return rig.point(`${f}3R`, a.clone().add(a.clone().sub(b).normalize().multiplyScalar(0.034))); });
  return { t, L, pose, root: p("root"), footR: p("footR"), footL: p("footL"), head: p("head"), handR: p("handR"), handL: p("handL"), elbowR: p("foreArmR"), tips, wantR: pose.handR.position.clone(), wantL: pose.handL.position.clone(), palmR: rig.point("handR", rig.j("handR").restP.clone().add(rig.j("middle1R").restP).multiplyScalar(0.5)) };
});
const at = (t: number) => film[Math.round((t / DURATION) * N)];

describe("story rules", () => {
  it("has 24 ordered frames ending at the film's length", () => { expect(FRAMES).toHaveLength(24); FRAMES.slice(1).forEach((f, i) => expect(f.time).toBeGreaterThan(FRAMES[i].time)); expect(FRAMES[23].time).toBe(DURATION); });
  it("never moves the avatar's root or feet", () => { for (const f of film) { expect(f.root.length()).toBeLessThan(1e-6); expect(f.footR.distanceTo(film[0].footR)).toBeLessThan(0.004); expect(f.footL.distanceTo(film[0].footL)).toBeLessThan(0.004); } });
  it("keeps the laptop shut until frame 21's move begins", () => { for (const f of film) if (f.t <= BEAT.openStart) expect(f.L.open).toBe(0); expect((at(7.5).L.open * 180) / Math.PI).toBeGreaterThan(105); expect((at(7.5).L.open * 180) / Math.PI).toBeLessThan(115); });
  it("shows no chair before the pause ends and no desk until after he sits", () => { for (const f of film) { if (f.t < 3.5) expect(throneAt(f.t).visible).toBe(false); if (f.t < BEAT.seated) expect(deskAt(f.t).visible).toBe(false); } expect(deskAt(4.4).visible).toBe(false); expect(deskAt(5.12).build).toBe(1); });
  it("flies left to right only", () => { for (let i = 1; i < film.length; i++) if (film[i].t > 1.36 && film[i].t < BEAT.contact) expect(film[i].L.position.x).toBeGreaterThanOrEqual(film[i - 1].L.position.x); });
});

describe("continuity at 60 fps", () => {
  const step = (get: (f: (typeof film)[0]) => Vector3, from: number, to: number) => { let m = 0, when = 0; for (let i = 1; i < film.length; i++) if (film[i].t > from && film[i].t <= to) { const d = get(film[i]).distanceTo(get(film[i - 1])); if (d > m) { m = d; when = film[i].t; } } return { m, when }; };
  it("hands never snap", () => { expect(step((f) => f.handR, 0, 7.5).m, JSON.stringify(step((f) => f.handR, 0, 7.5))).toBeLessThan(0.075); expect(step((f) => f.handL, 0, 7.5).m, JSON.stringify(step((f) => f.handL, 0, 7.5))).toBeLessThan(0.075); });
  it("laptop never snaps after the catch", () => { const s = step((f) => f.L.position, 2.1, 7.5); expect(s.m, JSON.stringify(s)).toBeLessThan(0.05); });
  it("laptop rotation is continuous", () => { for (let i = 1; i < film.length; i++) if (film[i].t > 1.3) expect(film[i].L.rotation.angleTo(film[i - 1].L.rotation), `t=${film[i].t}`).toBeLessThan(0.14); });
  it("head never snaps", () => expect(step((f) => f.head, 0, 7.5).m).toBeLessThan(0.03));
  it("camera direction and position are continuous", () => { let p = cameraAt(0); for (const t of times.slice(1)) { const c = cameraAt(t); expect(c.rotation.angleTo(p.rotation), `t=${t}`).toBeLessThan(0.42); /* 0.95 to 1.08 s is the deliberate whip pan across the studio */ expect(c.position.distanceTo(p.position), `t=${t}`).toBeLessThan(t > 0.94 && t < 1.09 ? 2.1 : 0.9); p = c; } });
});

describe("the catch and carry", () => {
  it("arms can actually reach every hand target while holding", () => { for (const f of film) if (f.t >= BEAT.contact && f.t < 6.0) { expect(f.handR.distanceTo(f.wantR), `R t=${f.t.toFixed(3)}`).toBeLessThan(0.02); if (f.t > 4.36) expect(f.handL.distanceTo(f.wantL), `L t=${f.t.toFixed(3)}`).toBeLessThan(0.02); } });
  it("frame 12: small gap, four fingers above, thumb below", () => { const f = at(1.92), inv = f.L.rotation.clone().invert(); f.tips.forEach((p, i) => { const y = p.clone().sub(f.L.position).applyQuaternion(inv).y; if (i < 4) expect(y).toBeGreaterThan(LAPTOP.half); else expect(y).toBeLessThan(-LAPTOP.half); }); const gap = f.palmR.x - (f.L.position.x + 0.4); expect(gap).toBeGreaterThan(0.02); });
  it("frame 13: fingertips rest on the lid and the thumb on the underside", () => { const f = at(2.07); f.tips.forEach((p, i) => { const d = laptopDistance(p, f.L.position, f.L.rotation); expect(d, `tip ${i}`).toBeGreaterThan(0.012); expect(d, `tip ${i}`).toBeLessThan(0.042); }); });
  it("the hand stays on the laptop from contact until it is set down", () => { for (const f of film) if (f.t >= BEAT.contact && f.t <= BEAT.placed) { const near = Math.min(laptopDistance(f.palmR, f.L.position, f.L.rotation), ...f.tips.map((p) => laptopDistance(p, f.L.position, f.L.rotation))); expect(near, `t=${f.t.toFixed(3)}`).toBeLessThan(0.06); } });
  it("the laptop ends flat on the desk", () => { const L = at(5.6).L; expect(L.position.y - LAPTOP.half).toBeCloseTo(DESK_TOP, 1); expect(L.position.y - LAPTOP.half).toBeGreaterThanOrEqual(DESK_TOP); });
  it("recoils on impact", () => expect(at(2.09).L.position.x - at(BEAT.contact).L.position.x).toBeGreaterThan(0.1));
});

describe("screen hand-over", () => {
  it.each([[1920, 1080], [1366, 768], [2560, 1080], [390, 844], [820, 1180], [1280, 800]])("is pixel-identity at the end for %ix%i", (w, h) => {
    const cam = new PerspectiveCamera(); applyCamera(cam, cameraAt(DURATION, w / h), w / h); const { m, facing } = screenMatrix(cam, laptopAt(DURATION), w, h);
    expect(facing).toBe(true); const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h]]) { const X = m[0] * x + m[4] * y + m[12], Y = m[1] * x + m[5] * y + m[13], W = m[3] * x + m[7] * y + m[15]; expect(Math.abs(X / W - x)).toBeLessThan(0.05); expect(Math.abs(Y / W - y)).toBeLessThan(0.05); } void I;
  });
});
