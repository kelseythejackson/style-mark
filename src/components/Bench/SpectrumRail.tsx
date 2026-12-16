import { useEffect, useState, useSyncExternalStore } from 'react';
import { liftForText } from '../../engine/color';
import { MAX_COLORS, MIN_COLORS } from '../../engine/types';
import { useGradientStore } from '../../store/useGradientStore';
import { Button, HexField, Heading } from '../ui';
import { track as trackEvent } from '../../telemetry/analytics';

/** Stops sit this far in from each end, so their labels never overhang the rail. */
const INSET = 40;
const ERROR_ID = 'palette-error';
type Field = number | 'bg';

const COARSE = '(pointer: coarse)';
const subscribeCoarse = (cb: () => void) => {
  const m = matchMedia(COARSE);
  m.addEventListener('change', cb);
  return () => m.removeEventListener('change', cb);
};
/** Touch screens: no hover, so per-color actions move into a row you open by tapping a color. */
const useCoarsePointer = () => useSyncExternalStore(subscribeCoarse, () => matchMedia(COARSE).matches, () => false);

/** A swatch split down the middle: the brand color, then the color shown in its place. */
const split = (brand: string, shown: string) => (brand === shown ? brand : `linear-gradient(90deg, ${brand} 50%, ${shown} 50%)`);

const listNames = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0]);

const at = (i: number, n: number) => `calc(${INSET}px + (100% - ${INSET * 2}px) * ${n > 1 ? i / (n - 1) : 0.5})`;

function StopAction({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="grid h-6 w-6 place-items-center rounded text-[13px] text-mid hover:bg-plate hover:text-graphite disabled:opacity-30"
    >
      {children}
    </button>
  );
}

