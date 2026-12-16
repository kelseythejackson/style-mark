import { describe, expect, it } from 'vitest';
import { encodeParams } from '../components/Presets/shareUrl';
import { DEFAULT_PARAMS } from '../engine/types';
import { safeProps, scrubText, stripUrl } from './privacy';

describe('stripUrl', () => {
  it('drops the hash, where share links keep the look', () => {
    expect(stripUrl('https://app.test/#p=abc123')).toBe('https://app.test/');
  });
  it('drops the query', () => {
    expect(stripUrl('https://app.test/path?utm=x#y')).toBe('https://app.test/path');
  });
  it('leaves a plain URL alone', () => {
    expect(stripUrl('https://app.test/path')).toBe('https://app.test/path');
  });
  it('removes a real share link payload', () => {
    const url = `https://app.test/#p=${encodeParams(DEFAULT_PARAMS)}`;
    expect(stripUrl(url)).not.toContain('#');
  });
});

describe('safeProps', () => {
  it('keeps labels and numbers', () => {
    expect(safeProps({ style: 'ribbon', count: 2, ok: true })).toEqual({ style: 'ribbon', count: 2, ok: true });
  });
  it('drops colors in any form', () => {
    expect(safeProps({ a: '#1b1035', b: '#fff', c: 'rgb(1,2,3)', d: 'hsl(0 0% 0%)', keep: 'mesh' })).toEqual({ keep: 'mesh' });
  });
  it('drops free text and encoded looks', () => {
    expect(safeProps({ text: 'Our spring launch headline goes right here, quite long', blob: 'x'.repeat(48) })).toBeUndefined();
  });
  it('allows size labels that only look numeric', () => {
    expect(safeProps({ size: '3840x2160' })).toEqual({ size: '3840x2160' });
  });
});

describe('scrubText', () => {
  it('masks colors and share payloads in error messages', () => {
    expect(scrubText('Bad color #1B1035 at #p=eyJjb2xvcnMi')).toBe('Bad color #[color] at #p=[look]');
  });
});
