export type GradientStyle = 'ribbon' | 'mesh' | 'flow' | 'ripple';

export type GradientParams = {
  /** ribbon: twisting bands of light over a background. mesh: soft full-bleed color fields.
   *  flow: a moving liquid surface. ripple: rings spreading across a surface. */
  style: GradientStyle;
  /** 3–5 hex colors (#rrggbb). Ribbon: run across each band. Mesh: the first is the base layer. */
  colors: string[];
  /** Ribbon only: background color behind the bands. */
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
  /** Flow and ripple: camera tilt toward a horizon, 0 (straight down) – 1. */
  tilt: number;
  /** Flow and ripple: highlights and soap-film color shift on slopes, 0–1. */
  sheen: number;
  /** Flow only: fine chop on the surface, 0–1. */
  detail: number;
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
  /** Mesh and flow: pattern scale, 0.3–3. Higher = smaller shapes. */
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
