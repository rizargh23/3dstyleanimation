# 10 — Universal Architecture & Project Decoupling Audit (Engine3D V6)

> **Role:** Universal Architecture & Decoupling Auditor (Stage 0 research swarm, read-only).
> **Repo:** `E:\Project\Video Project\BeforeTheDawn\3dstyleanimation-public` (`3dstyleanimation` v5.0.0, MIT) and non-git mirror `engine-3d/` (`@before-the-dawn/engine-3d`, consumed by 13 BTD episodes via `file:../../engine-3d`).
> **Scope Note:** `rg` was unavailable on this Windows host; pattern scans used PowerShell `Select-String -List` across `src/**/*.{ts,tsx,js,jsx,mjs}` and targeted reads of allowed files only. Matches flagged *(unverified content)* come from filename-level list scans outside the allowed full-read set.

---

## 1. Domain Summary

- **Deep BTD brand leakage inside core:** `src/engine/core/brandTokens.ts` exports `BTD_*` constants, the Indonesian tagline `'Mengungkap kisah di balik sejarah.'`, Poppins/Inter Google Fonts URLs, and `normalizeBrandTag()` defaulting every omitted watermark to `'BTD'`; 28 files match `BTD` patterns and 26 files import/mention `brandTokens` or `BTD_`.
- **Single-client defaults in builders and schemas:** `createEpisodeStoryboard()` (`src/schema/builders.ts:261-274`) hard-codes `BTD_SERIES_TITLE`, `BTD_TAGLINE`, `'BTD'` watermark, `DEFAULT_THEME_ID` (`'fajr-dawn'`), `1080×1920`, `30 fps`, and `BTD_SUBTITLE_DEFAULTS.defaultStyle` (`'cinematic-stroke'`).
- **Editorial policies baked into core validation:** `src/schema/validate.ts` hard-codes Islamic History `headMode === 'faceless'` enforcement (lines 166–177, 329–333, 373–377), a Middle East/Islamic keyword regex (line 199), and modern `outfitStyle` guardrails against `cloakColor` (lines 231–244).
- **Coupled overlay & theme exports:** `src/overlays/Subtitles.tsx:484` re-exports `BTD_COLORS` and binds layout/font/stroke tokens directly to `BTD_SUBTITLE_DEFAULTS` and `BTD_COLORS.deepFajrIndigo`; `src/schema/theme.ts:7` lists `'fajr-dawn'` as the flagship theme and references BTD Fajr Sky tokens (line 75).
- **Target V6 split:** Extract brand, themes, editorial validators, Indonesian copy, default canvas (`9:16`), and BTD storyboards into `Projects/BeforeTheDawn/`, leaving `Engine3D/{Core,Characters,Assets,ArtDirection,Production}` project-agnostic and driven by a typed `ProjectConfig` contract.
- **Zero-breakage migration for 13 episodes:** Ship `6.0.0` with subpath exports (`package.json#exports`) plus a thin compatibility barrel preserving existing `3dstyleanimation` and `@before-the-dawn/engine-3d` root imports (including `BTD_*` aliases marked `@deprecated`).

---

## 2. Current V5 Gap & Coupling Matrix (File Evidence)

### 2.1 `rg -l` Equivalent Scan Across `src/` (`Select-String -List`)

