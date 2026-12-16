import { describe, expect, it } from 'vitest';
import { hexRgb, lowContrast, luminance, ratio, type RGB } from './contrast';

const contrast = (a: string, b: string) => ratio(luminance(hexRgb(a)), luminance(hexRgb(b)));

describe('WCAG contrast', () => {
  it('gives the extremes', () => {
    expect(luminance([255, 255, 255])).toBeCloseTo(1, 5);
    expect(luminance([0, 0, 0])).toBe(0);
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrast('#777777', '#777777')).toBe(1);
  });

  it('is the same in either order', () => {
    expect(contrast('#1b1e2b', '#a5c8ff')).toBeCloseTo(contrast('#a5c8ff', '#1b1e2b'), 10);
  });

  it('matches published reference values', () => {
    // WebAIM contrast checker: #767676 on white is the classic 4.54:1 gray
    expect(contrast('#767676', '#ffffff')).toBeCloseTo(4.54, 2);
    // #0000ff on white is 8.59:1
    expect(contrast('#0000ff', '#ffffff')).toBeCloseTo(8.59, 2);
  });

  it('keeps the app text tokens at AA on the bench grey', () => {
    for (const token of ['#24262c', '#52555e', '#4733e0', '#a1221a', '#11663d', '#7a4200']) expect(contrast(token, '#e4e5e8')).toBeGreaterThanOrEqual(4.5);
  });
});

describe('lowContrast', () => {
  const white: RGB = [255, 255, 255];
  const black: RGB = [0, 0, 0];

  it('is judged at the 5th percentile, so a few stray pixels do not decide it', () => {
    const px = [...Array(99).fill(white), black];
    expect(lowContrast(px, '#000000')).toBeCloseTo(21, 5);
  });

  it('fails when a real share of the art is too close to the text', () => {
    const px = [...Array(90).fill(white), ...Array(10).fill(black)];
    expect(lowContrast(px, '#000000')).toBe(1);
  });

  it('blends a translucent backing over the art first', () => {
    // black art under a 50% white scrim reads as mid gray
    const scrimmed = lowContrast([black], '#000000', { hex: '#ffffff', alpha: 0.5 });
    expect(scrimmed).toBeCloseTo(contrast('#000000', '#808080'), 1);
    expect(scrimmed).toBeGreaterThan(lowContrast([black], '#000000'));
  });
});
