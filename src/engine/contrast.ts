import { rendererHandle } from './rendererHandle';

export type RGB = [number, number, number];

export const hexRgb = (hex: string): RGB => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const lin = (c: number) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
/** WCAG relative luminance. */
export const luminance = ([r, g, b]: RGB) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
/** WCAG contrast ratio between two luminances. */
export const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

let sampler: CanvasRenderingContext2D | null = null;
const SW = 48;
const SH = 32;

export type Layer = { hex: string; alpha: number };
/** Pixels behind an element, row by row, on a w x h grid. */
export type Sample = { px: RGB[]; w: number; h: number };

/**
 * The live art's pixels behind `el`, downsampled (at most 48 x 32).
 * Returns null when there is no WebGL canvas to sample.
 */
export function sampleBehind(el: Element): Sample | null {
  const gl = rendererHandle.current?.canvas;
  if (!gl || !gl.width) return null;
  const cr = gl.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const k = gl.width / cr.width;
  const sx = Math.max(0, (r.left - cr.left) * k);
  const sy = Math.max(0, (r.top - cr.top) * k);
  const sw = Math.min(gl.width - sx, r.width * k);
  const sh = Math.min(gl.height - sy, r.height * k);
  if (sw < 1 || sh < 1) return null;
  if (!sampler) {
    const c = document.createElement('canvas');
    c.width = SW;
    c.height = SH;
    sampler = c.getContext('2d', { willReadFrequently: true });
    if (!sampler) return null;
  }
  const dw = Math.max(1, Math.min(SW, Math.round(sw / 3)));
  const dh = Math.max(1, Math.min(SH, Math.round(sh / 3)));
  sampler.clearRect(0, 0, SW, SH);
  sampler.drawImage(gl, sx, sy, sw, sh, 0, 0, dw, dh);
  const d = sampler.getImageData(0, 0, dw, dh).data;
  const out: RGB[] = [];
  for (let i = 0; i < d.length; i += 4) out.push([d[i], d[i + 1], d[i + 2]]);
  return { px: out, w: dw, h: dh };
}

/**
 * Contrast between `textHex` and sampled pixels, at the low end: the 5th percentile,
 * so a few stray pixels don't decide the result but a ribbon crossing does.
 * `layer` blends a translucent backing over the art first, as the page would show it.
 */
export function lowContrast(px: RGB[], textHex: string, layer?: Layer): number {
  const lt = luminance(hexRgb(textHex));
  const s = layer ? hexRgb(layer.hex) : null;
  const a = layer?.alpha ?? 0;
  const out = px.map((p) => ratio(lt, luminance(s ? [p[0] * (1 - a) + s[0] * a, p[1] * (1 - a) + s[1] * a, p[2] * (1 - a) + s[2] * a] : p)));
  out.sort((x, y) => x - y);
  return out[Math.floor(out.length * 0.05)];
}
