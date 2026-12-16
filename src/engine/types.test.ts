import { describe, expect, it } from 'vitest';
import { CONTROLS, DEFAULT_PARAMS, DEFAULT_TEXT, MAX_COLORS, sanitizeParams, sanitizeText, STARTERS } from './types';

describe('sanitizeParams', () => {
  it('falls back to the defaults for anything that is not an object', () => {
    for (const bad of [null, undefined, 42, 'colors', [], true]) expect(sanitizeParams(bad)).toEqual(DEFAULT_PARAMS);
  });

  it('keeps every starter look unchanged', () => {
    for (const s of STARTERS) expect(sanitizeParams(s.params)).toEqual(s.params);
  });

  it('drops invalid colors, lowercases the rest and caps the count', () => {
    const p = sanitizeParams({ colors: ['#AABBCC', 'red', '#123', '#112233', '#445566', '#778899', '#000000', '#ffffff'] });
    expect(p.colors).toEqual(['#aabbcc', '#112233', '#445566', '#778899', '#000000']);
    expect(p.colors).toHaveLength(MAX_COLORS);
  });

  it('uses the default palette when fewer than three colors survive', () => {
    expect(sanitizeParams({ colors: ['#111111', 'nope', '#222222'] }).colors).toEqual(DEFAULT_PARAMS.colors);
  });

  it('clamps every number into its slider range and ignores non-numbers', () => {
    const huge = Object.fromEntries(CONTROLS.map((c) => [c.key, 1e9]));
    const tiny = Object.fromEntries(CONTROLS.map((c) => [c.key, -1e9]));
    const junk = Object.fromEntries(CONTROLS.map((c) => [c.key, 'NaN']));
    for (const c of CONTROLS) {
      expect(sanitizeParams(huge)[c.key]).toBe(c.max);
      expect(sanitizeParams(tiny)[c.key]).toBe(c.min);
      expect(sanitizeParams(junk)[c.key]).toBe(DEFAULT_PARAMS[c.key]);
    }
    expect(sanitizeParams({ speed: Infinity }).speed).toBe(DEFAULT_PARAMS.speed);
  });

  it('rounds counts to whole numbers', () => {
    const p = sanitizeParams({ ribbons: 2.4, drops: 2.6 });
    expect(p.ribbons).toBe(2);
    expect(p.drops).toBe(3);
  });

  it('keeps the seed a whole number from 0 to 9999', () => {
    expect(sanitizeParams({ seed: 123456.7 }).seed).toBe(3457);
    expect(sanitizeParams({ seed: -42 }).seed).toBe(42);
  });

  it('turns Black text safe off only when explicitly false', () => {
    expect(sanitizeParams({ textSafe: false }).textSafe).toBe(false);
    expect(sanitizeParams({ textSafe: 0 }).textSafe).toBe(true);
    expect(sanitizeParams({}).textSafe).toBe(true);
  });

  it('only accepts known styles', () => {
    expect(sanitizeParams({ style: 'mesh' }).style).toBe('mesh');
    expect(sanitizeParams({ style: '__proto__' }).style).toBe(DEFAULT_PARAMS.style);
  });
});

describe('sanitizeText', () => {
  it('falls back to the defaults for missing or wrong-typed fields', () => {
    expect(sanitizeText(null)).toEqual(DEFAULT_TEXT);
    expect(sanitizeText({ brand: 5, headline: null })).toEqual(DEFAULT_TEXT);
  });

  it('caps the length of each field', () => {
    const t = sanitizeText({ brand: 'b'.repeat(500), headline: 'h'.repeat(500), subhead: 's'.repeat(500), cta: 'c'.repeat(500) });
    expect([t.brand.length, t.headline.length, t.subhead.length, t.cta.length]).toEqual([40, 120, 200, 40]);
  });

  it('only accepts known choices', () => {
    expect(sanitizeText({ ink: 'light', type: 'sans' })).toMatchObject({ ink: 'light', type: 'sans' });
    expect(sanitizeText({ ink: 'neon', type: 'comic' })).toMatchObject({ ink: 'dark', type: 'serif' });
    expect(sanitizeText({ scrim: 'yes', auto: 0 })).toMatchObject({ scrim: false, auto: true });
  });
});
