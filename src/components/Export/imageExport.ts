import type { ExportSize } from '../../engine/types';
import type { GradientRenderer } from '../../engine/runtime.js';

export function downloadBlob(blob: Blob, filename: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

const pngName = (s: { w: number; h: number }) => `brand-gradient-${s.w}x${s.h}.png`;

/** Why an export failed, in terms of what the person can do about it. */
export type ExportFailure =
  /** The browser wouldn't make another graphics context (too many open, or the GPU is busy). */
  | { kind: 'context'; size: ExportSize }
  /** Rendering or encoding the image failed, usually from memory at large sizes. */
  | { kind: 'memory'; size: ExportSize }
  /** The zip code couldn't be downloaded: offline, or the app was updated since the page loaded. */
  | { kind: 'zip-load' }
  | { kind: 'unknown'; message: string };

export class ExportError extends Error {
  failure: ExportFailure;
  constructor(failure: ExportFailure) {
    super(failure.kind);
    this.failure = failure;
  }
}

async function render(r: GradientRenderer, size: ExportSize): Promise<Blob> {
  try {
    return await r.exportPNG(size.w, size.h);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new ExportError(/WebGL2 unavailable|context/i.test(msg) ? { kind: 'context', size } : { kind: 'memory', size });
  }
}

export async function exportPng(r: GradientRenderer, size: ExportSize) {
  downloadBlob(await render(r, size), pngName(size));
}

export type ZipProgress = { done: number; total: number; size?: ExportSize; packing?: boolean };

export async function exportZip(r: GradientRenderer, sizes: readonly ExportSize[], onProgress?: (p: ZipProgress) => void) {
  let JSZip: typeof import('jszip');
  try {
    JSZip = (await import('jszip')).default; // loaded only when needed
  } catch {
    throw new ExportError({ kind: 'zip-load' });
  }
  const zip = new JSZip();
  // Sequential on purpose: each export creates (and frees) its own WebGL context.
  for (const [i, s] of sizes.entries()) {
    onProgress?.({ done: i, total: sizes.length, size: s });
    zip.file(pngName(s), await render(r, s));
  }
  onProgress?.({ done: sizes.length, total: sizes.length, packing: true });
  downloadBlob(await zip.generateAsync({ type: 'blob' }), 'brand-gradient.zip');
}

/** A plain-language message for a failed export. */
export function describeFailure(err: unknown): string {
  const f: ExportFailure = err instanceof ExportError ? err.failure : { kind: 'unknown', message: err instanceof Error ? err.message : String(err) };
  switch (f.kind) {
    case 'context':
      return `The browser wouldn't start the renderer for ${f.size.w} × ${f.size.h}. Close other tabs that use 3D graphics, then try again.`;
    case 'memory':
      return `Rendering ${f.size.w} × ${f.size.h} ran out of memory. Close other tabs and try again, or download the smaller sizes one at a time.`;
    case 'zip-load':
      return "Couldn't load the part that makes the .zip. Check your connection and try again. If that fails, reload the page: the app may have been updated.";
    default:
      return `Export failed (${f.message}). Try again, or download the sizes one at a time.`;
  }
}
