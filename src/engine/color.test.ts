import { describe, expect, it } from 'vitest';
import { liftForText, parseColor, TEXT_SAFE_FLOOR } from './color';

/** Luminance with the shader's 2.2 gamma, which is what the text-safe floor is defined in. */
const gammaLum = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => (c / 255) ** 2.2);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

describe('parseColor', () => {
  it('reads six- and three-digit hex, with or without #, in any case', () => {
    expect(parseColor('#7B61FF')).toBe('#7b61ff');
    expect(parseColor('7b61ff')).toBe('#7b61ff');
    expect(parseColor('#7BF')).toBe('#77bbff');
    expect(parseColor('0f0')).toBe('#00ff00');
    expect(parseColor('  #AbCdEf  ')).toBe('#abcdef');
  });

  it('rejects text that is not a color', () => {
    for (const bad of ['', '   ', '#12', '#1234', '#12345', '#1234567', 'ggg', '#ggg', 'brand']) expect(parseColor(bad)).toBeNull();
  });

  // rgb(), hsl() and CSS names go through the browser's CSS parser, so they are checked in the browser, not here.
});

describe('liftForText', () => {
  it('leaves colors that are already light enough alone', () => {
    for (const hex of ['#ffffff', '#ffc93c', '#a5c8ff', '#e2e4e8']) expect(liftForText(hex)).toBe(hex);
  });

  it('matches what the shader draws (values read back from WebGL)', () => {
    expect(liftForText('#1b1035')).toBe('#9672ff');
    expect(liftForText('#003366')).toBe('#3c88ff');
    expect(liftForText('#222222')).toBe('#8a8a8a');
    expect(liftForText('#7b61ff')).toBe('#8a76ff');
  });

  it('lifts dark colors to the floor, not past it', () => {
    for (const hex of ['#000000', '#1b1035', '#003366', '#5a0000', '#7b61ff']) {
      const L = gammaLum(liftForText(hex));
      expect(L).toBeGreaterThanOrEqual(TEXT_SAFE_FLOOR - 0.005);
      expect(L).toBeLessThan(TEXT_SAFE_FLOOR + 0.01);
    }
  });

  it('keeps the hue: navy becomes blue, not gray', () => {
    const lifted = liftForText('#000080');
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(lifted.slice(i, i + 2), 16));
    expect(b).toBeGreaterThan(r);
    expect(b).toBeGreaterThan(g);
  });
});
