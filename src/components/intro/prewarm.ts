import { BlurPass } from "@react-three/drei/materials/BlurPass";
import { BufferGeometry, Camera, CubeUVReflectionMapping, Mesh, PMREMGenerator, Scene, Texture, type Material, type WebGLRenderer, type WebGLRenderTarget } from "three";

/** Size of the studio's environment map. */
export const ENV_SIZE = 128;

type Generator = { _setSize?: (n: number) => void; _allocateTargets?: () => WebGLRenderTarget; _ggxMaterial?: Material; _lodMeshes?: { geometry: BufferGeometry }[] };

/**
 * Starts every program the film needs at once, so the driver builds them side by side.
 * Left alone, three builds the environment filter first and blocks on it for about a second,
 * then builds the floor blur and the post passes one by one as each is first drawn.
 * Returns a function that frees the helpers; call it once the real programs are in use.
 */
export function startPrograms(gl: WebGLRenderer, scene: Scene, camera: Camera, target: WebGLRenderTarget, quad: Mesh, toTarget: Material[], toScreen: Material) {
  const flat = new Camera(), trash: { dispose(): void }[] = [], one = (m: Material, g: BufferGeometry) => { gl.compile(new Mesh(g, m), flat); };
  gl.setRenderTarget(target);

  // The environment filter. These are three's private names: if they change, this step does nothing and loading is only slower.
  const pmrem = new PMREMGenerator(gl), g = pmrem as unknown as Generator; trash.push(pmrem);
  if (g._setSize && g._allocateTargets) { g._setSize(ENV_SIZE); trash.push(g._allocateTargets()); if (g._ggxMaterial && g._lodMeshes?.[0]) one(g._ggxMaterial, g._lodMeshes[0].geometry); }

  // The mirror floor's blur, an exact twin of the one drei makes.
  const blur = new BlurPass({ gl, resolution: 4, depthScale: 1 }); trash.push(blur.renderTargetA, blur.renderTargetB, blur.convolutionMaterial, blur.screen.geometry); one(blur.convolutionMaterial, blur.screen.geometry);
  toTarget.forEach((m) => one(m, quad.geometry));

  // A stand-in of the same shape gives the same programs without waiting for the filter above.
  const env = scene.environment, stand = new Texture({ width: 3 * ENV_SIZE, height: 4 * ENV_SIZE } as unknown as HTMLImageElement); stand.mapping = CubeUVReflectionMapping; trash.push(stand);
  if (env) scene.environment = stand;
  try { gl.compile(scene, camera); } finally { scene.environment = env; }

  gl.setRenderTarget(null); one(toScreen, quad.geometry);
  return () => trash.forEach((x) => x.dispose());
}
