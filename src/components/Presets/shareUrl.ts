import { sanitizeParams, type GradientParams } from '../../engine/types';

// Params are only hex colors and numbers, so plain btoa is safe (ASCII only).
export const encodeParams = (p: GradientParams) => btoa(JSON.stringify(p)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/** Params from a `#p=…` hash, validated, or null when it isn't a share link or can't be read. */
export function decodeHash(hash: string): GradientParams | null {
  const m = hash.match(/^#p=([\w-]+)$/);
  if (!m) return null;
  try {
    return sanitizeParams(JSON.parse(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))));
  } catch {
    return null;
  }
}

export const shareUrl = (p: GradientParams) => `${location.origin}${location.pathname}#p=${encodeParams(p)}`;

/** Params from the page's `#p=…` share link, validated, or null. */
export const readHashParams = () => decodeHash(location.hash);
