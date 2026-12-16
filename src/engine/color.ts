import type { GradientParams } from './types';

export function hslToHex(h: number, s: number, l: number): string {
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const c = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(c * 255).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

let probe: CanvasRenderingContext2D | null | undefined;

/**
 * Read a color the way people paste it: #RRGGBB, #RGB, the same without "#",
 * rgb(…), hsl(…) or a CSS color name. Returns lowercase #rrggbb, or null when it
 * isn't an opaque color. Non-hex forms are resolved by the browser's own CSS parser.
 */
export function parseColor(input: string): string | null {
  const s = input.trim().toLowerCase();
  if (!s) return null;
  const hex = s.match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/);
  if (hex) {
    const h = hex[1];
    return `#${h.length === 3 ? [...h].map((c) => c + c).join('') : h}`;
  }
  if (typeof document === 'undefined') return null;
  probe ??= document.createElement('canvas').getContext('2d');
  if (!probe) return null;
  // Two different sentinels: an invalid value leaves fillStyle unchanged, so it can't match both.
  const read = (sentinel: string) => {
    probe!.fillStyle = sentinel;
    probe!.fillStyle = s;
    return probe!.fillStyle;
  };
  const a = read('#000000');
  const b = read('#ffffff');
  // Opaque colors come back as #rrggbb; translucent ones as rgba(…), which a gradient stop can't use.
  return a === b && typeof a === 'string' && a.startsWith('#') ? a : null;
}

/** Luminance floor for "Black text safe": keep in sync with the 0.26 in the shader (runtime.js). */
export const TEXT_SAFE_FLOOR = 0.26;

/**
 * The color "Black text safe" shows in place of `hex`: the shader's lift, done once on the CPU.
 * Brightens in the same hue first, then mixes in white for whatever is left. Returns `hex` itself
 * when it is already light enough. Uses the shader's 2.2 gamma, not the sRGB curve, so it matches.
 */
export function liftForText(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  let lin = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => (c / 255) ** 2.2);
  const lum = (v: number[]) => 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  const L = lum(lin);
  if (L >= TEXT_SAFE_FLOOR) return hex;
  const m = Math.max(...lin);
  if (m > 1e-4) lin = lin.map((c) => c * Math.min(TEXT_SAFE_FLOOR / Math.max(L, 1e-5), 1 / m));
  const L2 = lum(lin);
  const t = Math.max(0, (TEXT_SAFE_FLOOR - L2) / (1 - L2));
  lin = lin.map((c) => c + (1 - c) * t);
  return `#${lin.map((c) => Math.round(Math.min(1, c) ** (1 / 2.2) * 255).toString(16).padStart(2, '0')).join('')}`;
}

export const randomHex = () => hslToHex(Math.random() * 360, 0.65 + Math.random() * 0.3, 0.5 + Math.random() * 0.2);

/** Small deterministic PRNG so the CSS fallback is stable per seed. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Static CSS approximation.
 * Ribbon: one diagonal spectrum band over the background. Mesh: one radial-gradient per accent over the base.
 * Flow: the palette top (haze) to bottom (deep). Ripple: soft rings over the palette, center out.
 * Voxel: a soft light-to-deep block of the palette over the background, with a floor shadow.
 * Particles: a soft ring of the palette over the background.
 */
export function cssLayers(p: GradientParams) {
  if (p.style === 'ribbon') {
    const n = p.colors.length - 1;
    const stops = p.colors.map((c, i) => `${c} ${Math.round(38 + (24 * i) / n)}%`);
    return {
      base: p.background,
      layers: [`linear-gradient(${Math.round(120 - p.angle)}deg, transparent 30%, ${stops.join(', ')}, transparent 70%)`],
    };
  }
  if (p.style === 'flow') {
    const n = p.colors.length - 1;
    const stops = [...p.colors].reverse().map((c, i) => `${c} ${Math.round((100 * i) / n)}%`);
    return { base: p.colors[0], layers: [`linear-gradient(180deg, ${stops.join(', ')})`] };
  }
  if (p.style === 'ripple') {
    const n = p.colors.length - 1;
    const stops = p.colors.map((c, i) => `${c} ${Math.round(20 + (60 * i) / n)}%`);
    const ring = Math.max(2, Math.round(50 / p.rings));
    return {
      base: p.colors[p.colors.length - 1],
      layers: [
        `repeating-radial-gradient(circle, rgb(255 255 255 / 0.22) 0 ${ring / 2}%, transparent ${ring}%)`,
        `radial-gradient(circle, ${stops.join(', ')})`,
      ],
    };
  }
  if (p.style === 'voxel') {
    const c = p.colors;
    const [deep, mid, light] = [c[0], c[Math.floor(c.length / 2)], c[c.length - 1]];
    return {
      base: p.background,
      layers: [
        // plain images only: the CSS export lists these under background-image
        `radial-gradient(ellipse 20% 30% at 48% 40%, ${light}, ${mid} 55%, ${deep} 96%, transparent 100%)`,
        `radial-gradient(ellipse at 50% 85%, rgb(0 0 0 / 0.18), transparent 40%)`,
      ],
    };
  }
  if (p.style === 'particles') {
    const c = p.colors;
    const [deep, mid, light] = [c[0], c[Math.floor(c.length / 2)], c[c.length - 1]];
    return {
      base: p.background,
      layers: [
        `radial-gradient(ellipse 34% 22% at 50% 50%, transparent 55%, ${light} 66%, ${mid} 76%, ${deep} 86%, transparent 97%)`,
      ],
    };
  }
  const rnd = mulberry32(p.seed + 1);
  const [base, ...rest] = p.colors;
  const reach = Math.round(45 + p.softness * 30);
  const layers = rest.map(
    (c) => `radial-gradient(at ${Math.round(rnd() * 100)}% ${Math.round(rnd() * 100)}%, ${c} 0, transparent ${reach}%)`,
  );
  return { base, layers };
}

export function cssBackground(p: GradientParams): string {
  const { base, layers } = cssLayers(p);
  return [...layers, base].join(', ');
}
