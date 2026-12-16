import { luminance, type Sample } from '../../engine/contrast';

/** How much the cell grid is enlarged before the color boundaries are sharpened. */
const UP = 8;
let small: HTMLCanvasElement | null = null;
let big: HTMLCanvasElement | null = null;

/**
 * When no single text color can pass over busy art, color each part of the text black or white
 * depending on the art right behind it. Any background brightness passes AA with one of the two,
 * so each part of every letter can pass on its own.
 *
 * `frames` are recent samples behind the text (worst case per cell is used, since the art moves).
 * Your preferred color is kept wherever it already passes. Returns a fill image for the text box
 * (used with background-clip: text) and the contrast it achieves (5th percentile across cells).
 */
export function adaptiveFill(frames: Sample[], prefer: 'dark' | 'light', need: number): { url: string; ratio: number } | null {
  const last = frames[frames.length - 1];
  if (!last) return null;
  const { w, h } = last;
  const same = frames.filter((f) => f.w === w && f.h === h);
  const n = w * h;
  const lo = new Float32Array(n).fill(1);
  const hi = new Float32Array(n);
  for (const f of same)
    for (let i = 0; i < n; i++) {
      const L = luminance(f.px[i]);
      if (L < lo[i]) lo[i] = L;
      if (L > hi[i]) hi[i] = L;
    }

  const cells = new ImageData(w, h);
  const got: number[] = [];
  for (let i = 0; i < n; i++) {
    const black = (lo[i] + 0.05) / 0.05;
    const white = 1.05 / (hi[i] + 0.05);
    const preferred = prefer === 'light' ? white : black;
    const useWhite = preferred >= need * 1.1 ? prefer === 'light' : white > black;
    got.push(useWhite ? white : black);
    const v = useWhite ? 255 : 0;
    cells.data.set([v, v, v, 255], i * 4);
  }

  small ??= document.createElement('canvas');
  big ??= document.createElement('canvas');
  small.width = w;
  small.height = h;
  big.width = w * UP;
  big.height = h * UP;
  const sc = small.getContext('2d');
  const bc = big.getContext('2d', { willReadFrequently: true });
  if (!sc || !bc) return null;
  sc.putImageData(cells, 0, 0);
  // Enlarge smoothly, then sharpen: boundaries follow the art's shapes instead of a blocky grid,
  // with only a short gray ramp where black meets white.
  bc.imageSmoothingEnabled = true;
  bc.imageSmoothingQuality = 'high';
  bc.drawImage(small, 0, 0, big.width, big.height);
  const img = bc.getImageData(0, 0, big.width, big.height);
  const d = img.data;
  for (let j = 0; j < d.length; j += 4) {
    const t = Math.min(1, Math.max(0, (d[j] - 96) / 64));
    const v = Math.round(255 * t * t * (3 - 2 * t));
    d[j] = d[j + 1] = d[j + 2] = v;
    d[j + 3] = 255;
  }
  bc.putImageData(img, 0, 0);

  got.sort((a, b) => a - b);
  return { url: big.toDataURL('image/png'), ratio: got[Math.floor(got.length * 0.05)] };
}
