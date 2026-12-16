import { hslToHex, liftForText } from './color';
import { hexRgb, luminance, ratio } from './contrast';
import { MAX_COLORS, STARTERS, type GradientParams, type GradientStyle } from './types';

/** Moods steer the colors added around the brand colors and how the art moves. */
export const MOODS = ['Calm', 'Bold', 'Playful', 'Premium', 'Technical'] as const;
export type Mood = (typeof MOODS)[number];

export type Cues = { colors: string[]; mood: Mood | null };
export type BrandOption = { style: GradientStyle; label: string; params: GradientParams; darkText: number };

/** The dark text the readability check uses everywhere (In context uses the same). */
export const DARK_TEXT = '#1B1E2B';

/** Each round shows four of these, in this order, starting one further along each time. */
const ROTATION: { style: GradientStyle; label: string; starter: string }[] = [
  { style: 'ribbon', label: 'Ribbon', starter: 'Silk ribbon' },
  { style: 'mesh', label: 'Mesh', starter: 'Mesh' },
  { style: 'flow', label: 'Flow', starter: 'Liquid' },
  { style: 'ripple', label: 'Ripple', starter: 'Soap film' },
  { style: 'particles', label: 'Particles', starter: 'Bead ring' },
];

type MoodSpec = {
  /** Hue offsets, in degrees from a brand color, for the colors added to the palette. */
  hues: number[];
  sat: (s: number) => number;
  /** Lightness range for added colors. */
  light: [number, number];
  /** Multipliers and overrides on the starter's motion and finish. */
  speed: number;
  softness: number;
  grain: number;
  /** Ribbon and particles: background tint saturation (0 is white). */
  tint: number;
  /** Keep added colors out of yellow-green, which turns acid at high saturation. */
  avoidLime?: boolean;
};

/** Yellow-green hues, 65–110°, move to the nearer edge: warm yellow or green. */
export const LIME = [65, 110] as const;
const outOfLime = (hue: number) => (hue <= LIME[0] || hue >= LIME[1] ? hue : hue - LIME[0] < LIME[1] - hue ? LIME[0] - 15 : LIME[1] + 20);

const MOOD_SPECS: Record<Mood | 'none', MoodSpec> = {
  none: { hues: [30, -30, 180], sat: (s) => Math.max(s, 0.55), light: [0.6, 0.78], speed: 1, softness: 1, grain: 1, tint: 0.25 },
  Calm: { hues: [20, -20, 45], sat: (s) => Math.min(s, 0.55), light: [0.72, 0.86], speed: 0.6, softness: 1.4, grain: 0.5, tint: 0.3 },
  // Neighbours rather than the opposite hue: rich and saturated without clashing (purple no longer gets lime)
  Bold: { hues: [40, -40, 80], sat: (s) => Math.max(s, 0.8), light: [0.52, 0.64], avoidLime: true, speed: 1.3, softness: 0.7, grain: 1, tint: 0 },
  Playful: { hues: [120, 240, 60], sat: () => 0.85, light: [0.62, 0.72], speed: 1.2, softness: 1, grain: 0.5, tint: 0.45 },
  Premium: { hues: [12, -12, 0], sat: (s) => s * 0.45, light: [0.7, 0.86], speed: 0.7, softness: 1.2, grain: 2, tint: 0.12 },
  Technical: { hues: [-25, 200, 160], sat: (s) => Math.min(s, 0.65), light: [0.58, 0.74], speed: 0.9, softness: 0.6, grain: 0.3, tint: 0.15 },
};

