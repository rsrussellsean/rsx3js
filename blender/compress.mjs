// Weld, dedupe and Meshopt-compress one raw export into public/models.
// Positions stay in object space (no quantization): the materialization and
// fabric shaders read them directly.
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTMeshoptCompression } from "@gltf-transform/extensions";
import { dedup, prune, reorder, weld } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import { statSync } from "node:fs";

const name = process.argv[2];
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
const doc = await io.read(`blender/raw/${name}.glb`);
await doc.transform(dedup(), weld(), prune({ keepLeaves: true, keepAttributes: true }), reorder({ encoder: MeshoptEncoder }));
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
await io.write(`public/models/rsx-${name}.glb`, doc);
const kb = (f) => Math.round(statSync(f).size / 1024);
console.log(`${name}: ${kb(`blender/raw/${name}.glb`)} KB -> ${kb(`public/models/rsx-${name}.glb`)} KB`);
