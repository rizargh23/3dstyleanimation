/**
 * Public Library Entrypoint for `3dstyleanimation` / `@before-the-dawn/engine-3d` (v6.0.0-alpha.1).
 *
 * Root `.` re-exports the v5.0.0 compatibility barrel (`src/compat/v5.ts`) so all
 * existing BeforeTheDawn episodes compile unchanged through `6.x`.
 * New universal projects should import from subpath exports:
 *   `./core`, `./characters`, `./assets`, `./art-direction`, `./production`,
 *   `./projects/before-the-dawn`, or the `Engine3D` namespace below.
 */
export * from './compat/v5';
export * as Engine3D from './Engine3D';
