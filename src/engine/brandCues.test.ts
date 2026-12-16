import { describe, expect, it } from 'vitest';
import { buildPalette, darkTextContrast, dominantColors, hexToHsl, LIME, makeOptions, MOODS } from './brandCues';
import { sanitizeParams } from './types';

const cues = { colors: ['#1b1035', '#7b61ff'], mood: null };

describe('buildPalette', () => {
  it('keeps the brand colors first and fills to five', () => {
    const p = buildPalette(cues);
    expect(p.slice(0, 2)).toEqual(['#1b1035', '#7b61ff']);
    expect(p).toHaveLength(5);
    for (const c of p) expect(c).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('works from a single near-black color', () => {
    expect(buildPalette({ colors: ['#000000'], mood: 'Bold' })).toHaveLength(5);
  });

  it('is stable for the same cues and round, and changes with the round', () => {
    expect(buildPalette(cues, 1)).toEqual(buildPalette(cues, 1));
    expect(buildPalette(cues, 1)).not.toEqual(buildPalette(cues, 0));
  });

  it('never adds yellow-green colors for the Bold mood', () => {
    for (const brand of ['#7b61ff', '#1b1035', '#ff8a1f', '#2ec4b6', '#e11d48', '#ffd400', '#16a34a'])
      for (let round = 0; round < 6; round++)
        for (const c of buildPalette({ colors: [brand], mood: 'Bold' }, round).slice(1)) {
          const [h, sat] = hexToHsl(c);
          if (sat > 0.2) expect(h < LIME[0] || h > LIME[1], `${brand} round ${round}: ${c} (${Math.round(h)}°)`).toBe(true);
        }
  });

  it('returns nothing without colors', () => {
    expect(buildPalette({ colors: [], mood: 'Calm' })).toEqual([]);
  });
});

describe('makeOptions', () => {
  it('gives four different styles, starting one further along each round', () => {
    expect(makeOptions(cues, 0).map((o) => o.style)).toEqual(['ribbon', 'mesh', 'flow', 'ripple']);
    expect(makeOptions(cues, 1).map((o) => o.style)).toEqual(['mesh', 'flow', 'ripple', 'particles']);
  });

  it('makes valid params that pass AA for dark text, for every mood', () => {
    for (const mood of [null, ...MOODS]) {
      for (const o of makeOptions({ colors: ['#ff0000', '#0a0a0a'], mood }, 2)) {
        expect(sanitizeParams(o.params)).toEqual(o.params);
        expect(o.params.textSafe).toBe(true);
        expect(o.darkText).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

describe('darkTextContrast', () => {
  it('reports the raw palette when Black text safe is off', () => {
    const [o] = makeOptions(cues);
    expect(darkTextContrast({ ...o.params, textSafe: false })).toBeLessThan(2);
  });
});

describe('hexToHsl', () => {
  it('reads pure colors', () => {
    expect(hexToHsl('#ff0000')).toEqual([0, 1, 0.5]);
    expect(hexToHsl('#808080')[1]).toBe(0);
  });
});

describe('dominantColors', () => {
  const px = (list: [number, number, number, number, number][]) =>
    new Uint8ClampedArray(list.flatMap(([r, g, b, a, n]) => Array.from({ length: n }, () => [r, g, b, a]).flat()));

  it('picks the most common colors, skipping white and transparent pixels', () => {
    const out = dominantColors(px([[255, 255, 255, 255, 50], [0, 0, 0, 0, 40], [123, 97, 255, 255, 20], [27, 16, 53, 255, 10]]));
    expect(out).toEqual(['#7b61ff', '#1b1035']);
  });

  it('drops colors too close to one already picked', () => {
    expect(dominantColors(px([[200, 0, 0, 255, 10], [205, 5, 0, 255, 8]]))).toHaveLength(1);
  });
});
