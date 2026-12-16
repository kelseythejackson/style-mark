import type { GradientParams, GradientStyle } from './runtime.js';

export type { GradientParams, GradientStyle };

export const MIN_COLORS = 3;
export const MAX_COLORS = 5;

/** Hidden styles stay out of the style menu but still render, so saved looks and share links that use them keep working. */
export const STYLES: { id: GradientStyle; label: string; hidden?: boolean }[] = [
  { id: 'ribbon', label: 'Ribbon' },
  { id: 'mesh', label: 'Mesh' },
  { id: 'flow', label: 'Flow' },
  { id: 'ripple', label: 'Ripple' },
  { id: 'voxel', label: 'Voxel', hidden: true }, // needs more visual work
  { id: 'particles', label: 'Particles' },
];

/** Settings each starter shares unless it says otherwise (the surface, voxel and particle ones are unused by ribbon and mesh). */
const SURFACE = { rings: 6, drops: 1, relief: 0.8, tilt: 0, sheen: 0.4, detail: 0.4, grid: 12, breakup: 0.45, drift: 0.3, gap: 0.1, density: 0.6, bead: 0.5, scatter: 0.6, textSafe: true };

/** Built-in starting points. Each is a complete set of params. Hidden ones are kept but not shown in Start from. */
export const STARTERS: { name: string; params: GradientParams; hidden?: boolean }[] = [
  {
    name: 'Silk ribbon',
    params: {
      ...SURFACE,
      style: 'ribbon',
      colors: ['#a5c8ff', '#8b5cf6', '#ff4fb8', '#ff8a1f', '#ffc93c'],
      background: '#ffffff',
      width: 0.19,
      twist: 0.8,
      curve: 0.9,
      fibers: 0.55,
      spread: 0.35,
      ribbons: 3,
      glow: 0,
      speed: 0.4,
      softness: 0.18,
      grain: 0,
      angle: -40,
      intensity: 0.5,
      scale: 0.8,
      seed: 7,
    },
  },
  {
    name: 'Horizon',
    params: {
      ...SURFACE,
      style: 'ribbon',
      colors: ['#ff5f6d', '#ffb36b', '#ffe27a', '#8fe3cf', '#7fb2ff'],
      background: '#ebebeb',
      width: 0.045,
      twist: 0.35,
      curve: 0.55,
      fibers: 0,
      spread: -0.5,
      ribbons: 1,
      glow: 0.85,
      speed: 0.25,
      softness: 0.6,
      grain: 0.015,
      angle: 9,
      intensity: 0.5,
      scale: 0.8,
      seed: 7,
    },
  },
  {
    name: 'Mesh',
    params: {
      ...SURFACE,
      style: 'mesh',
      colors: ['#1b1035', '#7b61ff', '#2ec4b6', '#ff5e5b', '#ffb84d'],
      background: '#ffffff',
      width: 0.26,
      twist: 0.8,
      curve: 0.8,
      fibers: 0.5,
      spread: 0.35,
      ribbons: 3,
      glow: 0,
      speed: 0.5,
      softness: 0.55,
      grain: 0.04,
      angle: -20,
      intensity: 0.5,
      scale: 0.8,
      seed: 7,
    },
  },
  {
    name: 'Open water',
    hidden: true,
    params: {
      ...SURFACE,
      style: 'flow',
      colors: ['#0a1324', '#1c3150', '#3e5b82', '#93a6c0', '#dfe3e9'],
      background: '#ffffff',
      width: 0.26, twist: 0.8, curve: 0.8, fibers: 0.5, spread: 0.35, ribbons: 3, glow: 0,
      relief: 0.9,
      detail: 0.6,
      tilt: 0.7,
      sheen: 0.55,
      speed: 0.45,
      softness: 0.35,
      grain: 0.02,
      angle: 15,
      intensity: 0.5,
      scale: 0.7,
      seed: 7,
    },
  },
  {
    name: 'Liquid',
    hidden: true,
    params: {
      ...SURFACE,
      style: 'flow',
      colors: ['#2a0f5c', '#6b4dff', '#ff6fb5', '#ffc46b'],
      background: '#ffffff',
      width: 0.26, twist: 0.8, curve: 0.8, fibers: 0.5, spread: 0.35, ribbons: 3, glow: 0,
      relief: 0.9,
      detail: 0.2,
      tilt: 0.45,
      sheen: 0.55,
      speed: 0.35,
      softness: 0.4,
      grain: 0.02,
      angle: 15,
      intensity: 0.5,
      scale: 0.5,
      seed: 7,
    },
  },
  {
    name: 'Still water',
    params: {
      ...SURFACE,
      style: 'ripple',
      colors: ['#c9ccd2', '#e2e4e8', '#f2f3f5', '#ffffff'],
      background: '#ffffff',
      width: 0.26, twist: 0.8, curve: 0.8, fibers: 0.5, spread: 0.35, ribbons: 3, glow: 0,
      rings: 5,
      drops: 1,
      relief: 0.7,
      tilt: 0.2,
      sheen: 0.2,
      speed: 0.4,
      softness: 0.8,
      grain: 0.01,
      angle: 0,
      intensity: 0.5,
      scale: 0.8,
      seed: 7,
    },
  },
  {
    name: 'Soap film',
    hidden: true,
    params: {
      ...SURFACE,
      style: 'ripple',
      colors: ['#2f7fbf', '#6fb0de', '#b8c8ec', '#efb8d8', '#f4f8ff'],
      background: '#ffffff',
      width: 0.26, twist: 0.8, curve: 0.8, fibers: 0.5, spread: 0.35, ribbons: 3, glow: 0,
      rings: 4.5,
      drops: 1,
      relief: 0.9,
      tilt: 0,
      sheen: 0.7,
      speed: 0.35,
      softness: 0.8,
      grain: 0.03,
      angle: 0,
      intensity: 0.5,
      scale: 0.8,
      seed: 7,
    },
  },
  {
    name: 'Voxel cube',
    hidden: true,
    params: {
      ...SURFACE,
      style: 'voxel',
      colors: ['#4733e0', '#7b61ff', '#a577ff', '#d8c6ff', '#f5f7fc'],
      background: '#c6b7f7',
      width: 0.26, twist: 0.8, curve: 0.8, fibers: 0.5, spread: 0.35, ribbons: 3, glow: 0,
      grid: 12,
      breakup: 0.45,
      drift: 0.3,
      gap: 0.1,
      speed: 0.4,
      softness: 0.3,
      grain: 0.01,
      angle: 0,
      intensity: 0.5,
      scale: 1,
      seed: 7,
    },
  },
  {
    name: 'Bead ring',
    params: {
      ...SURFACE,
      style: 'particles',
      colors: ['#4733e0', '#7b61ff', '#a577ff', '#d8c6ff', '#f5f7fc'],
      background: '#e9e4fb',
      width: 0.26, twist: 0.8, curve: 0.8, fibers: 0.5, spread: 0.35, ribbons: 3, glow: 0,
      density: 0.6,
      bead: 0.5,
      scatter: 0.6,
      tilt: 0.45,
      sheen: 0.5,
      speed: 0.5,
      softness: 0.4,
      grain: 0.01,
      angle: 0,
      intensity: 0.5,
      scale: 1,
      seed: 7,
    },
  },
];

