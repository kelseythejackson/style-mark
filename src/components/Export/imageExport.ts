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

export async function exportPng(r: GradientRenderer, size: ExportSize) {
  downloadBlob(await r.exportPNG(size.w, size.h), pngName(size));
}

export async function exportZip(r: GradientRenderer, sizes: readonly ExportSize[]) {
  const { default: JSZip } = await import('jszip'); // loaded only when needed
  const zip = new JSZip();
  // Sequential on purpose: each export creates (and frees) its own WebGL context.
  for (const s of sizes) zip.file(pngName(s), await r.exportPNG(s.w, s.h));
  downloadBlob(await zip.generateAsync({ type: 'blob' }), 'brand-gradient.zip');
}