/** The palette laid out as the spectrum it produces: one rail, one stop per color. */
export function SpectrumRail() {
  const colors = useGradientStore((s) => s.params.colors);
  const style = useGradientStore((s) => s.params.style);
  const background = useGradientStore((s) => s.params.background);
  const textSafe = useGradientStore((s) => s.params.textSafe !== false);
  const { setColor, addColor, removeColor, moveColor, setParam } = useGradientStore();
  const coarse = useCoarsePointer();
  // Touch: the color whose actions are open
  const [selected, setSelected] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const sel = selected != null && selected < colors.length ? selected : null;
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(t);
  }, [copied]);

  // "Black text safe" lifts colors darker than its floor; say which, and what they become.
  const shown = colors.map((c) => (textSafe ? liftForText(c) : c));
  // Ribbon, voxel and particles draw over a background color of their own
  const usesBg = style === 'ribbon' || style === 'voxel' || style === 'particles';
  const shownBg = textSafe && usesBg ? liftForText(background) : background;
  const lifted = [
    ...(shownBg !== background ? [{ name: 'Background', brand: background, shown: shownBg }] : []),
    ...colors.flatMap((c, i) => (shown[i] !== c ? [{ name: `Color ${i + 1}`, brand: c, shown: shown[i] }] : [])),
  ];
  const n = colors.length;
  const rail = `linear-gradient(90deg, ${colors.map((c, i) => `${c} ${at(i, n)}`).join(', ')})`;
  // Fields holding text that isn't a color: 'bg' for the background, else the color's index.
  const [invalid, setInvalid] = useState<ReadonlySet<Field>>(new Set());
  const track = (f: Field) => (bad: boolean) =>
    setInvalid((s) => {
      if (s.has(f) === bad) return s;
      const next = new Set(s);
      if (bad) next.add(f);
      else next.delete(f);
      return next;
    });
  const names = [...invalid]
    .sort((a, b) => (a === 'bg' ? -1 : b === 'bg' ? 1 : a - b))
    .map((f) => (f === 'bg' ? 'Background' : `Color ${f + 1}`));
  const errorText = names.length
    ? `${listNames(names)} ${names.length > 1 ? "aren't" : "isn't"} a color. Try #7B61FF, #7BF, rgb(123 97 255) or coral. Esc undoes it.`
    : '';

  return (
    <section aria-labelledby="palette-h">
      {/* Header row also carries the background (ribbon) or a hint on how the colors are used, saving a row */}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <div className="flex items-center gap-5">
          <Heading id="palette-h">Palette</Heading>
          {usesBg ? (
            <div className="flex items-center gap-2 text-[13px]">
              <label className="relative block h-5 w-5 cursor-pointer rounded ring-1 ring-hair focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-signal" style={{ background: split(background, shownBg) }}>
                <span className="sr-only">Background color</span>
                <input type="color" value={background} onChange={(e) => setParam('background', e.target.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
              </label>
              <span className="text-mid">Background</span>
              <HexField
                value={background}
                onCommit={(v) => setParam('background', v)}
                label="Background color value"
                errorId={ERROR_ID}
                onInvalid={track('bg')}
                className="w-[72px] px-1 py-0.5 text-[13px]"
              />
            </div>
          ) : (
            <span className="text-[13px] text-mid">{style === 'mesh' ? 'The first color is the base' : 'Troughs to crests; the last is the haze'}</span>
          )}
        </div>
        <button
          type="button"
          onClick={addColor}
          disabled={n >= MAX_COLORS}
          className="text-[13px] font-medium text-signal hover:underline disabled:text-mid disabled:no-underline"
        >
          {n >= MAX_COLORS ? `${MAX_COLORS} colors max` : 'Add color'}
        </button>
      </div>

      <div className="relative mt-3 h-[118px]">
        <div aria-hidden="true" className="h-12 rounded-md" style={{ background: rail }} />
        <ol aria-label="Palette colors">
          {colors.map((c, i) => (
            <li key={i} className="group absolute top-[37px] flex w-20 -translate-x-1/2 flex-col items-center" style={{ left: at(i, n) }}>
              {coarse ? (
                // Touch: tapping a color opens its actions below the rail (the 44px hit area overlaps no neighbour)
                <button
                  type="button"
                  aria-expanded={sel === i}
                  aria-controls="stop-actions"
                  onClick={() => setSelected(sel === i ? null : i)}
                  className="-m-[11px] grid h-11 w-11 place-items-center rounded-full"
                >
                  <span
                    className={`block h-[22px] w-[22px] rounded-full shadow-[0_1px_3px_rgba(0,0,0,0.2)] ring-[3px] ${sel === i ? 'ring-signal' : 'ring-white'}`}
                    style={{ background: split(c, shown[i]) }}
                  />
                  <span className="sr-only">
                    Color {i + 1}
                    {style === 'mesh' && i === 0 ? ' (base)' : ''}: actions
                  </span>
                </button>
              ) : (
                <label
                  className="relative block h-[22px] w-[22px] cursor-pointer rounded-full shadow-[0_1px_3px_rgba(0,0,0,0.2)] ring-[3px] ring-white focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-signal"
                  style={{ background: split(c, shown[i]) }}
                >
                  <span className="sr-only">
                    Color {i + 1}
                    {style === 'mesh' && i === 0 ? ' (base)' : ''}: change color
                  </span>
                  <input
                    type="color"
                    value={c}
                    onChange={(e) => setColor(i, e.target.value)}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  />
                </label>
              )}
              <HexField
                value={c}
                onCommit={(v) => setColor(i, v)}
                label={`Color ${i + 1} value`}
                errorId={ERROR_ID}
                onInvalid={track(i)}
                className="mt-3 w-[72px] px-1 py-0.5 text-center max-sm:w-[56px] max-sm:px-0.5 max-sm:text-[11px] dock:w-[56px]! dock:px-0.5! dock:text-[11px]!"
              />
              {/* Per-color actions appear on hover or keyboard focus, so the rail stays clean (touch uses the row below) */}
              <div className={`mt-0.5 flex opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 ${coarse ? 'hidden' : ''}`}>
                <StopAction label={`Move color ${i + 1} left`} onClick={() => moveColor(i, -1)} disabled={i === 0}>
                  ‹
                </StopAction>
                <StopAction label={`Remove color ${i + 1}`} onClick={() => removeColor(i)} disabled={n <= MIN_COLORS}>
                  ×
                </StopAction>
                <StopAction label={`Move color ${i + 1} right`} onClick={() => moveColor(i, 1)} disabled={i === n - 1}>
                  ›
                </StopAction>
              </div>
            </li>
          ))}
        </ol>
      </div>
      {/* Always in the DOM so screen readers announce the message when it appears */}
      <p id={ERROR_ID} aria-live="polite" className="-mt-2 text-[12px] leading-4 font-medium text-error empty:hidden">
        {errorText}
      </p>

      {coarse && sel != null && (
        <div id="stop-actions" role="group" aria-label={`Color ${sel + 1} actions`} className="mt-1 mb-3 flex flex-wrap items-center gap-1.5 rounded-xl bg-white/85 p-2 ring-1 ring-graphite/10">
          <span className="basis-full px-1 pb-0.5 text-[12px] font-medium text-mid">
            Color {sel + 1} · {colors[sel].toUpperCase()}
          </span>
          <label className="relative inline-flex min-h-9 cursor-pointer items-center rounded-lg bg-plate px-3 text-[13px] font-medium ring-1 ring-hair focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-signal">
            Change color…
            <input type="color" value={colors[sel]} onChange={(e) => setColor(sel, e.target.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
          </label>
          <Button
            className="min-h-9"
            onClick={() => navigator.clipboard?.writeText(colors[sel].toUpperCase()).then(() => setCopied(true), () => {})}
          >
            {copied ? 'Copied' : 'Copy hex'}
          </Button>
          <Button className="min-h-9" aria-label={`Move color ${sel + 1} left`} disabled={sel === 0} onClick={() => { moveColor(sel, -1); setSelected(sel - 1); }}>
            ‹ Move
          </Button>
          <Button className="min-h-9" aria-label={`Move color ${sel + 1} right`} disabled={sel === n - 1} onClick={() => { moveColor(sel, 1); setSelected(sel + 1); }}>
            Move ›
          </Button>
          <Button className="min-h-9" disabled={n <= MIN_COLORS} onClick={() => { removeColor(sel); setSelected(null); }} title={n <= MIN_COLORS ? `Keep at least ${MIN_COLORS} colors` : undefined}>
            Remove
          </Button>
          <Button variant="text" className="min-h-9 !px-2" onClick={() => setSelected(null)}>
            Done
          </Button>
        </div>
      )}

      {lifted.length > 0 && (
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12px] leading-4">
          <span className={`flex flex-wrap items-center gap-x-2.5 gap-y-1 ${lifted.length === 1 ? 'contents' : ''}`}>
            {lifted.length === 1 && (
              <span aria-hidden="true" className="h-3.5 w-3.5 shrink-0 rounded-full ring-1 ring-black/10" style={{ background: split(lifted[0].brand, lifted[0].shown) }} />
            )}
            {lifted.length > 1 && lifted.map((l) => (
              <span key={l.name} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span aria-hidden="true" className="h-3.5 w-3.5 rounded-full ring-1 ring-black/10" style={{ background: split(l.brand, l.shown) }} />
                <span className="sr-only">{l.name}: </span>
                {l.brand.toUpperCase()} → {l.shown.toUpperCase()}
              </span>
            ))}
          </span>
          <span className={lifted.length === 1 ? '-ml-1.5 text-mid' : 'text-mid'}>
            {lifted.length === 1
              ? `${lifted[0].brand.toUpperCase()} shows as ${lifted[0].shown.toUpperCase()} so dark text stays readable, in the preview and in exports.`
              : `${listNames(lifted.map((l) => l.name))} show lighter so dark text stays readable, in the preview and in exports.`}
          </span>
          <button
            type="button"
            onClick={() => {
              setParam('textSafe', false);
              trackEvent('Exact colors used', { count: lifted.length });
            }}
            title="Turns off Black text safe. In context then checks which text still passes."
            className="font-medium text-signal hover:underline"
          >
            Use exact {lifted.length === 1 ? 'color' : 'colors'}
          </button>
        </div>
      )}

    </section>
  );
}