export const DEFAULT_PARAMS: GradientParams = STARTERS[0].params;

export type NumericKey = Exclude<keyof GradientParams, 'colors' | 'seed' | 'style' | 'background' | 'textSafe'>;

export type ControlDef = {
  key: NumericKey;
  label: string;
  min: number;
  max: number;
  step: number;
  styles: GradientStyle[];
  format: (v: number) => string;
};

const pct = (max: number) => (v: number) => `${Math.round((v / max) * 100)}%`;
const ALL: GradientStyle[] = ['ribbon', 'mesh', 'flow', 'ripple', 'voxel', 'particles'];
const SURFACES: GradientStyle[] = ['flow', 'ripple'];

export const CONTROLS: ControlDef[] = [
  { key: 'speed', label: 'Speed', min: 0, max: 2, step: 0.01, styles: ALL, format: (v) => `${v.toFixed(2)}×` },
  { key: 'ribbons', label: 'Ribbons', min: 1, max: 3, step: 1, styles: ['ribbon'], format: (v) => String(v) },
  { key: 'width', label: 'Width', min: 0.02, max: 0.6, step: 0.01, styles: ['ribbon'], format: pct(0.6) },
  { key: 'twist', label: 'Twist', min: 0, max: 2, step: 0.01, styles: ['ribbon'], format: pct(2) },
  { key: 'curve', label: 'Curve', min: 0, max: 1.5, step: 0.01, styles: ['ribbon'], format: pct(1.5) },
  { key: 'spread', label: 'Spread', min: -1.5, max: 1.5, step: 0.01, styles: ['ribbon'], format: pct(1.5) },
  { key: 'glow', label: 'Glow', min: 0, max: 1, step: 0.01, styles: ['ribbon'], format: pct(1) },
  { key: 'softness', label: 'Softness', min: 0.05, max: 1, step: 0.01, styles: ALL, format: pct(1) },
  { key: 'intensity', label: 'Intensity', min: 0, max: 1.5, step: 0.01, styles: ['mesh'], format: pct(1.5) },
  { key: 'scale', label: 'Scale', min: 0.3, max: 3, step: 0.01, styles: ['mesh', 'flow', 'voxel', 'particles'], format: (v) => v.toFixed(2) },
  { key: 'grid', label: 'Grid', min: 4, max: 20, step: 1, styles: ['voxel'], format: (v) => String(v) },
  { key: 'breakup', label: 'Break up', min: 0, max: 1, step: 0.01, styles: ['voxel'], format: pct(1) },
  { key: 'drift', label: 'Drift', min: 0, max: 1, step: 0.01, styles: ['voxel'], format: pct(1) },
  { key: 'density', label: 'Density', min: 0, max: 1, step: 0.01, styles: ['particles'], format: pct(1) },
  { key: 'bead', label: 'Bead size', min: 0, max: 1, step: 0.01, styles: ['particles'], format: pct(1) },
  { key: 'scatter', label: 'Scatter', min: 0, max: 1, step: 0.01, styles: ['particles'], format: pct(1) },
  { key: 'gap', label: 'Gap', min: 0, max: 0.4, step: 0.01, styles: ['voxel'], format: pct(1) },
  { key: 'drops', label: 'Drops', min: 1, max: 3, step: 1, styles: ['ripple'], format: (v) => String(v) },
  { key: 'rings', label: 'Rings', min: 2, max: 16, step: 0.5, styles: ['ripple'], format: (v) => String(v) },
  { key: 'relief', label: 'Relief', min: 0, max: 1.5, step: 0.01, styles: SURFACES, format: pct(1.5) },
  { key: 'detail', label: 'Detail', min: 0, max: 1, step: 0.01, styles: ['flow'], format: pct(1) },
  { key: 'tilt', label: 'Tilt', min: 0, max: 1, step: 0.01, styles: [...SURFACES, 'particles'], format: pct(1) },
  { key: 'sheen', label: 'Sheen', min: 0, max: 1, step: 0.01, styles: [...SURFACES, 'particles'], format: pct(1) },
  { key: 'angle', label: 'Direction', min: -180, max: 180, step: 1, styles: ALL, format: (v) => `${v}°` },
  { key: 'fibers', label: 'Fibers', min: 0, max: 1, step: 0.01, styles: ['ribbon'], format: pct(1) },
  { key: 'grain', label: 'Grain', min: 0, max: 0.25, step: 0.005, styles: ALL, format: pct(0.25) },
];