| Pattern | Count | Matching Files (relative to `src/`) |
|---|---:|---|
| **BTD** (`\bBTD\b\|BeforeTheDawn\|Before the Dawn\|before-the-dawn`) | 28 | `lib.ts`, `engine/character/{characterTemplates,rigConfig}.ts`, `engine/core/{brandTokens,CameraDirector,materials,organicMaterials,pbrMaterials,themes,VolumetricGodRays}.ts(x)`, `engine/environment/ProceduralTerrain.tsx`, `engine/props/DiegeticDocumentProp.tsx`, `overlays/{EndCard,Subtitles}.tsx`, `overlays/cutaway/SourceArchiveView.tsx`, `overlays/layout/BrandFonts.tsx`, `scenes/{CinematicV4Showcases,ShowcaseMatrices,StoryboardRunner}.tsx`, `schema/{builders,quality,theme}.ts`, `storyboards/{character-showcase,episode-template,tech-prototypes}.ts`, `__tests__/{buildersAndLib,storyboard,v34Features}.test.ts` |
| **Fajr** (`Fajr\|fajr-dawn\|fajr`) | 23 | `engine/core/{brandTokens,themes,webglPostPass}.ts`, `engine/environment/InteriorRoomKit.tsx`, `engine/props/DiegeticDocumentProp.tsx`, `overlays/{EndCard,Subtitles}.tsx`, `overlays/cutaway/Cutaway2D.tsx`, `overlays/layout/CinematicGradingLayer.tsx`, `overlays/tech/Callout3D.tsx`, `scenes/{CinematicV4Showcases,RealismV5Showcases,ShowcaseMatrices}.tsx`, `schema/{builders,quality,storyboard,theme}.ts`, `storyboards/episode-template.ts`, `templates/sceneTemplates.ts`, `__tests__/{buildersAndLib,storyboard,themeAndCamera,v40Engine}.test.ts` |
| **`faceless`** | 15 | `engine/character/{CharacterRig,characterTemplates,FacialDecal,HeadAndFace}.ts(x)`, `engine/core/animations.ts`, `scenes/{CinematicV4Showcases,RealismV5Showcases,ShowcaseMatrices}.tsx`, `schema/{rig,validate}.ts`, `storyboards/{character-archetypes,character-showcase}.ts`, `__tests__/{v34Features,v40Engine,v5Realism}.test.ts` |
| **Islamic / domain terms** (`islamic\|nabi\|sahabat\|adab\|Muslim\|hijri\|sirah\|tarikh`) | 8 | `engine/architecture/HistoricalArchitecture.tsx`, `engine/character/{characterTemplates,FacialDecal}.ts`, `scenes/ShowcaseMatrices.tsx`, `schema/{storyboard,validate}.ts`, `__tests__/{storyboard,v34Features}.test.ts` |
| **Poppins / Inter / `BrandFonts`** | 20 | `engine/character/{Headgear,WardrobeMeshes}.tsx` *(unverified content — likely `\bInter\b`)*, `engine/core/brandTokens.ts`, `engine/props/DiegeticDocumentProp.tsx`, `overlays/{EndCard,Subtitles,index}.ts(x)`, `overlays/cutaway/{Cutaway2D,SourceArchiveView}.tsx`, `overlays/layout/{BrandFonts,SafeArea}.tsx`, `scenes/{CinematicV4Showcases,RealismV5Showcases,ShowcaseMatrices,StoryboardRunner,TechShowcaseCompositions}.tsx`, `schema/rig.ts` *(unverified — likely comment)*, `storyboards/episode-template.ts`, `templates/sceneTemplates.ts`, `__tests__/buildersAndLib.test.ts` |
| **`brandTokens` / `BTD_`** | 26 | `Root.tsx`, `engine/core/{brandTokens,index,themes}.ts`, `engine/environment/InteriorRoomKit.tsx`, `engine/props/DiegeticDocumentProp.tsx`, `overlays/{EndCard,Subtitles}.tsx`, `overlays/cutaway/{Cutaway2D,SourceArchiveView,TacticalMapView,TimelineView}.tsx`, `overlays/layout/{BrandFonts,SafeArea}.tsx`, `overlays/tech/{Callout3D,SpecCardView}.tsx`, `scenes/{CinematicV4Showcases,RealismV5Showcases,ShowcaseMatrices,StoryboardRunner,TechShowcaseCompositions}.tsx`, `schema/builders.ts`, `storyboards/episode-template.ts`, `__tests__/{buildersAndLib,storyboard,v34Features}.test.ts` |
| **Watermark / tag** (`watermark\|brandTag\|normalizeBrandTag\|cornerTag`) | 10 | `engine/core/brandTokens.ts`, `overlays/layout/SafeArea.tsx`, `scenes/StoryboardRunner.tsx`, `schema/{builders,storyboard}.ts`, `storyboards/{character-showcase,tech-prototypes}.ts`, `__tests__/{buildersAndLib,storyboard,v34Features}.test.ts` |
| **`outfitStyle` / guardrail** (`outfitStyle\|backAccessory\|baldric\|guardrail\|OUTFIT_STYLE`) | 12 | `engine/character/{CharacterRig,characterTemplates,WardrobeMeshes}.ts(x)`, `scenes/{CinematicV4Showcases,RealismV5Showcases,ShowcaseMatrices}.tsx`, `schema/{rig,validate}.ts`, `storyboards/character-archetypes.ts`, `__tests__/{storyboard,v35Features,v40Engine}.test.ts` |
| **Indonesian strings** (common stop-words/nouns) | 5 | `engine/core/brandTokens.ts`, `engine/props/DiegeticDocumentProp.tsx`, `storyboards/{character-showcase,episode-template,tech-prototypes}.ts` *(plus `timur tengah/makkah/madinah/ulama` regex in `schema/validate.ts:199`)* |

### 2.2 Concrete Evidence from Read Files

