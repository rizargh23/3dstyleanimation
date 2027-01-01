# V6 Stage 0 Findings: Materials, Textures & Look Development (`R-MAT`)

## 1. Domain Summary
- **Unify PBR & Stylization via a Single Material Graph:** Replace the split between `MeshToonMaterial` (`materials.tsx`) and disconnected `MeshPhysicalMaterial` (`organicMaterials.ts`) with one `MaterialProfile` / `SurfaceLayer` schema adapted per `StyleProfileId` (ECR default through Photorealistic, Anime, Painterly, Comic, Minimalist).
- **Realism Needs Layered Micro-Detail + Subsurface, Not Flat Emissive:** Skin must move from constant emissive tint to Penner pre-integrated `(N·L, curvature)` LUT + regional melanin/hemoglobin tinting + pore micro-normals; hair needs Marschner-approximated Kajiya-Kay dual-lobe anisotropy; cloth needs Three.js `MeshPhysicalMaterial` Charlie sheen + weave normals.
- **Procedural Authoring Must Use Curvature, AO & Height-Lerp:** Replace uniform FBM blending in `pbrMaterials.ts` with ORM+Height channel packing (`R=AO, G=Roughness, B=Metalness, A=Height`), vertex/normal curvature edge wear, cavity dirt masks, and object-space RNM triplanar projection.
- **Solve Remotion Multi-Worker Texture Cost & VRAM:** Move 256 px per-worker CPU generation (`pbrMaterials.ts`, `textures.ts`) to deterministic seed-hashed offline/disk-cached `.ktx2` (Basis Universal ETC1S/UASTC) or GPU-baked targets with strict per-profile VRAM budgets.
- **100% Per-Frame Determinism:** Every LUT, procedural noise seed, weathering factor, and dynamic wetness/blush uniform must derive purely from `useCurrentFrame()` and deterministic PRNG seeds—zero `useFrame()`, zero `Math.random()`, zero cross-frame accumulation.

---

## 2. Current V5 Gap (File Evidence)
- **Split Shader Architecture (`src/engine/core/materials.tsx` L342–460 vs `src/engine/core/organicMaterials.ts` L214–243):** Production scenes default to `getStylizedToonMaterial()` (`MeshToonMaterial` + 3-band `gradientMap` + `onBeforeCompile` chromatic shadow lift, Fresnel rim, and `uHighlightClamp`). Meanwhile, `organicMaterials.ts` creates `MeshPhysicalMaterial` instances (`ORGANIC_MAT_CACHE`) that are bypassed by `CharacterRig` toon bodies and lack any `StyleProfile` adapter.
- **Fake Skin SSS & Missing Anisotropy/Transmission (`src/engine/core/organicMaterials.ts` L56–240):** `ORGANIC_MATERIAL_SPECS` defines 12 kinds, but `skin` (`subsurfaceWrap: 0.38`) is implemented only as constant `emissive: '#D86A50'` (`emissiveIntensity: 0.053`), causing flat glowing shadows with zero curvature or light-direction awareness. `anisotropy`, `iridescence`, `transmission`, `thickness`, `attenuationColor`, `normalMap`, `roughnessMap`, and `aoMap` are unused in `getOrganicMaterial()`.
- **Low-Res CPU-Bound Textures & No Caching Across Workers (`src/engine/core/pbrMaterials.ts` L138–220; `src/engine/core/textures.ts` L26–65):** `pbrMaterials.ts` generates 10 presets at hardcoded `TEX_SIZE = 256` via CPU `tileableFbm()` `Uint8Array` into 6 separate `DataTexture`s per preset (no ORM packing, no disk cache, no KTX2/Basis compression). `textures.ts` draws 17 grayscale 256×256 `CanvasTexture`s (`createRng` + `fbm2D`) intended only to multiply onto `MeshToonMaterial`, lacking normal, roughness, curvature, or height data.
- **Unverified Triplanar Normal Correctness & Missing Procedural Wear (`src/engine/core/pbrMaterials.ts` L19–30, L188–220):** `HybridPbrMaterialOptions` exposes `aging` and `triplanar`, but `samplePattern()` uses only simple FBM/mortar height without mesh curvature/AO masks, height-lerp transitions, or Reoriented Normal Mapping (RNM) triplanar basis alignment.

---

## 3. Technique Evaluation Table

