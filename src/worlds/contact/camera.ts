/**
 * Where the café is seen from. The close-up stands far to the right and shifts its lens, so the counter stays flat
 * while the window wall opens up. The box view circles the open corner. Everything depends only on `zoom` (0 close,
 * 1 box) and `turn` (degrees), so going out and back returns exactly the same picture.
 */
import { Matrix4, Quaternion, Vector3, type PerspectiveCamera } from "three";

/** The close-up's standing point. The back wall is the plane z = 0, the window wall x = 0. */
export const EYE = { x: 5, y: 1.7, z: 20 } as const;
/** The café floor and wall height, in metres. */
export const ROOM = { w: 11.2, d: 8.2, h: 3.85 } as const;
/** What the close-up frames on the back wall, in metres. */
const FRAME = { x: 1.5, y: 1.25, w: 7.7, h: 4.33 } as const;
/** How far below the back wall's foot the floor still fills the picture. Squarer screens stop there. */
const FLOOR = 1.12;
/** The top of the form board always shows, even on a very wide, low screen. */
const TOP = 3.27;
/** Upright phones look at him alone, in the upper part of the screen. */
const PHONE = { x: -0.62, y: 1.24, w: 3.3 } as const;
/** The box view: what it circles, from which side and height, and how much it must fit. */
const BOX = { x: 4.6, y: 0.9, z: 3.5, side: 31, up: 30, away: 46, w: 21.2, h: 14.2 } as const;
/** Furthest the box turns either way, in degrees. Beyond this a wall would get in front. */
export const TURN = 34;
export const clampTurn = (d: number) => Math.max(-TURN, Math.min(TURN, d));
export const isTall = (w: number, h: number) => w / h < 0.95;

/** Side and up in radians, distance from the box centre, view direction, frame height one metre away, lens shift in frames. */
export interface Shot { side: number; up: number; away: number; look: Quaternion; high: number; sx: number; sy: number }
const RAD = Math.PI / 180, CENTRE = new Vector3(BOX.x, BOX.y, BOX.z);
const stand = (s: Pick<Shot, "side" | "up" | "away">) => new Vector3(Math.sin(s.side) * Math.cos(s.up), Math.sin(s.up), Math.cos(s.side) * Math.cos(s.up)).multiplyScalar(s.away).add(CENTRE);

function closeUp(w: number, h: number): Shot {
  const aspect = w / h, tall = isTall(w, h), width = tall ? PHONE.w : Math.min(9.1, Math.max(FRAME.w, FRAME.h * aspect)), high = width / aspect, cx = tall ? PHONE.x : FRAME.x + (width - FRAME.w) * -0.15, cy = tall ? PHONE.y - high * 0.25 : Math.max(FRAME.y, high / 2 - FLOOR, TOP - high / 2);
  const d = new Vector3(EYE.x, EYE.y, EYE.z).sub(CENTRE), away = d.length();
  return { side: Math.atan2(d.x, d.z), up: Math.asin(d.y / away), away, look: new Quaternion(), high: high / EYE.z, sx: (cx - EYE.x) / width, sy: (EYE.y - cy) / high };
}
function boxed(w: number, h: number, turn: number): Shot {
  const s = { side: (BOX.side + clampTurn(turn)) * RAD, up: (isTall(w, h) ? 44 : BOX.up) * RAD, away: BOX.away }, high = Math.max(BOX.h, (BOX.w * h) / w);
  return { ...s, look: new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(stand(s), CENTRE, new Vector3(0, 1, 0))), high: high / BOX.away, sx: 0, sy: 0.01 };
}
export function shotAt(zoom: number, turn: number, w: number, h: number): Shot {
  const a = closeUp(w, h); if (zoom <= 0) return a; const b = boxed(w, h, turn); if (zoom >= 1) return b;
  const k = zoom * zoom * (3 - 2 * zoom), m = (x: number, y: number) => x + (y - x) * k;
  return { side: m(a.side, b.side), up: m(a.up, b.up), away: m(a.away, b.away), look: a.look.clone().slerp(b.look, k), high: a.high * Math.pow(b.high / a.high, k), sx: m(a.sx, b.sx), sy: m(a.sy, b.sy) };
}
export function aimCamera(camera: PerspectiveCamera, zoom: number, turn: number, w: number, h: number) {
  const s = shotAt(zoom, turn, w, h); camera.position.copy(stand(s)); camera.quaternion.copy(s.look);
  camera.fov = (2 * Math.atan(s.high / 2)) / RAD; camera.aspect = w / h; camera.near = 5; camera.far = 420;
  // Shift the picture instead of tilting the camera, so every upright stays upright in the close-up.
  camera.setViewOffset(w, h, s.sx * w, s.sy * h, w, h); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
}