export const CONTROL_BY_KEY = Object.fromEntries(CONTROLS.map((c) => [c.key, c])) as Record<NumericKey, ControlDef>;

/** How the bench groups the settings into columns, per style. */
export const GROUPS: { id: string; label: string; keys: Record<GradientStyle, NumericKey[]> }[] = [
  {
    id: 'shape',
    label: 'Shape',
    keys: { ribbon: ['ribbons', 'width', 'twist', 'curve'], mesh: ['scale', 'intensity'], flow: ['scale', 'relief', 'detail', 'tilt'], ripple: ['drops', 'rings', 'relief', 'tilt'], voxel: ['grid', 'breakup', 'drift', 'scale'], particles: ['density', 'bead', 'scatter', 'tilt', 'scale'] },
  },
  {
    id: 'light',
    label: 'Light',
    keys: { ribbon: ['glow', 'softness', 'fibers', 'spread'], mesh: ['softness', 'grain'], flow: ['sheen', 'softness', 'grain'], ripple: ['sheen', 'softness', 'grain'], voxel: ['gap', 'softness', 'grain'], particles: ['sheen', 'softness', 'grain'] },
  },
  { id: 'motion', label: 'Motion', keys: { ribbon: ['speed', 'angle', 'grain'], mesh: ['speed', 'angle'], flow: ['speed', 'angle'], ripple: ['speed', 'angle'], voxel: ['speed', 'angle'], particles: ['speed', 'angle'] } },
];

