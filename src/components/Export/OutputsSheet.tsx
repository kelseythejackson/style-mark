import { useEffect, useMemo, useRef, useState } from 'react';
import { cssBackground } from '../../engine/color';
import { rendererHandle } from '../../engine/rendererHandle';
import { EXPORT_SIZES, type ExportSize } from '../../engine/types';
import { useGradientStore } from '../../store/useGradientStore';
import { shareUrl } from '../Presets/shareUrl';
import { Button } from '../ui';
import { TARGETS, type CodeTarget } from './codegen';
import { describeFailure, downloadBlob, ExportError, exportPng, exportZip, type ZipProgress } from './imageExport';
import { track } from '../../telemetry/analytics';
import { report } from '../../telemetry/monitoring';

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
  // The params the previews show; while they differ from the current ones, new previews are rendering
  const [previewed, setPreviewed] = useState<typeof params | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);
  const live = useRef<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [progress, setProgress] = useState<ZipProgress | null>(null);
  /** The last failed export: what went wrong and how to recover. */
  const [failure, setFailure] = useState<{ message: string; retry: () => void; without4k?: () => void } | null>(null);
  const placeholder = useMemo(() => cssBackground(params), [params]);
  const [target, setTarget] = useState<CodeTarget>('react');
  const code = useMemo(() => TARGETS[target].build(params), [target, params]);

  // Re-render small previews of each crop shortly after the look changes.
  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(async () => {
      const r = rendererHandle.current;
      if (!r) return setPreviewFailed(true);
      const next: Record<string, string> = {};
      try {
        for (const c of CROPS) {
          const s = 520 / Math.max(c.size.w, c.size.h);
          next[c.key] = URL.createObjectURL(await r.exportPNG(Math.round(c.size.w * s), Math.round(c.size.h * s)));
        }
      } catch {
        Object.values(next).forEach(URL.revokeObjectURL);
        // The CSS version stays in place; downloads report their own errors
        if (!cancelled) setPreviewFailed(true);
        return;
      }
      if (cancelled) return Object.values(next).forEach(URL.revokeObjectURL);
      live.current.forEach(URL.revokeObjectURL);
      live.current = Object.values(next);
      setPreviews(next);
      setPreviewed(params);
      setPreviewFailed(false);
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [params]);
  useEffect(() => () => live.current.forEach(URL.revokeObjectURL), []);

  const rendering = !previewFailed && previewed !== params;

  const run = async (label: string, fn: () => Promise<void>, without4k?: () => void) => {
    if (!rendererHandle.current) return setStatus('Image export needs WebGL2, which this browser does not have.');
    setBusy(true);
    setFailure(null);
    setStatus(`Rendering ${label}…`);
    try {
      await fn();
      setStatus(`Downloaded ${label}.`);
    } catch (err) {
      setStatus('');
      const big = err instanceof ExportError && err.failure.kind === 'memory' && err.failure.size.w >= 3840;
      const reason = err instanceof ExportError ? err.failure.kind : 'unknown';
      track('Export failed', { reason });
      report(err, { area: 'export', reason });
      setFailure({ message: describeFailure(err), retry: () => run(label, fn, without4k), without4k: big ? without4k : undefined });
    } finally {
      setBusy(false);
      setProgress(null);
    }
  };
  const zipLabel = (p: ZipProgress) => (p.packing ? 'Packing the .zip…' : `Rendering ${p.size!.w} × ${p.size!.h} (${p.done + 1} of ${p.total})…`);
  const downloadZip = (sizes: readonly (typeof EXPORT_SIZES)[number][]): void =>
    void run(
      sizes.length === EXPORT_SIZES.length ? 'all sizes' : 'all sizes except 4K',
      () =>
        exportZip(rendererHandle.current!, sizes, (p) => {
          setProgress(p);
          setStatus(zipLabel(p));
        }).then(() => track('Exported', { format: 'zip', size: sizes.length === EXPORT_SIZES.length ? 'all' : 'all-but-4k' })),
      () => downloadZip(sizes.filter((s) => s.w < 3840)),
    );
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
          <Button
            onClick={() => {
              copy(shareUrl(params), 'Share link copied.');
              track('Share link copied');
            }}
          >
            Copy share link
          </Button>
          <Button variant="primary" disabled={busy} onClick={() => downloadZip(EXPORT_SIZES)} className="relative overflow-hidden">
            {progress ? (progress.packing ? 'Packing…' : `Rendering ${progress.done + 1} of ${progress.total}…`) : 'Download all as .zip'}
            {progress && (
              <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[3px] bg-white/25">
                <span className="block h-full bg-white transition-[width]" style={{ width: `${((progress.done + (progress.packing ? 0 : 0.5)) / progress.total) * 100}%` }} />
              </span>
            )}
          </Button>
        </div>
      </div>

      <ul className="mt-6 flex flex-wrap items-end gap-x-8 gap-y-6">
        {CROPS.map((c) => (
          <li key={c.key} className="flex flex-col gap-2.5">
            <div
              className="relative max-w-full self-start overflow-hidden rounded-md bg-cover bg-center ring-1 ring-black/10"
              style={{
                aspectRatio: `${c.size.w} / ${c.size.h}`,
                // sized so all four crops share one row on a desktop screen (their widths add up to ~5.3 × height)
                height: 'max(120px, min(32vh, calc((100vw - 220px) / 5.3)))',
                // The CSS version of the look shows at once; the rendered preview replaces it
                background: previews[c.key] && !rendering ? `center / cover url(${previews[c.key]})` : placeholder,
              }}
            >
              {rendering && (
                <span className="absolute inset-0 grid place-items-center bg-white/25 motion-safe:animate-pulse">
                  <span className="glass glass-strong rounded-full px-2 py-0.5 text-[12px] font-medium text-graphite">Rendering preview…</span>
                </span>
              )}
            </div>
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
                onClick={() =>
                  run(`${c.label} PNG`, () => exportPng(rendererHandle.current!, c.size).then(() => track('Exported', { format: 'png', size: `${c.size.w}x${c.size.h}` })))
                }
                className="-my-1 self-start py-1 font-medium text-signal hover:underline disabled:opacity-40"
              >
                Download
              </button>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[13px] text-mid">
        The .zip also includes a 4K version (3840 × 2160).
        {previewFailed && ' Previews show a simplified version because this browser could not render them; downloads may still work.'}
      </p>
      {failure && (
        <div role="alert" className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-white/90 px-4 py-3 text-[13px] ring-1 ring-error/40">
          <span className="min-w-0 flex-1 basis-72 font-medium text-error">{failure.message}</span>
          <span className="flex flex-wrap gap-2">
            {failure.without4k && <Button onClick={failure.without4k}>Download .zip without 4K</Button>}
            <Button onClick={failure.retry}>Try again</Button>
          </span>
        </div>
      )}

      <section aria-labelledby="code-h" className="mt-7 rounded-xl bg-white/85 p-4 ring-1 ring-graphite/10 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 id="code-h" className="text-[15px] font-semibold">
            Embed code
          </h3>
          {/* Tabs: one stop in the Tab order, arrow keys (and Home, End) move between them */}
          <div
            role="tablist"
            aria-label="Code format"
            className="flex rounded-lg bg-graphite/[0.07] p-[3px]"
            onKeyDown={(e) => {
              const keys = Object.keys(TARGETS) as CodeTarget[];
              const i = keys.indexOf(target);
              const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: keys.length - 1 }[e.key];
              if (next === undefined) return;
              e.preventDefault();
              const t = keys[(next + keys.length) % keys.length];
              setTarget(t);
              document.getElementById(`code-tab-${t}`)?.focus();
            }}
          >
            {(Object.keys(TARGETS) as CodeTarget[]).map((t) => (
              <button
                key={t}
                id={`code-tab-${t}`}
                role="tab"
                type="button"
                aria-selected={target === t}
                aria-controls="code-panel"
                tabIndex={target === t ? 0 : -1}
                onClick={() => setTarget(t)}
                className={`rounded-md px-3 py-1 text-[13px] ${target === t ? 'bg-white font-medium' : 'text-mid hover:text-graphite'}`}
              >
                {TARGETS[t].label}
              </button>
            ))}
          </div>
        </div>
        <pre id="code-panel" role="tabpanel" aria-labelledby={`code-tab-${target}`} tabIndex={0} className="mt-3 max-h-56 overflow-auto rounded-lg bg-plate p-3 font-mono text-[11px] leading-relaxed text-mid">
          {code}
        </pre>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            onClick={() => {
              copy(code, `${TARGETS[target].label} code copied.`);
              track('Exported', { format: 'code', target });
            }}
          >
            Copy code
          </Button>
          <Button
            onClick={() => {
              downloadBlob(new Blob([code], { type: TARGETS[target].mime }), TARGETS[target].file);
              track('Exported', { format: 'code', target });
            }}
          >
            Download {TARGETS[target].file}
          </Button>
        </div>
      </section>

      <p role="status" aria-live="polite" className="mt-3 min-h-5 text-[13px] text-mid">
        {status}
      </p>
    </section>
  );
}
