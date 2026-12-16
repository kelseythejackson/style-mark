import { useEffect, useMemo, useRef, useState } from 'react';
import { rendererHandle } from '../../engine/rendererHandle';
import { EXPORT_SIZES, type ExportSize } from '../../engine/types';
import { useGradientStore } from '../../store/useGradientStore';
import { shareUrl } from '../Presets/shareUrl';
import { Button } from '../ui';
import { TARGETS, type CodeTarget } from './codegen';
import { downloadBlob, exportPng, exportZip } from './imageExport';

const pick = (w: number, h: number) => EXPORT_SIZES.find((s) => s.w === w && s.h === h)!;
const CROPS: { key: string; label: string; size: ExportSize }[] = [
  { key: 'hero', label: 'Website hero', size: pick(1920, 1080) },
  { key: 'story', label: 'Story', size: pick(1080, 1920) },
  { key: 'square', label: 'Square post', size: pick(1080, 1080) },
  { key: 'og', label: 'Link preview', size: pick(1200, 630) },
];

/** Outputs: every export crop on one glass sheet, previewed live, plus embed code and the share link. */
export function OutputsSheet({ top }: { top: number }) {
  const params = useGradientStore((s) => s.params);
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const live = useRef<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [target, setTarget] = useState<CodeTarget>('react');
  const code = useMemo(() => TARGETS[target].build(params), [target, params]);

  // Re-render small previews of each crop shortly after the look changes.
  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(async () => {
      const r = rendererHandle.current;
      if (!r) return;
      const next: Record<string, string> = {};
      for (const c of CROPS) {
        const s = 520 / Math.max(c.size.w, c.size.h);
        next[c.key] = URL.createObjectURL(await r.exportPNG(Math.round(c.size.w * s), Math.round(c.size.h * s)));
      }
      if (cancelled) return Object.values(next).forEach(URL.revokeObjectURL);
      live.current.forEach(URL.revokeObjectURL);
      live.current = Object.values(next);
      setPreviews(next);
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [params]);
  useEffect(() => () => live.current.forEach(URL.revokeObjectURL), []);

  const run = async (label: string, fn: () => Promise<void>) => {
    if (!rendererHandle.current) return setStatus('Image export needs WebGL2, which this browser does not have.');
    setBusy(true);
    setStatus(`Rendering ${label}…`);
    try {
      await fn();
      setStatus(`Downloaded ${label}.`);
    } catch (err) {
      setStatus(`Export failed: ${(err as Error).message}. Try a smaller size.`);
    } finally {
      setBusy(false);
    }
  };
  const copy = async (text: string, done: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setStatus(done);
    } catch {
      setStatus('Copying was blocked by the browser. Select the text and copy it instead.');
    }
  };

  return (
    <section
      aria-labelledby="outputs-h"
      className="glass glass-strong absolute inset-x-3 bottom-3 z-20 overflow-y-auto rounded-2xl px-5 py-5 sm:inset-x-4 sm:bottom-4 sm:px-8 sm:py-6"
      style={{ top }}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="outputs-h" className="text-[22px] font-semibold tracking-tight">
            Outputs
          </h2>
          <p className="text-[14px] text-mid">Previews show the frame on screen now. Downloads render at full size.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => copy(shareUrl(params), 'Share link copied.')}>Copy share link</Button>
          <Button variant="primary" disabled={busy} onClick={() => run('all sizes', () => exportZip(rendererHandle.current!, EXPORT_SIZES))}>
            Download all as .zip
          </Button>
        </div>
      </div>

      <ul className="mt-6 flex flex-wrap items-end gap-x-8 gap-y-6">
        {CROPS.map((c) => (
          <li key={c.key} className="flex flex-col gap-2.5">
            <div
              className="max-w-full self-start rounded-md bg-white bg-cover bg-center ring-1 ring-black/10"
              style={{
                aspectRatio: `${c.size.w} / ${c.size.h}`,
                // sized so all four crops share one row on a desktop screen (their widths add up to ~5.3 × height)
                height: 'max(120px, min(32vh, calc((100vw - 220px) / 5.3)))',
                backgroundImage: previews[c.key] ? `url(${previews[c.key]})` : undefined }}
            />
            <div className="flex flex-col gap-0.5 text-[13px]">
              <span>
                <span className="font-medium">{c.label}</span>{' '}
                <span className="whitespace-nowrap text-mid">
                  {c.size.w} × {c.size.h}
                </span>
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={() => run(`${c.label} PNG`, () => exportPng(rendererHandle.current!, c.size))}
                className="self-start font-medium text-signal hover:underline disabled:opacity-40"
              >
                Download
              </button>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[13px] text-mid">The .zip also includes a 4K version (3840 × 2160).</p>

      <section aria-labelledby="code-h" className="mt-7 rounded-xl bg-white/85 p-4 ring-1 ring-graphite/10 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 id="code-h" className="text-[15px] font-semibold">
            Embed code
          </h3>
          <div role="tablist" aria-label="Code format" className="flex rounded-lg bg-graphite/[0.07] p-[3px]">
            {(Object.keys(TARGETS) as CodeTarget[]).map((t) => (
              <button
                key={t}
                role="tab"
                type="button"
                aria-selected={target === t}
                aria-controls="code-panel"
                onClick={() => setTarget(t)}
                className={`rounded-md px-3 py-1 text-[13px] ${target === t ? 'bg-white font-medium' : 'text-mid hover:text-graphite'}`}
              >
                {TARGETS[t].label}
              </button>
            ))}
          </div>
        </div>
        <pre id="code-panel" role="tabpanel" tabIndex={0} className="mt-3 max-h-56 overflow-auto rounded-lg bg-plate p-3 font-mono text-[11px] leading-relaxed text-mid">
          {code}
        </pre>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button onClick={() => copy(code, `${TARGETS[target].label} code copied.`)}>Copy code</Button>
          <Button onClick={() => downloadBlob(new Blob([code], { type: TARGETS[target].mime }), TARGETS[target].file)}>Download {TARGETS[target].file}</Button>
        </div>
      </section>

      <p role="status" aria-live="polite" className="mt-3 min-h-5 text-[13px] text-mid">
        {status}
      </p>
    </section>
  );
}