| Technique | Origin (production/paper, year, URL) | Problem solved | Principle | Why it looks better | Category | Practical Three.js r174 approach | Cost | Perf impact | Priority |
|---|---|---|---|---|---|---|---|---|---|
| **Disney Principled BRDF / OpenPBR Layered Model** | Burley (2012/2015) [PDF](https://blog.selfshadow.com/publications/s2012-shading-course/burley/burley2012_notes.pdf), [BSDF](https://blog.selfshadow.com/posts/disney-bsdf/); ASWF [OpenPBR](https://github.com/AcademySoftwareFoundation/OpenPBR) | Disconnected ad-hoc shaders | Unified artist params (`baseColor`, `metallic`, `roughness`, `specular`, `clearcoat`, `sheen`, `transmission`) + layered slabs | Energy-conserving, predictable response across all dielectric/metal/coated surfaces | Direct / Approximation | Map `MaterialProfile` onto `MeshPhysicalMaterial` + `onBeforeCompile` extensions (no runtime graph compiler) | M | Low–Med (standard PBR ALU) | **P0** |
| **Pre-Integrated Skin Shading + Normalized Diffusion** | Penner & Borshukov (2011) [Paper](https://www.researchgate.net/publication/324842186_Pre-Integrated_Skin_Shading), [Guide](https://simonstechblog.blogspot.com/2015/02/pre-integrated-skin-shading.html); Burley (2015) | Plastic skin & shadow-terminator harshness without multi-pass blur | Pre-convolve Burley normalized diffusion into a 2D `128×128` LUT indexed by `(N·L, curvature)` | Red/orange subsurface bleed across nose, ears, eyelids & soft shadow wrap in 1 pass | Approximation | Bake deterministic RGBA16F/RGBA8 2D LUT once; inject lookup into `MeshPhysicalMaterial` diffuse irradiance via `onBeforeCompile` | M | Negligible (+1 tex fetch/px) | **P0** |
| **Separable Screen-Space SSS (SSSS)** | Jimenez et al. (2015) [Site](http://www.iryoku.com/separable-sss/), [GitHub](https://github.com/iryoku/separable-sss) | Close-up scattering across sharp geometry seams | Two 1D depth-aware screen-space convolution passes on diffuse buffer | True pixel-neighborhood bleed at macro close-ups | Approximation | Optional `high`/`ultra` single-frame post pass on skin ID/stencil mask; skip on `medium`/headless batch | L | Med–High (+2 fullscreen passes) | **P2** |
| **Regional Facial Chromophores & Micro-Pore Normals** | Donner et al. (SIGGRAPH Asia 2008) [PDF](https://cseweb.ucsd.edu/~ravir/skin/skin.pdf), [DOI](https://doi.org/10.1145/1409060.1409067) | Uniform waxy mannequin faces | Modulate melanin/hemoglobin tint & pore roughness/normal per facial zone (cheeks, nose, brow, lips) | Lifelike blood-flow warmth, pore specular breakup, natural specular sheen on T-zone | Approximation | Deterministic procedural zone mask + tileable `512²` pore micro-normal & roughness map blended via RNM | M | Low (+1–2 tex fetches) | **P0** |
| **Hair Cards: Kajiya-Kay + Marschner Dual-Lobe & Alpha Sorting** | Marschner et al. (2003) [PDF](https://www.cs.cornell.edu/~srm/publications/SRM-03-hair.pdf); Scheuermann (2004) [PDF](https://web.engr.oregonstate.edu/~mjb/cs519/Projects/Papers/HairRendering.pdf) | Blobby helmet hair & transparent sort popping | Strand tangent `T` shifted along `N` for primary `R` (white) & secondary `TT/TRT` (tinted) lobes; 3-pass opaque-core + back/front sort | Silky anisotropic hair ribbons & crisp translucent tips without frame-to-frame popping | Approximation | `MeshPhysicalMaterial` `anisotropy` + `onBeforeCompile` dual shifted-tangent lobe; fixed inside-out mesh order + `alphaTest: 0.45` core | L | Med (overdraw on hair cards) | **P1** |
| **Cloth Charlie Sheen & Weave Micro-Normals** | Estevez & Kulla (SIGGRAPH 2017) [PDF](https://blog.selfshadow.com/publications/s2017-shading-course/imageworks/s2017_pbs_imageworks_sheen.pdf); [Three.js Docs](https://threejs.org/docs/#api/en/materials/MeshPhysicalMaterial) | Flat plastic cloth silhouettes | Charlie microfacet sheen distribution (`sheen`, `sheenRoughness`, `sheenColor`) + woven normal/roughness | Soft grazing fuzz on wool, linen, velvet & silk without blowing out highlights | Direct | Native `MeshPhysicalMaterial` `sheen` + tiled `512²` weave normal/ORM map | S | Low (native shader path) | **P0** |
| **Foliage Thin-Translucency Approximation** | Barré-Brisebois & Bouchard (GDC 2011) [Blog](https://colinbarrebrisebois.com) | Opaque cardboard leaves in backlit shots | Backlit view-scatter `pow(saturate(dot(V, -(N + L * dist))), p) * thickness` + `alphaTest` | Luminous backlit leaves & petals with zero transmission pass cost | Approximation | `onBeforeCompile` on double-sided `MeshPhysicalMaterial` (`alphaTest: 0.5`, flip normal on `!gl_FrontFacing`) | S | Negligible | **P1** |
| **Dielectric Transmission, Absorption & Dispersion** | Three.js r174 [MeshPhysicalMaterial](https://threejs.org/docs/#api/en/materials/MeshPhysicalMaterial) | Fake alpha-blended glass/gems/water | `transmission`, `ior`, `thickness`, Beer-Lambert `attenuationColor`/`attenuationDistance`, `dispersion` | Accurate refraction & depth-tinted glass, amber, jade, water | Direct | Enable `transmission > 0` strictly on hero glass/water/gems (reuses internal transmission RT) | S | High (extra scene pass when active) | **P1** |
| **Height-Lerp + Curvature/AO Procedural Weathering** | Barré-Brisebois & Hill (2012); Golus (2017) [Triplanar/RNM](https://github.com/bgolus/Normal-Mapping-for-a-Triplanar-Shader) | Uniform muddy blends & swimming UVs | `saturate(mask + (hB - hA) * contrast)` driven by vertex/baked curvature & AO; RNM normal blend | Crisp rust in crevices, worn bronze/leather edges, mortar-hugging dirt | Direct | Pack ORM+Height (`RGBA`); compute vertex curvature/AO at build time; object-space RNM triplanar for non-UV meshes | M | Low–Med (3× sample only on triplanar) | **P0** |
| **KTX2 / Basis Universal Texture Pipeline** | Khronos / Three.js r174 [KTX2Loader](https://threejs.org/docs/#examples/en/loaders/KTX2Loader) | High VRAM & slow per-worker CPU FBM | Transcode `.ktx2` via WASM into GPU-native `BC7`/`ASTC`/`ETC2` (`ETC1S` albedo/ORM, `UASTC` normals) | 75–87.5% VRAM reduction & instant upload across Remotion workers | Direct / External tool | `three/examples/jsm/loaders/KTX2Loader.js` + `examples/jsm/libs/basis/`; pre-bake procedural sets offline via Node/KTX-Software | M | Huge positive (VRAM & boot time) | **P1** |
| **PBR-Driven Style Adaptation (Cel / Painterly / Comic)** | *Guilty Gear Xrd* (Motomura 2015); *Puss in Boots* Stamp Maps (2022, direct URL unverified); [Filament](https://google.github.io/filament/Filament.html) | Maintaining 10 separate material libraries | Feed identical `MaterialProfile` maps into a `StyleAdapter` (quantized diffuse bands, brushstroke normal perturbation, rim/outline) | Art-directed ECR, Anime, Painterly, Comic & Realism from 1 asset definition | Approximation | `onBeforeCompile` style hook keyed by `StyleProfileId` on `MeshPhysicalMaterial` / toon fallback | M | Low (+5–15 ALU ops/px) | **P0** |

---

## 4. Engineering Requirements (`R-MAT`)

- **R-MAT-01 — Unified `MaterialProfile` & `SurfaceLayer` Schema:** Every engine material (character, prop, architecture, terrain, vehicle) must be authored as a `MaterialProfile` with typed `SurfaceLayer` base across all 17 categories (`skin | hair | cloth | leather | wood | stone | metal | glass | water | soil | sand | foliage | ceramic | paint | fur | feathers | scales`) and compiled deterministically for any `StyleProfileId`. *Acceptance:* Switching `styleProfile` across all 10 presets renders valid materials from one `MaterialProfile` input with 0 runtime errors and 0 `tsc` errors.
- **R-MAT-02 — Style-Profile Adapter Parity:** `StyleAdapter` must translate `MaterialProfile` parameters deterministically per `StyleProfileId`:
  - `photorealistic` / `cinematic-realism`: full linear PBR (`MeshPhysicalMaterial`), full micro-normals, Penner LUT, Charlie sheen, `outlineScale = 0`.
  - `ecr` (V6 default): full PBR + calibrated micro-normal contrast, lifted warm shadow wrap, restrained thin outline (`0.25–0.35×` v4).
  - `stylized-realism` / `feature-animation`: softened micro-detail frequency, clamped roughness floor (`>= 0.18`), boosted sheen & SSS wrap.
  - `anime-cinematic` / `graphic-comic`: quantizes PBR irradiance into crisp `smoothstep` cel bands, thresholds specular highlights, amplifies Fresnel rim & `outlineScale` from the same albedo/AO/ORM maps.
  - `painterly` / `fantasy` / `minimalist`: `painterly` overlays brushstroke tangent-normal perturbation & AO pigment pooling; `fantasy` lifts emissive/iridescence accents; `minimalist` suppresses high-frequency detail maps.
  *Acceptance:* Visual golden sheets confirm all 10 profiles consume identical `MaterialProfile` assets without separate asset authoring.
- **R-MAT-03 — Pre-Integrated Skin SSS & Chromophore Zones:** Replace `organicMaterials.ts` flat emissive skin tint with a deterministic `128×128` Penner pre-integrated `(N·L, curvature)` LUT generated from Burley normalized diffusion, plus regional facial color modulation (melanin/hemoglobin zones: forehead, cheeks, nose, ears, lips) and `512²` pore micro-normal/roughness detail (`clearcoat = 0`). *Acceptance:* Across 9 skin tones under raking key light, shadow terminators show warm subsurface scatter while unlit cavities read `0` radiance when lights are disabled.
- **R-MAT-04 — Anisotropic Hair Cards & Deterministic Transparency:** Implement `HairMaterial` using `MeshPhysicalMaterial` (`anisotropy` + `onBeforeCompile` dual-lobe Marschner/Kajiya-Kay shifted tangent highlights along strand `uv.y`/tangent attribute) with opaque-core `alphaTest` (`0.45`) and fixed inside-out card sorting. *Acceptance:* Same-frame renders across 4 parallel Remotion workers are pixel-identical (0 temporal flicker/popping).
- **R-MAT-05 — Physical Calibration Across All 17 Material Categories:**
  - `cloth`: Charlie `sheen` + tiled weave micro-normal (`metalness = 0`).
  - `leather`: grain normal + pore roughness + convex `edgeWear` brightening/polishing.
  - `wood`: anisotropic grain normal/roughness + optional varnish `clearcoat`.
  - `stone` / `soil` / `sand`: high `roughness` (`0.78–0.96`), multi-scale macro/micro normals, cavity AO, micro-sparkle glint on dry sand.
  - `metal` + rust overlay: conductor `metalness >= 0.85` + height-lerp dielectric rust/patina (`metalness -> 0`, higher roughness) driven by curvature/AO.
  - `glass` / `water`: `transmission`, `ior`, `thickness`, `attenuationColor`, `attenuationDistance` (`dispersion` on `ultra` crystal/gems; `low`/`medium` fall back to Fresnel specular + alpha).
  - `foliage`: Barré-Brisebois backlit translucency + double-sided `alphaTest: 0.5` with flipped back-face normal.
  - `ceramic` / `paint`: dielectric base + `clearcoat`/`clearcoatRoughness` (+ `iridescence` for pearlescent/metallic paint); `fur` / `feathers` / `scales`: sheen/iridescence + directional micro-normals.
  *Acceptance:* Unit tests verify physical invariants per category (`skin.clearcoat === 0`, `cloth.metalness === 0`, unrusted `metal.metalness >= 0.85`) and visual separation under neutral IBL.
- **R-MAT-06 — Procedural Weathering via Curvature, AO & Height-Lerp:** Pack linear channels into ORM+Height (`R=AO, G=Roughness, B=Metalness, A=Height`), consume vertex/baked `aCurvature` & `aVertexAO` (with `dFdx(N)/dFdy(N)` screen-derivative fallback), and blend wear/dirt layers using `heightLerp(hA, hB, mask, contrast)`. *Acceptance:* Sweeping `wearAmount` and `dirtAmount` (`0..1`) shifts rust/chipped paint onto convex edges and grime into crevices without muddy linear fades.
- **R-MAT-07 — Artifact-Free RNM Triplanar Projection:** Triplanar materials (`triplanar: 'object' | 'world'`) must blend X/Y/Z normal samples using Reoriented Normal Mapping (RNM) in object space by default (world space opt-in for static terrain/architecture). *Acceptance:* Animated/rotating props with `triplanar: 'object'` exhibit zero UV-swimming across frames and no flattened normals at 45° corners.
- **R-MAT-08 — Texture Resolution Tiers, VRAM Budgets & KTX2/Basis Pipeline:** Enforce quality-profile caps (`low: 256px / 128 MB`, `medium: 512px / 256 MB`, `high: 1024px / 512 MB`, `ultra: 2048px / 1024 MB`). Uncompressed RGBA8 mipmapped `1024²` costs `~5.59 MB/map` (`~22.4 MB` across 4 maps); ORM packing halves map count, and KTX2 Basis Universal reduces VRAM by ~75% (`UASTC` `~1 B/px`, mandatory for normal maps) to ~87.5% (`ETC1S` `~0.5 B/px`, for albedo/ORM). *Acceptance:* Telemetry reports live texture byte budget ≤ profile cap; normal maps never encode as `ETC1S`.
- **R-MAT-09 — Deterministic Worker Texture Caching:** Key procedural textures with a deterministic hash `(presetId, seed, resolution, aging)` and load pre-baked `.ktx2` / cached disk artifacts (`.cache/engine3d-textures/<hash>.ktx2`) via `KTX2Loader` when available, falling back deterministically to seeded CPU/GPU synthesis. *Acceptance:* Cold-start texture init per worker drops below `150 ms` for cached presets, and parallel worker outputs are bit-identical.
- **R-MAT-10 — 100% Frame Determinism & Backward Compatibility:** All shader uniforms, procedural seeds, and dynamic `wetness`/`blush` overrides must derive strictly from `useCurrentFrame()` and PRNG seeds (`no useFrame()`, `no Math.random()`). Legacy V5 exports (`getStylizedToonMaterial`, `getOrganicMaterial`, `getProceduralPbrMaterial`, `getProceduralSurfaceTexture`) remain intact via compatibility adapters for the 13 BTD projects. *Acceptance:* Existing `vitest` 69/69 + new material tests pass, `tsc` reports 0 errors, and static audit finds 0 forbidden APIs.

### Texture & VRAM Budget Reference (Per Material Set: Albedo + Normal + ORM-Height)
| Quality Profile | Max Tex Size | Uncompressed RGBA8 (3 maps w/ mips) | KTX2 (`ETC1S` Albedo/ORM + `UASTC` Normal) | Scene VRAM Cap | Worker Init Target |
|---|---|---|---|---|---|
| `low` | `256²` | `~1.05 MB` | `~0.18 MB` | `128 MB` | `< 50 ms` |
| `medium` | `512²` | `~4.19 MB` | `~0.70 MB` | `256 MB` | `< 100 ms` |
| `high` | `1024²` | `~16.78 MB` | `~2.80 MB` | `512 MB` | `< 150 ms` |
| `ultra` | `2048²` | `~67.11 MB` | `~11.18 MB` | `1024 MB` | `< 250 ms` |

---

## 5. Proposed Modules, Owned Files & Public Interface Sketch

**Owned / Proposed Files (`src/engine/materials/` + compatibility shims in `src/engine/core/`):**
- `src/engine/materials/types.ts` — `MaterialProfile`, `SurfaceLayer`, `WeatheringSpec`, `StyleAdapterConfig`
- `src/engine/materials/styleAdapter.ts` — Compiles `MaterialProfile` + `StyleProfileId` → `THREE.MeshPhysicalMaterial` + unified `onBeforeCompile` hooks
- `src/engine/materials/skinShader.ts` — Deterministic Penner LUT generator + regional chromophore & pore detail injection
- `src/engine/materials/hairShader.ts` — Dual-lobe Marschner/Kajiya-Kay anisotropy + deterministic card pass setup
- `src/engine/materials/triplanarRnm.ts` — Object/world-space RNM triplanar + height-lerp weathering GLSL chunks
- `src/engine/materials/texturePipeline.ts` — ORM+Height packer, `KTX2Loader` wrapper, VRAM telemetry & deterministic hash cache

```ts
export type MaterialCategory =
  | 'skin' | 'hair' | 'cloth' | 'leather' | 'wood' | 'stone' | 'metal'
  | 'glass' | 'water' | 'soil' | 'sand' | 'foliage' | 'ceramic' | 'paint'
  | 'fur' | 'feathers' | 'scales';

export interface StyleAdapterConfig {
  styleProfile: StyleProfileId;
  diffuseBands: number;          // 0 = continuous PBR; 2–4 = cel quantization
  shadowLiftTint: string;
  shadowLiftStrength: number;
  painterlyNormalStrength: number;
  outlineMultiplier: number;     // 0 for photorealistic/cinematic-realism
}

export interface WeatheringSpec {
  wearAmount: number;            // 0..1 convex edge wear (curvature-driven)
  dirtAmount: number;            // 0..1 cavity grime (AO-driven)
  wetness: number;               // 0..1 frame-deterministic porosity/roughness drop
  heightContrast: number;        // Height-lerp sharpness (default 4.0)
  wearColor?: string;
  dirtColor?: string;
}

export interface SurfaceLayer {
  category: MaterialCategory;
  baseColor: string;
  roughness: number;
  metalness?: number;
  sheen?: { intensity: number; color: string; roughness: number };
  clearcoat?: { intensity: number; roughness: number };
  anisotropy?: { strength: number; rotation: number; dualLobeShift?: [number, number] };
  subsurface?: { mode: 'penner-lut' | 'thin-foliage' | 'none'; tint: string; scatterRadius: number };
  transmission?: { factor: number; ior: number; thickness: number; attenuationColor?: string; attenuationDistance?: number; dispersion?: number };
  iridescence?: { intensity: number; ior: number; thicknessNm: [number, number] };
  maps?: { albedoId?: string; normalId?: string; ormHeightId?: string; poreDetailId?: string; repeat?: [number, number]; triplanar?: 'off' | 'object' | 'world' };
}

export interface MaterialProfile {
  id: string;
  seed: number;
  base: SurfaceLayer;
  overlay?: SurfaceLayer;        // e.g., rust over forged iron, moss over stone
  weathering?: WeatheringSpec;
  outlineScale?: number;
}

export function resolveMaterial(
  profile: MaterialProfile,
  style: StyleProfileId,
  quality: QualityProfileId,
  frameOverrides?: { wetness?: number; blush?: number } // Driven solely by useCurrentFrame()
): { material: THREE.Material; outlineThickness: number; vramBytes: number };
```

---

## 6. Dependencies to Add / Avoid

- **Use Built-in Zero-Runtime-Dep Modules (`three ^0.174`):** `THREE.MeshPhysicalMaterial` (MIT), `three/examples/jsm/loaders/KTX2Loader.js` (MIT) + bundled Basis transcoder WASM (`three/examples/jsm/libs/basis/`, Apache-2.0 — verify exact subpath in `three@0.174` during Stage 1).
- **Optional Dev/Build-Time CLI Only (NOT runtime):** Khronos `ktx` / `toktx` (KTX-Software, Apache-2.0) or `@gltf-transform/cli` (MIT, Basis plugin version unverified) for offline pre-baking `.ktx2` packs; keep runtime browser bundle at **0 new npm dependencies**.
- **Avoid:** Proprietary/GPL texture generators, runtime pure-JS PNG/Basis encoders in browser workers, heavy external node-shader runtimes (`three-stdlib` forks or incompatible `@react-three/drei` versions), or non-commercial skin/scan datasets (e.g., USC ICT Digital Emily / SMPL non-commercial assets).

---

## 7. Risks & Open Questions
- **Angle / Headless Chromium GPU Capabilities:** Verify `EXT_texture_compression_bptc` / `WEBGL_compressed_texture_s3tc` under Remotion `--gl=angle` (SwiftShader vs hardware GPU) so `KTX2Loader` transcoding does not fall back to slow uncompressed RGBA8.
- **Shader Variant Explosion (`onBeforeCompile`):** Combining Penner SSS, Hair, Foliage, RNM Triplanar, and 10 `StyleProfileId` adaptations risks excessive WebGL program compilations per worker; `customProgramCacheKey` must quantize/branch via uniforms rather than `#define` permutations.
- **Transmission Pass Cost in 9:16 Multi-Character Shots:** Enabling `transmission > 0` triggers Three.js's internal transmission render pass; gate via quality profile (`low`/`medium` fall back to Fresnel specular + alpha).
- **Disk Cache Transport in Remotion Bundles:** Confirm whether Remotion bundles serve `.cache/` via `staticFile()` or a local asset server to parallel Chromium workers without triggering bundle-rehash overhead.
- **Curvature Attribute Availability on Procedural Meshes:** `CharacterRig` lofted meshes and primitive props lack baked curvature maps; coordinate with the Geometry/Character specialist to emit `aCurvature` & `aVertexAO` attributes on `BufferGeometry` or fall back cleanly to `dFdx(N)/dFdy(N)` derivatives.
