/** The About world: village, swordsman and style, drawn for a given moment of its own clock. */
import { PerspectiveCamera, Scene, Vector3, type WebGLRenderer } from "three";
import type { AvatarHandle } from "@/components/avatar/RsxAvatar";
import { ease, mix } from "@/components/avatar/cloth";
import { Kimono, undress } from "@/components/avatar/outfits";
import { AnimeStyle } from "@/styles3d/anime";
import { newPose, type Frame } from "@/styles3d/screen";
import { BLADE, Katana } from "./katana";
import { BEAT, SHEATHED, swordAt, swordsmanPose } from "./swordsman";
import { buildVillage } from "./village";

/** When he starts speaking. */
export const SPEAK = 4.05;
const VIEWS: Record<string, [number[], number[], number]> = { side: [[4.6, 1.2, 1.2], [0, 1.2, 0], 26], back: [[-1.5, 1.6, -4.6], [0, 1.2, 0], 28], close: [[0.1, 1.1, 2.6], [0, 1.12, 0], 26], full: [[0.6, 1.1, 7], [0, 1.15, 0], 24] };

export class AboutWorld {
  readonly scene = new Scene(); readonly camera = new PerspectiveCamera(25, 1, 0.1, 90); readonly style = new AnimeStyle();
  private village = buildVillage(); private kimono = new Kimono(); private katana = new Katana(); private drawn = -1; private calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  constructor() { this.scene.add(this.village.world); }
  /** Put him in this world and dress him for it. */
  enter(a: AvatarHandle) { undress(a.group); this.scene.add(a.group); a.group.position.set(0, 0, 0); a.group.rotation.set(0, 0, 0); a.group.add(this.kimono.group, this.katana.sword, this.katana.scabbard); this.drawn = -1; }
  leave(a: AvatarHandle) { a.group.remove(this.kimono.group, this.katana.sword, this.katana.scabbard); undress(a.group, null); }

  /** `t` runs the sequence. The camera is smooth; he is redrawn 12 times a second, 24 in the fast part. `exact` skips that holding. */
  draw(gl: WebGLRenderer, a: AvatarHandle, t: number, out: Frame["out"], exact = false, view = "") {
    const { style, camera, kimono, katana } = this, fast = t > BEAT.pull && t < BEAT.settle + 0.3 ? 24 : style.fps, held = exact ? t : Math.floor(t * fast) / fast;
    const kick = Math.exp(-Math.max(0, t - BEAT.cut) * 1.5) * ease(t, BEAT.cut, BEAT.cut + 0.1);
    if (held !== this.drawn) {
      this.drawn = held; a.show(swordsmanPose(held)); newPose(gl);
      const sway = Math.sin(held * 1.6) * 0.5 + Math.sin(held * 2.7 + 1) * 0.3; kimono.update(a.rig, { x: 0.035 + sway * 0.022 - kick * 0.12, z: -0.02 + Math.sin(held * 1.1) * 0.02, t: held });
      const s = swordAt(held); katana.sword.position.copy(s.grip); katana.sword.quaternion.copy(s.turn); katana.scabbard.position.copy(SHEATHED.grip); katana.scabbard.quaternion.copy(SHEATHED.turn);
      const marks: [Vector3, Vector3][] = [];
      for (let i = 5; i >= 0; i--) { const q = held - i / 40; if (q >= BEAT.cut + 0.02 && q <= BEAT.settle + 0.2) { const w = swordAt(q); marks.push([new Vector3(0, BLADE.from, 0).applyQuaternion(w.turn).add(w.grip), new Vector3(-0.05, BLADE.from + BLADE.length, 0).applyQuaternion(w.turn).add(w.grip)]); } }
      katana.sweep(held < BEAT.settle + 0.24 ? marks : []);
    }
    this.village.update(t, kick); const hit = t - BEAT.cut; style.impact = this.calm ? 0 : hit >= 0.06 && hit < 0.12 ? 1 : hit >= 0.12 && hit < 0.19 ? 2 : 0;

    const aspect = out.w / out.h, tall = Math.max(1, 0.82 / aspect), v = VIEWS[view], push = ease(t, BEAT.sharpen, BEAT.pull) * (1 - ease(t, BEAT.cut, BEAT.settle)), shake = this.calm ? 0 : kick * 0.02 * Math.sin(t * 90);
    camera.aspect = aspect;
    if (v) { camera.fov = v[2]; camera.position.fromArray(v[0]); camera.lookAt(v[1][0], v[1][1], v[1][2]); }
    else { camera.fov = 25; const k = ease(t, 0, 9); camera.position.set(mix(0.32, 0.12, k) + shake, mix(1.02, 1.1, k) + shake, (mix(4.75, 4.55, k) - push * 0.5) * tall); camera.lookAt(0.1, 1.47 - push * 0.02 - (tall - 1) * 0.72, 0); }
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(); style.head.copy(a.rig.position("head")).add(new Vector3(0, 0.36, 0.02));

    const g = ease(t, BEAT.glint, BEAT.glint + 0.12) * (1 - ease(t, BEAT.glint + 0.16, BEAT.glint + 0.6)), w = swordAt(held), along = BLADE.from + BLADE.length * mix(0.35, 0.9, ease(t, BEAT.glint, BEAT.glint + 0.5));
    const spark = new Vector3(-0.02, along, 0).applyQuaternion(w.turn).add(w.grip).project(camera); style.glint.set(spark.x * 0.5 + 0.5, spark.y * 0.5 + 0.5, g * 0.36);
    style.render({ gl, scene: this.scene, camera, time: t, out });
  }
  dispose() { this.kimono.dispose(); this.style.dispose(); }
}
