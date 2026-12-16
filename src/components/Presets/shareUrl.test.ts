import { describe, expect, it } from 'vitest';
import { DEFAULT_PARAMS, STARTERS } from '../../engine/types';
import { decodeHash, encodeParams } from './shareUrl';

const b64url = (s: string) => btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

describe('share links', () => {
  it('round-trips every starter look', () => {
    for (const s of STARTERS) expect(decodeHash(`#p=${encodeParams(s.params)}`)).toEqual(s.params);
  });

  it('only uses URL-safe characters', () => {
    expect(encodeParams(DEFAULT_PARAMS)).toMatch(/^[\w-]+$/);
  });

  it('ignores hashes that are not share links', () => {
    expect(decodeHash('')).toBeNull();
    expect(decodeHash('#section')).toBeNull();
    expect(decodeHash('#p=')).toBeNull();
    expect(decodeHash('#p=abc def')).toBeNull();
  });

  it('returns null for data that is not base64 JSON', () => {
    expect(decodeHash('#p=not-json-at-all')).toBeNull();
    expect(decodeHash(`#p=${b64url('{"colors":')}`)).toBeNull();
  });

  it('sanitizes tampered values instead of trusting them', () => {
    const evil = { colors: ['javascript:alert(1)', '#fff', 'red'], background: '</style><script>', speed: 1e9, seed: -12345.6, style: 'nope' };
    const p = decodeHash(`#p=${b64url(JSON.stringify(evil))}`)!;
    expect(p.colors).toEqual(DEFAULT_PARAMS.colors);
    expect(p.background).toBe(DEFAULT_PARAMS.background);
    expect(p.style).toBe(DEFAULT_PARAMS.style);
    expect(Number.isFinite(p.speed) && p.speed < 1e9).toBe(true);
    expect(p.seed).toBe(2346);
  });
});
