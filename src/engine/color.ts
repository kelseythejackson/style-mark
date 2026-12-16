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
