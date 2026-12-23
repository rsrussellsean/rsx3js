import { AddEquation, CustomBlending, OneFactor, ZeroFactor, type ShaderMaterialParameters } from "three";

/** Adds light but leaves alpha alone, so effects never close the display's cut-out. */
export const ADDITIVE: ShaderMaterialParameters = { transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor, toneMapped: false };
