import type { GradientRenderer } from './runtime.js';

/** The live preview renderer, used by image export. Null when WebGL2 is unavailable. */
export const rendererHandle: { current: GradientRenderer | null } = { current: null };
