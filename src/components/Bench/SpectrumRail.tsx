import { useState } from 'react';
import { MAX_COLORS, MIN_COLORS } from '../../engine/types';
import { useGradientStore } from '../../store/useGradientStore';
import { HexField, Heading } from '../ui';

/** Stops sit this far in from each end, so their labels never overhang the rail. */
const INSET = 40;
const ERROR_ID = 'palette-error';
type Field = number | 'bg';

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
  const { setColor, addColor, removeColor, moveColor, setParam } = useGradientStore();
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
    ? `${names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]} aren't` : `${names[0]} isn't`} a color. Try #7B61FF, #7BF, rgb(123 97 255) or coral. Esc undoes it.`
    : '';

  return (
    <section aria-labelledby="palette-h">
      {/* Header row also carries the background (ribbon) or a hint on how the colors are used, saving a row */}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <div className="flex items-center gap-5">
          <Heading id="palette-h">Palette</Heading>
          {style === 'ribbon' ? (
            <div className="flex items-center gap-2 text-[13px]">
              <label className="relative block h-5 w-5 cursor-pointer rounded ring-1 ring-hair focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-signal" style={{ background }}>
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
              <label
                className="relative block h-[22px] w-[22px] cursor-pointer rounded-full shadow-[0_1px_3px_rgba(0,0,0,0.2)] ring-[3px] ring-white focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-signal"
                style={{ background: c }}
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
              <HexField
                value={c}
                onCommit={(v) => setColor(i, v)}
                label={`Color ${i + 1} value`}
                errorId={ERROR_ID}
                onInvalid={track(i)}
                className="mt-3 w-[72px] px-1 py-0.5 text-center max-sm:w-[56px] max-sm:px-0.5 max-sm:text-[11px] dock:w-[56px]! dock:px-0.5! dock:text-[11px]!"
              />
              {/* Per-color actions appear on hover or keyboard focus, so the rail stays clean */}
              <div className="mt-0.5 flex opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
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

    </section>
  );
}