export const ASPECTS = [
  { id: '16:9', w: 16, h: 9, label: 'Hero', title: 'Website hero, 16:9' },
  { id: 'og', w: 1200, h: 630, label: 'Social', title: 'Social card and link preview, 1200 × 630' },
  { id: '1:1', w: 1, h: 1, label: 'Square', title: 'Square post, 1:1' },
  { id: '9:16', w: 9, h: 16, label: 'Story', title: 'Story, 9:16' },
] as const;

export type AspectId = (typeof ASPECTS)[number]['id'];

/** Where the gradient will be used. In context shows your brand text on each one. */
export const PLACEMENTS = [
  { id: 'hero', label: 'Website hero', w: 16, h: 9 },
  { id: 'social', label: 'Social card', w: 1200, h: 630 },
  { id: 'square', label: 'Square post', w: 1, h: 1 },
  { id: 'story', label: 'Story', w: 9, h: 16 },
] as const;

export type PlacementId = (typeof PLACEMENTS)[number]['id'];

export type BrandText = {
  brand: string;
  headline: string;
  subhead: string;
  cta: string;
  ink: 'dark' | 'light';
  type: 'serif' | 'sans';
  scrim: boolean;
  /** Keep text readable automatically: switch dark/light text, then add a soft backing where needed. */
  auto: boolean;
};

export const DEFAULT_TEXT: BrandText = {
  brand: 'Northwind',
  headline: 'Weather data your whole fleet can trust',
  subhead: 'Live conditions for every route, refreshed every minute.',
  cta: 'Start a free trial',
  ink: 'dark',
  type: 'serif',
  scrim: false,
  auto: true,
};

export function sanitizeText(input: unknown): BrandText {
  const o = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const str = (k: keyof BrandText, max: number) => (typeof o[k] === 'string' ? (o[k] as string).slice(0, max) : (DEFAULT_TEXT[k] as string));
  return {
    brand: str('brand', 40),
    headline: str('headline', 120),
    subhead: str('subhead', 200),
    cta: str('cta', 40),
    ink: o.ink === 'light' ? 'light' : 'dark',
    type: o.type === 'sans' ? 'sans' : 'serif',
    scrim: o.scrim === true,
    auto: o.auto !== false,
  };
}

export const EXPORT_SIZES = [
  { w: 1920, h: 1080, label: 'HD' },
  { w: 3840, h: 2160, label: '4K' },
  { w: 1200, h: 630, label: 'Open Graph' },
  { w: 1080, h: 1080, label: 'Square' },
  { w: 1080, h: 1920, label: 'Story' },
] as const;

export type ExportSize = (typeof EXPORT_SIZES)[number];

const HEX = /^#[0-9a-f]{6}$/i;
export const isHex = (s: unknown): s is string => typeof s === 'string' && HEX.test(s);

/** Coerce untrusted input (localStorage, share links, older saves) into valid params. */
export function sanitizeParams(input: unknown): GradientParams {
  const o = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const colors = Array.isArray(o.colors) ? o.colors.filter(isHex).slice(0, MAX_COLORS) : [];
  const out: GradientParams = {
    ...DEFAULT_PARAMS,
    style: STYLES.some((s) => s.id === o.style) ? (o.style as GradientStyle) : DEFAULT_PARAMS.style,
    background: isHex(o.background) ? o.background.toLowerCase() : DEFAULT_PARAMS.background,
    colors: colors.length >= MIN_COLORS ? colors.map((c) => c.toLowerCase()) : [...DEFAULT_PARAMS.colors],
  };
  for (const c of CONTROLS) {
    const v = o[c.key];
    if (typeof v === 'number' && Number.isFinite(v)) out[c.key] = Math.min(c.max, Math.max(c.min, v));
  }
  out.ribbons = Math.round(out.ribbons);
  out.drops = Math.round(out.drops);
  out.grid = Math.round(out.grid);
  out.textSafe = o.textSafe !== false;
  if (typeof o.seed === 'number' && Number.isFinite(o.seed)) out.seed = Math.round(Math.abs(o.seed)) % 10000;
  return out;
}
