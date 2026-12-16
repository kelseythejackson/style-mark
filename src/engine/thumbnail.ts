import { cssBackground } from './color';
import { GradientRenderer } from './runtime.js';
import type { GradientParams } from './types';

const cache = new Map<string, string>();

/**
 * A CSS background for a small preview of these params: a real render when WebGL2 works,
 * the CSS fallback when it does not. Cached per params, so each look renders once.
 */
export function thumbnailFor(p: GradientParams, w = 96, h = 60): string {
  const key = `${w}x${h}:${JSON.stringify(p)}`;
  const hit = cache.get(key);
  if (hit) return hit;
  let bg: string;
  try {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const r = new GradientRenderer(c, { ...p, grain: 0 });
    r.time = 2.5;
    r.draw();
    bg = `url(${c.toDataURL('image/png')}) center / cover`;
    r.destroy();
  } catch {
    bg = cssBackground(p);
  }
  cache.set(key, bg);
  return bg;
}
