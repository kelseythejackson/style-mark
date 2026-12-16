import { sanitizeParams, type GradientParams } from '../../engine/types';

// Params are only hex colors and numbers, so plain btoa is safe (ASCII only).
const encode = (p: GradientParams) => btoa(JSON.stringify(p)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export const shareUrl = (p: GradientParams) => `${location.origin}${location.pathname}#p=${encode(p)}`;

/** Params from a `#p=…` share link, validated, or null. */
export function readHashParams(): GradientParams | null {
  const m = location.hash.match(/^#p=([\w-]+)$/);
  if (!m) return null;
  try {
    return sanitizeParams(JSON.parse(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))));
  } catch {
    return null;
  }
}