- `src/lib.ts:1-13` — Dual-named package entrypoint (`3dstyleanimation` / `@before-the-dawn/engine-3d`) unconditionally re-exports `*` from `./engine`, `./overlays`, `./schema`, `./templates`, and `StoryboardRunner`, leaking every internal brand token and client-specific enum into the root API.
- `src/engine/index.ts:1-16` — Flat barrel over 16 engine folders with no boundary between core math/rendering, character rigs, asset kits, art direction, and production helpers.
- `src/engine/core/brandTokens.ts:10-131` — Defines `BTD_BRAND_TAG='BTD'`, `BTD_SERIES_TITLE='BEFORE THE DAWN'`, `BTD_TAGLINE='Mengungkap kisah di balik sejarah.'`, Fajr Sky `BTD_COLORS`, Poppins/Inter `BTD_FONTS` with Google Fonts URL, `BTD_SUBTITLE_DEFAULTS` (portrait `bottom: 500px`, `Y=1240..1420px`), `BTD_WATERMARK_DEFAULTS` (`portraitTopPx: 240, portraitLeftPx: 48`), and `normalizeBrandTag()` matching `/^@?before[\s_-]*the[\s_-]*dawn$/i`.
- `src/schema/builders.ts:261-274` — `createEpisodeStoryboard()` silently injects BTD title/tagline/tag, `'fajr-dawn'`, `1080×1920`, `30 fps`, and `BTD_SUBTITLE_DEFAULTS.defaultStyle`. `THEME_DEFAULT_LIGHTING` (lines 222–236) and `createTechScene()` (lines 334–356) hard-code theme union members including `'fajr-dawn'`.
- `src/schema/theme.ts:7-91` — `ThemePresetId` embeds `'fajr-dawn'` inside the core schema alongside documentary/interior/tech presets; line 75 explicitly comments sync to BTD Fajr Sky Brand Tokens.
- `src/schema/rig.ts:16-31` — `CharacterHeadMode = 'faceless' | 'facial' | 'restricted'` and 11 historical/BTD-tuned `OutfitStyleId` literals (`'desert-robe'`, `'southeast-asian-court'`, etc.) live inside the core rig type union.
- `src/schema/storyboard.ts:47-53` — `ContentPillar` hard-codes `'islamic-history' | 'world-history' | 'cross-civilization' | 'technology-history' | 'documentary'`.
- `src/schema/validate.ts:166-177, 199, 231-244, 329-333, 373-377` — Hard-codes BTD editorial rules: blocks `facial` mode on `'islamic-history'`, blocks `facialSpec`/`expressionCues`/`visemeCues` on `faceless`, matches Middle East/Islamic role regex (`makkah|madinah|ulama|bedouin|timur tengah`), and checks modern `outfitStyle` against `cloakColor`.
- `src/overlays/Subtitles.tsx:4-5, 59-416, 484` — Directly imports `BTD_COLORS` and `BTD_SUBTITLE_DEFAULTS`, hard-codes `deepFajrIndigo` / `softIceText` / `cloudWhite` / `strokeColor`, and re-exports `BTD_COLORS` at line 484.

---

## 3. Technique Table

