export type GradientStyle = 'ribbon' | 'mesh' | 'flow' | 'ripple' | 'voxel' | 'particles';

export type GradientParams = {
  /** ribbon: twisting bands of light over a background. mesh: soft full-bleed color fields.
   *  flow: a moving liquid surface. ripple: rings spreading across a surface.
   *  voxel: a cube of small cubes wearing away at one corner;
   *  particles: shaded beads orbiting a tilted ring, clumped on one side. */
  style: GradientStyle;
  /** 3–5 hex colors (#rrggbb). Ribbon: run across each band. Mesh: the first is the base layer. */
  colors: string[];
  /** Ribbon, voxel and particles: background color behind the art. */
  background: string;
  /** Ribbon only: band width, 0.05–0.6. */
  width: number;
  /** Ribbon only: how much the bands twist and fold, 0–2. */
  twist: number;
  /** Ribbon only: how much the bands curve, 0–1.5. */
  curve: number;
  /** Ribbon only: silk-like streaks along the bands, 0–1. */
  fibers: number;
  /** Ribbon only: widening along the length (prism wedge), 0–1.5. */
  spread: number;
  /** Ribbon only: soft color wash off the bands (long above, short below), 0–1. */
  glow: number;
  /** Ribbon only: number of bands, 1–3. */
  ribbons: number;
  /** Ripple only: rings per frame height, 2–16. */
  rings: number;
  /** Ripple only: number of drops, 1–3. */
  drops: number;
  /** Flow and ripple: how deep the surface looks, 0–1.5. */
  relief: number;
  /** Flow and ripple: camera tilt toward a horizon, 0 (straight down) – 1; particles: how far the ring leans back. */
  tilt: number;
  /** Flow and ripple: highlights and soap-film color shift on slopes, 0–1; particles: the beads' shine. */
  sheen: number;
  /** Flow only: fine chop on the surface, 0–1. */
  detail: number;
  /** Voxel only: cubes along each edge, 4–20. */
  grid: number;
  /** Voxel only: how far the top corner has worn away, 0–1. */
  breakup: number;
  /** Voxel only: how much the blocks move: push out of and sink into the faces, and how far broken-off pieces float, 0–1. */
  drift: number;
  /** Voxel only: gap between the small cubes, 0–0.4 of a cube. */
  gap: number;
  /** Particles only: how many beads, 0–1. */
  density: number;
  /** Particles only: bead size, 0–1. */
  bead: number;
  /** Particles only: how loosely beads spread on the thin side of the ring, 0–1. */
  scatter: number;
  /** Lift anything too dark so dark text (#1B1E2B) passes WCAG AA anywhere on the art. Default true. */
  textSafe?: boolean;
  /** Time multiplier, 0–2. */
  speed: number;
  /** Edge softness ("blur"), 0.05–1. */
  softness: number;
  /** Film grain amount, 0–0.25. */
  grain: number;
  /** Direction in degrees, -180–180 (ripple: where the light comes from). */
  angle: number;
  /** Mesh only: domain-warp strength, 0–1.5. */
  intensity: number;
  /** Mesh and flow: pattern scale; voxel and particles: how small the shape sits in the frame. 0.3–3. Higher = smaller shapes. */
  scale: number;
  /** Picks a different region of the noise field. */
  seed: number;
};

export type RendererOptions = { maxDpr?: number; fps?: number };

export type FrameRect = { x: number; y: number; w: number; h: number };

export declare const VERT: string;
export declare const FRAG: string;

export declare class GradientRenderer {
  constructor(canvas: HTMLCanvasElement, params: GradientParams, opts?: RendererOptions);
  readonly canvas: HTMLCanvasElement;
  params: GradientParams;
  time: number;
  /** Compose around a frame (CSS px from the canvas's top-left); null frames the whole canvas. */
  setFrame(frame: FrameRect | null): void;
  playing: boolean;
  readonly reducedMotion: boolean;
  /** True while the GPU has dropped the WebGL context; drawing resumes on its own once it is restored. */
  readonly lost: boolean;
  setParams(p: Partial<GradientParams>): void;
  setPlaying(on: boolean): void;
  start(): void;
  stop(): void;
  draw(): void;
  destroy(): void;
  exportPNG(width: number, height: number): Promise<Blob>;
}