export function hexToHsl(hex: string): [number, number, number] {
  const [r, g, b] = hexRgb(hex).map((c) => c / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
}

/** Small deterministic PRNG, so the same cues and round always give the same options. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hashCues = (c: Cues) => [...c.colors.join(''), ...(c.mood ?? '')].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619), 2166136261);

const lum = (hex: string) => luminance(hexRgb(hex));

/** Up to 5 colors: the brand colors first, then colors picked around them for the mood. */
export function buildPalette(cues: Cues, round = 0): string[] {
  const brand = [...new Set(cues.colors.map((c) => c.toLowerCase()))].slice(0, MAX_COLORS);
  if (!brand.length) return [];
  const spec = MOOD_SPECS[cues.mood ?? 'none'];
  const rand = rng(hashCues(cues) + round * 7919);
  const out = [...brand];
  for (let k = 0; out.length < MAX_COLORS; k++) {
    // Take the hue from the most colorful brand color, so a near-black brand color still yields color
    const source = [...brand].sort((a, b) => hexToHsl(b)[1] - hexToHsl(a)[1])[k % brand.length];
    const [h, s] = hexToHsl(source);
    const jitter = (rand() - 0.5) * 24 + round * 17;
    const raw = (h + spec.hues[k % spec.hues.length] + jitter + 720) % 360;
    const hue = spec.avoidLime ? outOfLime(raw) : raw;
    const [lo, hi] = spec.light;
    const light = lo + (hi - lo) * (k / 2 + rand() * 0.3) / 1.3;
    out.push(hslToHex(hue, Math.min(1, spec.sat(s || 0.5)), Math.min(hi, light)));
  }
  return out;
}

/** Order the palette the way each style reads it. */
function arrange(style: GradientStyle, palette: string[]): string[] {
  const byLight = [...palette].sort((a, b) => lum(a) - lum(b));
  if (style === 'flow' || style === 'ripple' || style === 'particles') return byLight; // deep to light
  if (style === 'ribbon') return [...palette].sort((a, b) => hexToHsl(a)[0] - hexToHsl(b)[0]); // a spectrum along the band
  return palette; // mesh: the first brand color is the base
}

/** The lowest contrast dark text gets against any color the art can show, after "Black text safe". */
export function darkTextContrast(p: GradientParams): number {
  const shown = p.style === 'ribbon' || p.style === 'particles' || p.style === 'voxel' ? [...p.colors, p.background] : p.colors;
  const text = lum(DARK_TEXT);
  return Math.min(...shown.map((c) => ratio(lum(p.textSafe === false ? c : liftForText(c)), text)));
}

/** Four looks from the cues. A later round starts on a different style and picks different added colors. */
export function makeOptions(cues: Cues, round = 0): BrandOption[] {
  const palette = buildPalette(cues, round);
  if (!palette.length) return [];
  // A palette needs at least 3 colors; buildPalette always returns 5.
  const spec = MOOD_SPECS[cues.mood ?? 'none'];
  const rand = rng(hashCues(cues) ^ (round + 1) * 2654435761);
  const [h] = hexToHsl(palette.find((c) => hexToHsl(c)[1] > 0.15) ?? palette[0]);
  const background = hslToHex(h, spec.tint, 0.95);
  return [0, 1, 2, 3].map((i) => {
    const r = ROTATION[(round + i) % ROTATION.length];
    const base = STARTERS.find((s) => s.name === r.starter)!.params;
    const params: GradientParams = {
      ...base,
      colors: arrange(r.style, palette),
      background,
      textSafe: true,
      speed: +(base.speed * spec.speed).toFixed(2),
      softness: +Math.min(1, Math.max(0.05, base.softness * spec.softness)).toFixed(2),
      grain: +Math.min(0.25, base.grain * spec.grain).toFixed(3),
      seed: Math.floor(rand() * 10000),
    };
    return { style: r.style, label: r.label, params, darkText: darkTextContrast(params) };
  });
}

/**
 * The main colors of an image, from its RGBA pixels: up to `max` colors, most common first,
 * skipping transparent pixels, near-white background and colors too close to one already picked.
 */
export function dominantColors(px: Uint8ClampedArray, max = 3): string[] {
  const buckets = new Map<number, { n: number; r: number; g: number; b: number }>();
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 128) continue;
    const [r, g, b] = [px[i], px[i + 1], px[i + 2]];
    if (r > 240 && g > 240 && b > 240) continue;
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const k = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
    k.n++;
    k.r += r;
    k.g += g;
    k.b += b;
    buckets.set(key, k);
  }
  const picked: [number, number, number][] = [];
  for (const k of [...buckets.values()].sort((a, b) => b.n - a.n)) {
    const c: [number, number, number] = [k.r / k.n, k.g / k.n, k.b / k.n];
    if (picked.every((p) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) > 60)) picked.push(c);
    if (picked.length >= max) break;
  }
  return picked.map((c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`);
}

/** Read an image file on the device and return its main colors. Nothing is uploaded. */
export async function colorsFromImage(file: Blob): Promise<string[]> {
  const bmp = await createImageBitmap(file);
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];
  ctx.drawImage(bmp, 0, 0, size, size);
  bmp.close();
  return dominantColors(ctx.getImageData(0, 0, size, size).data);
}
