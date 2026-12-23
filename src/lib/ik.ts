import { Matrix4, Quaternion, Vector3 } from "three";

const X = new Vector3(), Y = new Vector3(), Z = new Vector3(), M = new Matrix4();

/** Rotation whose X axis is `dir` and whose Y axis leans towards `pole`. */
export function aim(dir: Vector3, pole: Vector3, out = new Quaternion()): Quaternion {
  X.copy(dir).normalize(); Y.copy(pole).addScaledVector(X, -pole.dot(X));
  if (Y.lengthSq() < 1e-8) Y.set(-X.y, X.x, 0);
  Y.normalize(); Z.crossVectors(X, Y); return out.setFromRotationMatrix(M.makeBasis(X, Y, Z));
}

/**
 * Two-bone IK. Returns the middle joint for a limb from `root` to `target`,
 * and moves `target` inside reach when it is too far away.
 */
export function solveTwoBone(root: Vector3, target: Vector3, pole: Vector3, a: number, b: number, mid = new Vector3()): Vector3 {
  const d = new Vector3().subVectors(target, root); let len = d.length() || 1e-6; d.divideScalar(len);
  const max = (a + b) * 0.9985, min = Math.abs(a - b) * 1.02;
  if (len > max || len < min) { len = Math.min(max, Math.max(min, len)); target.copy(root).addScaledVector(d, len); }
  const along = (a * a - b * b + len * len) / (2 * len), up = Math.sqrt(Math.max(a * a - along * along, 0));
  const p = new Vector3().copy(pole).addScaledVector(d, -pole.dot(d)).normalize();
  return mid.copy(root).addScaledVector(d, along).addScaledVector(p, up);
}

/** Twist of q about a unit axis (swing-twist decomposition). */
export function twistAbout(q: Quaternion, axis: Vector3, out = new Quaternion()): Quaternion {
  const p = q.x * axis.x + q.y * axis.y + q.z * axis.z; out.set(axis.x * p, axis.y * p, axis.z * p, q.w);
  return out.lengthSq() < 1e-9 ? out.identity() : out.normalize();
}