| Technique | Origin (production/paper, year, URL) | Problem solved | Principle | Why it looks better | Category | Practical Three.js r174 approach | Cost | Perf impact | Priority |
|---|---|---|---|---|---|---|---|---|---|
| Layered Scene & Project Composition (Core vs Project Override) | Pixar OpenUSD Composition Arcs / AOUSD, 2016–2024 ([openusd.org](https://openusd.org/release/glossary.html), [aousd.org](https://aousd.org/)) | Eliminates hard-coded client defaults leaking into core engine | Deterministic override precedence (`ProjectConfig` → `Scene` → `Placement`) mirroring LIVRPS strength ordering (Local > Inherit > Variant > Default) | Allows ECR, Anime, Photorealistic, and BTD documentary styles to share one engine without forked renderers | Approximation | Pure TS immutable config merger (`resolveProjectConfig()`) evaluated synchronously from frame/storyboard props; zero runtime state mutation | M | Negligible (CPU <0.1 ms/frame) | P0 |
| Node `exports` Subpath Encapsulation + Compat Barrel | Node.js Modules Spec ([nodejs.org/api/packages.html](https://nodejs.org/api/packages.html#subpath-exports)) | Flat barrel exposes internals while blocking clean migration | Explicit subpath exports (`./core`, `./characters`, `./art-direction`, `./projects/btd`, `./compat/v5`) with `types`/`import` conditions | Prevents accidental coupling to project modules while keeping 13 existing episodes compiling unchanged | Direct | Configure `package.json` `exports` + TypeScript `moduleResolution: "bundler"` / `"node16"`; keep `.` root export pointing to compat barrel in v6.x | S | None (build/resolve time) | P0 |
| Pluggable Policy Validator Pipeline | ESLint / JSON Schema rule-registry architecture (standard pattern, [eslint.org](https://eslint.org/docs/latest/extend/custom-rules)) | Hard-coded Islamic/era rules in `validate.ts` reject non-BTD creative projects | Core exposes `validateStoryboard(sb, { validators })`; project packs supply pure rule functions (`EditorialPolicyValidator`) | Lets BTD enforce strict adab/faceless/era rules while fantasy/sci-fi/general film projects opt out cleanly | Direct | Array of pure deterministic `(ctx) => ValidationIssue[]` functions; zero I/O, zero globals, deterministic sorting by `(code, sceneId)` | S | None (offline/CI check) | P0 |
| Semantic Token Indirection (Brand-Neutral Design Tokens) | W3C Design Tokens Community Group ([tr.designtokens.org](https://tr.designtokens.org/format/)) | `BTD_COLORS` / `BTD_FONTS` / `BTD_SUBTITLE_DEFAULTS` baked into overlays and lighting | Overlays consume abstract `BrandTokens` / `OverlayThemeTokens` injected via React Context or props, never hardcoded hex/fonts | Enables arbitrary aspect ratios (16:9, 2.39:1, 9:16), fonts, languages, and watermark rules per client | Direct | `ProjectProvider` + `createDefaultNeutralTokens()` (no watermark, neutral sans); `Projects/BeforeTheDawn` supplies `BTD_PROJECT_CONFIG` | M | Negligible | P0 |
| SemVer Major Release + Deprecation Window | Semantic Versioning 2.0.0 ([semver.org](https://semver.org/)) | Breaking rename/move breaks 13 local `file:../../engine-3d` consumers | Release `6.0.0` with deprecated root re-exports, runtime console-once warnings (or JSDoc `@deprecated`), and remove only in `7.0.0` | Gives safe phased upgrade across all 13 episodes and public GitHub consumers | Direct | Follow SemVer 2.0.0 clauses + automated contract test importing legacy symbols from root entrypoint | S | None | P1 |
| Open-Registry Asset & Template Extension | Three.js addon/plugin pattern ([threejs.org/docs](https://threejs.org/docs/index.html#manual/en/introduction/Installation)) | Closed TypeScript string unions (`ThemePresetId`, `OutfitStyleId`, `ContentPillar`) force core edits for every new project | Widen unions with `\| (string & {})` or register typed definitions in a `ProjectRegistry` (themes, templates, outfits, props) | New clients add themes, wardrobes, and scene templates solely inside `Projects/<Name>/` without touching `Engine3D/` | Direct | Pure immutable `Map`/record registries passed via `ProjectConfig`; no global mutable singletons across parallel Remotion workers | M | Negligible | P1 |

**Determinism Guarantee (all adopted techniques):** Every config merge, registry lookup, token resolution, and validator pass is a pure, synchronous, side-effect-free function of explicit inputs (`storyboard`, `projectConfig`, `frame`), with zero `Math.random()`, zero `useFrame()`, zero module-level mutable state, and zero dependency on previously rendered frames—safe for parallel headless Chromium workers (`--gl=angle`).

---

## 4. Numbered Engineering Requirements

- **R-ARC-01 (Zero BTD References in `Engine3D/`):** No file under `src/Engine3D/` (post-move) may import from `Projects/`, reference `BTD`, `BeforeTheDawn`, `fajr-dawn`, `Poppins`, Indonesian prose literals, or `'islamic-history'`. *Acceptance:* static CI grep/regex check returns 0 matches inside `src/Engine3D/` (excluding `compat/`).
- **R-ARC-02 (Typed `ProjectConfig` Contract):** Core exports `ProjectConfig` unifying `brand`, `palette`, `artDirection` (default `'expressive-cinematic-realism'`), `characterTemplates`, `assetLibrary`, `animationProfiles`, `sceneTemplates`, `renderPresets` (default 16:9 `1920×1080` or neutral canvas—not hard-coded 9:16), `overlayDefaults`, and `validators`. *Acceptance:* `resolveProjectConfig(partial)` produces a fully defaulted, frozen (`Object.freeze`) object deterministically; unit test verifies deep immutability and zero cross-call mutation.
- **R-ARC-03 (Brand-Neutral Core Defaults):** Calling `createProjectStoryboard(input)` without a `ProjectConfig` sets `watermarkLabel: ''`, neutral English/empty tagline, neutral art direction (`'expressive-cinematic-realism'`), neutral theme (`'neutral-cinematic'`), and no external Google Fonts URL injection. *Acceptance:* Vitest asserts zero `'BTD'`, `'fajr-dawn'`, or `'Poppins'` strings when using core neutral builder.
- **R-ARC-04 (Pluggable Editorial Policy Validators):** Extract Islamic `faceless` enforcement (`validate.ts:166-177, 329-333, 373-377`), Middle East/Islamic keyword regex (`validate.ts:199`), and modern `outfitStyle` vs `cloakColor` check (`validate.ts:231-244`) into `Projects/BeforeTheDawn/policies/btdValidators.ts`. Core `validateStoryboard()` runs structural checks only unless `options.validators` is passed. *Acceptance:* A non-BTD storyboard with `pillar: 'sci-fi'` and `headMode: 'facial'` passes core validation with 0 errors; the same storyboard with `'islamic-history'` fails when `btdEditorialValidators` is passed.
- **R-ARC-05 (Generic `ContentPillar` & Extensible Registries):** Widen `ContentPillar`, `ThemePresetId`, `OutfitStyleId`, and `SubtitleStyleId` to accept custom string keys (`| (string & {})`) backed by runtime registry lookup with safe fallback, keeping literal autocomplete for built-in IDs. *Acceptance:* TypeScript compiles custom project pillar `'nature-doc'` and theme `'nordic-noir'` without modifying `src/Engine3D/`; unknown IDs emit a structured validation warning rather than crashing.
- **R-ARC-06 (Overlay Token Injection via Context):** Decouple `Subtitles.tsx`, `EndCard.tsx`, `SafeArea.tsx`, `BrandFonts.tsx`, `Callout3D.tsx`, and `cutaway/*` from `brandTokens.ts`. They must read `OverlayBrandTokens` from props or `ProjectConfigContext` (with neutral built-in fallback). *Acceptance:* Rendering `<Subtitles />` without `BTD_PROJECT_CONFIG` shows zero Fajr hex literals (`#131B2E`, `#E8A86B`) and zero `'BTD'` watermark text.
- **R-ARC-07 (Optional `faceless` Rendering Capability, Not Policy):** Keep head rendering capability `'plain' | 'facial' | 'masked'` (aliasing `'faceless'` → `'plain'` and `'restricted'` → `'masked'`) inside `Engine3D/Characters` as a reusable stylized/privacy rendering mode, completely decoupled from religious/editorial rules. *Acceptance:* Core character renderer supports `headMode: 'plain' | 'faceless'` without referencing `islamic`, `adab`, `nabi`, or `sahabat`.
- **R-ARC-08 (BTD Project Pack Extraction):** Move all BTD brand tokens, Fajr themes, Poppins/Inter loader config, `'BTD'` watermark normalizer, Indonesian strings, BTD character templates, `btdValidators`, and BTD showcase storyboards into `src/Projects/BeforeTheDawn/`. *Acceptance:* `BTD_PROJECT_CONFIG` passes `resolveProjectConfig()` and reproduces existing BTD defaults (`1080×1920`, `30 fps`, `'fajr-dawn'`, `'cinematic-stroke'`, `'BTD'`).
- **R-ARC-09 (Strict Subpath Exports):** Configure `package.json#exports` for `.`, `./core`, `./characters`, `./assets`, `./art-direction`, `./production`, `./projects/before-the-dawn`, and `./compat/v5`, preserving ESM (`import`) and TypeScript (`types`) resolution. *Acceptance:* `tsc --noEmit` resolves every subpath import with 0 errors and blocks unexported internal paths.
- **R-ARC-10 (13-Episode Backward Compatibility Layer):** Maintain a root compatibility barrel (`src/compat/v5.ts`, re-exported from `src/lib.ts`) preserving all v5.0.0 public symbols (`createEpisodeStoryboard`, `BTD_COLORS`, `BTD_BRAND_TAG`, `BTD_FONTS`, `BTD_SUBTITLE_DEFAULTS`, `normalizeBrandTag`, `StoryboardRunner`, `validateStoryboard`, etc.) marked `@deprecated Use @before-the-dawn/engine-3d/projects/before-the-dawn`. *Acceptance:* Compatibility contract test imports and executes every legacy v5 export from root `.` matching baseline 69/69 Vitest behavior.
- **R-ARC-11 (Dual-Package Mirror Sync Contract):** Document and script (without mutating git) exact mirroring between `3dstyleanimation-public` (`3dstyleanimation`) and `engine-3d/` (`@before-the-dawn/engine-3d`) so only `package.json` `name` differs while source layout, exports, and SemVer version (`6.0.0`) match identically. *Acceptance:* Automated parity diff check passes ignoring `name`/`repository`/`files`.
- **R-ARC-12 (Deterministic Parallel-Worker Isolation):** Prohibits module-level mutable registries mutated during render. `ProjectConfig` and registries must be passed via React props/context or pure arguments so concurrent Remotion workers rendering different projects/themes never cross-contaminate. *Acceptance:* Unit test renders two distinct `ProjectConfig` objects interleaved across calls with identical deterministic output per config.
- **R-ARC-13 (Locale-Neutral Core Strings):** All core error messages, default titles, taglines, and diegetic fallback labels use English (or empty/configurable i18n keys). Indonesian copy lives strictly in `Projects/BeforeTheDawn/locale/id.ts`. *Acceptance:* Indonesian-word scan over `src/Engine3D/` returns 0 matches.
- **R-ARC-14 (Core Default Canvas & Render Preset Neutrality):** Core `renderPresets` expose neutral named presets (`'landscape-1080p'`, `'portrait-1080x1920'`, `'cinema-scope-239'`, `'square-1080'`); `Projects/BeforeTheDawn` selects `'portrait-1080x1920'` (30 fps). *Acceptance:* Core exports all 4 presets without defaulting `width < height` globally.
- **R-ARC-15 (SemVer 6.0.0 & Migration Guide):** Bump both packages to `6.0.0` (pre-release track `6.0.0-alpha.1` → `6.0.0-rc.1` → `6.0.0`) with a `MIGRATION-V5-TO-V6.md` covering episode opt-in migration, deprecation removal target (`7.0.0`), and rollback notes. *Acceptance:* `package.json` versions follow SemVer 2.0.0; compat barrel stays intact through all `6.x` minors.

---

## 5. Proposed Module Layout, Move Table & Interface Sketches

### 5.1 Exact Move / Rename Table (`src/` → V6 Target)

| Current v5 Path (`src/...`) | Target V6 Path (`src/...`) | Notes |
|---|---|---|
| `engine/core/{prng,cameraPhysics,CameraDirector,CinematicShotSequencer,animations}.*` | `Engine3D/Core/{math,camera,animation}/` | Keep strong deterministic animation/camera foundation intact |
| `engine/physics/*`, `engine/rigging/*`, `engine/locomotion/*`, `engine/interactions/*` | `Engine3D/Core/{physics,ik,locomotion,interactions}/` | Pure deterministic solvers (`dt=1/60s`); zero client knowledge |
| `engine/core/webglPostPass.ts`, `engine/core/LightingRig.tsx`, `engine/core/VolumetricGodRays.tsx` | `Engine3D/ArtDirection/{post,lighting}/` | Wire into linear HDR composer (separate V6 track) |
| `engine/core/{materials,organicMaterials,pbrMaterials,themes}.*` | `Engine3D/ArtDirection/{materials,themes}/` | Strip `'fajr-dawn'` & BTD comments; move `'fajr-dawn'` to BTD project |
| `engine/core/brandTokens.ts` | `Projects/BeforeTheDawn/brand/btdTokens.ts` | Replace core ref with neutral `Engine3D/Core/tokens/brandTokenTypes.ts` |
| `engine/character/*` (except BTD presets) | `Engine3D/Characters/` | Rename `faceless` doc phrasing to capability `'plain'`; keep alias |
| `engine/character/characterTemplates.ts` (BTD-specific archetypes) | Split → `Engine3D/Characters/templates/` (generic) + `Projects/BeforeTheDawn/characters/` | Keep `createCharacterFromTemplate()` reading project registry |
| `engine/{animals,vehicles,mounts,architecture,props,hard-surface,tech,environment,vfx}/*` | `Engine3D/Assets/{animals,vehicles,mounts,architecture,props,hardSurface,tech,environment,vfx}/` | Strip Indonesian fallback strings from `DiegeticDocumentProp.tsx` → locale prop |
| `engine/validation/*` | `Engine3D/Production/validation/` | Structural, continuity, determinism & perf checks only |
| `schema/{storyboard,rig,animals,historical,quality,tech,theme}.ts` | `Engine3D/Production/schema/` | Widen client enums (`ContentPillar`, `ThemePresetId`, `OutfitStyleId`) |
| `schema/builders.ts` | `Engine3D/Production/builders/` | Rename generic `createProjectStoryboard()`; keep `createEpisodeStoryboard()` in BTD + compat |
| `schema/validate.ts` | Split → `Engine3D/Production/validation/coreValidate.ts` + `Projects/BeforeTheDawn/policies/btdValidators.ts` | Pluggable `EditorialPolicyValidator[]` |
| `scenes/StoryboardRunner.tsx` | `Engine3D/Production/runner/StoryboardRunner.tsx` | Accepts `projectConfig?: ProjectConfig` prop; neutral defaults |
| `overlays/{Subtitles,EndCard}.tsx`, `overlays/{cutaway,layout,tech}/*` | `Engine3D/Production/overlays/` | Consume `OverlayBrandTokens` from Context/props; strip `BTD_*` |
| `templates/sceneTemplates.ts` | Split → `Engine3D/Production/templates/` + `Projects/BeforeTheDawn/templates/` | Remove `'fajr-dawn'` hardcoded defaults |
| `storyboards/{character-archetypes,character-showcase,episode-template,tech-prototypes}.ts` | `Projects/BeforeTheDawn/storyboards/` | BTD showcase/starter content with Indonesian copy |
| `scenes/{CinematicV4Showcases,RealismV5Showcases,ShowcaseMatrices,TechShowcaseCompositions}.tsx` | `Projects/BeforeTheDawn/showcases/` (or `examples/` workspace) | Non-core showcase compositions referenced by `Root.tsx` |
| `lib.ts` | `lib.ts` (thin compat barrel → `compat/v5.ts`) + subpath entries | Zero breakage for 13 episodes |
| `__tests__/*` | Mirror split under `Engine3D/**/__tests__` + `Projects/BeforeTheDawn/__tests__` + `compat/__tests__` | Keep baseline 69/69 passing + new decoupling tests |

### 5.2 Public TypeScript Interface Sketch (`Engine3D/Core/config/ProjectConfig.ts`)

```ts
export type ArtDirectionProfileId =
  | 'photorealistic' | 'cinematic-realism' | 'expressive-cinematic-realism'
  | 'stylized-realism' | 'feature-animation' | 'anime-cinematic'
  | 'painterly' | 'graphic-comic' | 'fantasy' | 'minimalist' | (string & {});

export interface BrandTokenConfig {
  brandTag: string;               // '' disables corner watermark (neutral default)
  seriesTitle: string;
  tagline: string;
  normalizeTag?: (raw?: string) => string;
  fonts: { display: string; subtitle: string; body: string; editorial: string; googleFontsUrl?: string };
  colors: {
    bgDark: string; surface: string; border: string; scrimHex: string; scrimRgba: string;
    accentPrimary: string; accentSecondary: string; textPrimary: string; textMuted: string;
  };
  subtitle: {
    defaultStyle: string; fontWeight: number; activeWordScale: number;
    portraitFontSizePx: number; landscapeFontSizePx: number; squareFontSizePx: number;
    portraitBottomPx: number; strokeWidthPx: number;
  };
  watermark: { portraitTopPx: number; portraitLeftPx: number; opacity: number; fontSizePx: number };
}

export interface ValidationContext {
  storyboard: EpisodeStoryboard3D;
  config: ResolvedProjectConfig;
}
export interface EditorialPolicyValidator {
  id: string;
  description: string;
  validate: (ctx: ValidationContext) => ValidationIssue[];
}

export interface RenderPresetSpec {
  id: string;
  width: number;
  height: number;
  fps: number;
  shadowQuality: 'low' | 'standard' | 'high' | 'ultra';
  qualityProfile: QualityProfileId;
}

export interface ProjectConfig {
  id: string;
  locale: string;                                      // e.g. 'en', 'id-ID'
  defaultArtDirection: ArtDirectionProfileId;          // default 'expressive-cinematic-realism'
  defaultThemeId: string;
  defaultRenderPresetId: string;
  brand: BrandTokenConfig;
  themes: Readonly<Record<string, ThemePaletteSpec>>;
  renderPresets: Readonly<Record<string, RenderPresetSpec>>;
  characterTemplates: Readonly<Record<string, CharacterReference3D>>;
  outfitStyles?: Readonly<Record<string, unknown>>;
  assetLibrary?: Readonly<Record<string, unknown>>;
  animationProfiles?: Readonly<Record<string, unknown>>;
  sceneTemplates?: Readonly<Record<string, (...args: unknown[]) => StoryboardScene3D>>;
  validators: readonly EditorialPolicyValidator[];
  strings?: Readonly<Record<string, string>>;          // optional localized labels
}

export function resolveProjectConfig(partial?: Partial<ProjectConfig>): Readonly<ProjectConfig>;
export function createProjectStoryboard(
  input: CompactEpisodeInput,
  config?: Partial<ProjectConfig>
): EpisodeStoryboard3D;
```

### 5.3 Package Exports & 13-Episode Compatibility Strategy

```json
{
  "name": "3dstyleanimation",
  "version": "6.0.0",
  "exports": {
    ".": { "types": "./dist/compat/v5.d.ts", "import": "./dist/compat/v5.js" },
    "./core": { "types": "./dist/Engine3D/Core/index.d.ts", "import": "./dist/Engine3D/Core/index.js" },
    "./characters": { "types": "./dist/Engine3D/Characters/index.d.ts", "import": "./dist/Engine3D/Characters/index.js" },
    "./assets": { "types": "./dist/Engine3D/Assets/index.d.ts", "import": "./dist/Engine3D/Assets/index.js" },
    "./art-direction": { "types": "./dist/Engine3D/ArtDirection/index.d.ts", "import": "./dist/Engine3D/ArtDirection/index.js" },
    "./production": { "types": "./dist/Engine3D/Production/index.d.ts", "import": "./dist/Engine3D/Production/index.js" },
    "./projects/before-the-dawn": {
      "types": "./dist/Projects/BeforeTheDawn/index.d.ts",
      "import": "./dist/Projects/BeforeTheDawn/index.js"
    },
    "./compat/v5": { "types": "./dist/compat/v5.d.ts", "import": "./dist/compat/v5.js" }
  }
}
```

- **How the 13 episodes keep working unmodified:** `file:../../engine-3d` continues to resolve `"."` → `compat/v5`, which binds `BTD_PROJECT_CONFIG` inside deprecated wrappers `createEpisodeStoryboard()` and `validateStoryboard()` (automatically attaching `btdEditorialValidators` and BTD defaults). New episodes opt in cleanly via `@before-the-dawn/engine-3d/production` + `/projects/before-the-dawn`.
- **Important nuance:** During `6.x`, the deprecated root `validateStoryboard(sb)` preserves v5 behavior (enforcing BTD rules when `pillar === 'islamic-history'`), whereas `validateStoryboard` imported from `./production` is strictly project-neutral unless `{ validators }` is passed.
- **SemVer 6.0.0 plan:** `6.0.0-alpha.1` (folder move + `ProjectConfig` + compat barrel, baseline 69/69 tests green) → `6.0.0-rc.1` (verify against 1–2 representative BTD episodes via `tsc` + Remotion check) → `6.0.0` (mirror to `engine-3d/`, publish GitHub release + migration doc). Plan removal of `compat/v5` no earlier than `7.0.0`.

---

## 6. Dependencies to Add / Avoid

| Package | Action | License | Size | Compat w/ Three `^0.174` / Remotion `^4.0.286` | Rationale |
|---|---|---|---|---|---|
| None (pure TS + existing deps) | **Prefer zero new runtime deps** | MIT (internal) | 0 kB | Native | `ProjectConfig`, registries, validator pipeline, and compat barrel need zero external libraries |
| `zod` / `ajv` | **Avoid (optional dev/future only)** | MIT | ~13–120 kB | Compatible, unnecessary | Existing TS types + pure validator functions already cover static checks with zero bundle cost |
| `inversify` / DI containers | **Avoid** | MIT | Heavy + decorator metadata | Fragile with bundlers/ESM | Plain React Context + immutable `ProjectConfig` is simpler, faster, and deterministic across parallel workers |
| `three/examples/jsm/*` | Allowed (already bundled) | MIT ([three LICENSE](https://github.com/mrdoob/three.js/blob/master/LICENSE)) | Tree-shaken | Native (`^0.174`) | Not required for decoupling itself; note `"sideEffects"` care when tree-shaking addons |

---

## 7. Risks & Open Questions

1. **Dual semantics of `validateStoryboard()`:** Root compat export (`compat/v5`) must keep enforcing BTD `faceless`/era rules for existing 13 episodes while `./production` stays neutral. Risk: confusion if devs mix imports; mitigate with clear JSDoc `@deprecated` warnings and distinct import paths.
2. **Unverified internal hits in `engine/character/{Headgear,WardrobeMeshes}.tsx` and `schema/rig.ts`:** Our filename scan flagged `Poppins/Inter` (likely substring or comment match for `Inter`) and `BTD` references inside `materials.tsx`, `organicMaterials.ts`, `pbrMaterials.ts`, `CameraDirector.tsx`, `VolumetricGodRays.tsx`, and `ProceduralTerrain.tsx`. Each file must be line-audited during implementation before moving.
3. **Remotion/Webpack `exports` & path-alias compatibility:** Remotion 4's Webpack/Rspack config and episode `tsconfig.json` files must be verified to honor `package.json#exports` subpath entries (e.g. `moduleResolution: "bundler"` vs legacy `"node"`). If any episode still uses `"node"`, add a fallback `typesVersions` map in `package.json`.
4. **External `file:../../engine-3d` deep-path imports:** Audit the 13 BTD episode repos before `6.0.0` to confirm none import internal relative paths like `@before-the-dawn/engine-3d/src/engine/core/brandTokens` directly; `"exports"` intentionally blocks unexported internals.
5. **Showcases & `Root.tsx` placement:** Confirm whether the ~26 showcase compositions stay inside `Projects/BeforeTheDawn/showcases/` or split into `Engine3D/Showcases/` (universal ECR/style demos) vs `Projects/BeforeTheDawn/showcases/` (historical/BTD demos).
6. **Indonesian copy in `DiegeticDocumentProp.tsx`:** Line-audit needed to extract default manuscript/document text into injectable `content` / `locale` props rather than leaving Indonesian literals in `Engine3D/Assets/props/`.
