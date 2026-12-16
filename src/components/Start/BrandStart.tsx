import { useEffect, useMemo, useRef, useState, type CSSProperties, type DragEvent } from 'react';
import { parseColor } from '../../engine/color';
import { colorsFromImage, makeOptions, MOODS, type BrandOption, type Mood } from '../../engine/brandCues';
import { thumbnailFor } from '../../engine/thumbnail';
import { MAX_COLORS } from '../../engine/types';
import { useGradientStore } from '../../store/useGradientStore';
import { track } from '../../telemetry/analytics';
import { Button } from '../ui';

const chip = 'inline-flex h-8 items-center gap-2 rounded-full px-3 text-[13px] ring-1 transition-colors';

/** Step 1: one to five brand colors, an optional mood, an optional image to take colors from. */
function CueCard({
  colors,
  setColors,
  mood,
  setMood,
  onMake,
  onSkip,
}: {
  colors: string[];
  setColors: (c: string[]) => void;
  mood: Mood | null;
  setMood: (m: Mood | null) => void;
  onMake: () => void;
  onSkip: () => void;
}) {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [over, setOver] = useState(false);
  const [reading, setReading] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const full = colors.length >= MAX_COLORS;

  const add = (list: string[]) => setColors([...new Set([...colors, ...list])].slice(0, MAX_COLORS));

  const commit = () => {
    if (!draft.trim()) return true;
    // Accept several at once, separated by commas or spaces outside rgb(…)
    const parts = draft.split(/[\s,]+(?![^(]*\))/).filter(Boolean);
    const parsed = parts.map(parseColor);
    if (parsed.some((c) => !c)) {
      setError(`Can't read "${parts[parsed.indexOf(null)]}" as a color. Try #7B61FF, #7BF, rgb(123 97 255) or a name like purple.`);
      return false;
    }
    add(parsed as string[]);
    setDraft('');
    setError('');
    return true;
  };

  const readImage = async (f: File | undefined) => {
    if (!f || !f.type.startsWith('image/')) {
      setError(f ? 'That file is not an image. Use a PNG, JPG, WebP or SVG.' : '');
      return;
    }
    setReading(true);
    try {
      const found = await colorsFromImage(f);
      if (found.length) {
        add(found);
        setError('');
        track('Brand colors from image', { count: found.length });
      } else setError('No clear colors in that image. Paste them instead.');
    } catch {
      setError("Couldn't read that image. Paste the colors instead.");
    } finally {
      setReading(false);
    }
  };

  const drop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    void readImage(e.dataTransfer.files[0]);
  };

  return (
    <form
      className="glass glass-strong pointer-events-auto mx-auto mt-auto w-full max-w-[560px] rounded-2xl sm:mt-6 px-5 py-5 sm:px-8 sm:py-7"
      aria-labelledby="start-brand-h"
      onSubmit={(e) => {
        e.preventDefault();
        if (commit() && colors.length + (draft.trim() ? 1 : 0) > 0) onMake();
      }}
    >
      <h2 id="start-brand-h" className="text-[22px] font-semibold tracking-tight">
        Start from your brand
      </h2>
      <p className="mt-2 text-[14px] leading-5 text-mid">Give one or two cues. You get four gradients that fit, each already readable with dark text.</p>

      <fieldset className="mt-5">
        <legend className="text-[13px] font-medium">Brand colors</legend>
        <ul className="mt-2 flex flex-wrap gap-2" aria-label="Brand colors">
          {colors.map((c) => (
            <li key={c} className={`${chip} bg-white pr-1 ring-hair`}>
              <span aria-hidden="true" className="h-4 w-4 rounded-full ring-1 ring-black/10" style={{ background: c }} />
              <span className="font-medium">{c.toUpperCase()}</span>
              <button
                type="button"
                aria-label={`Remove ${c.toUpperCase()}`}
                onClick={() => setColors(colors.filter((x) => x !== c))}
                className="grid h-6 w-6 place-items-center rounded-full text-mid hover:bg-plate hover:text-graphite"
              >
                ×
              </button>
            </li>
          ))}
          {!full && (
            <li>
              <label htmlFor="brand-color" className="sr-only">
                Add a brand color
              </label>
              <input
                id="brand-color"
                // Not on touch screens, where focus would open the keyboard over the card
                autoFocus={matchMedia('(pointer: fine)').matches}
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  if (error) setError('');
                }}
                onBlur={commit}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && draft.trim()) {
                    e.preventDefault();
                    commit();
                  } else if (e.key === 'Backspace' && !draft && colors.length) setColors(colors.slice(0, -1));
                }}
                placeholder={colors.length ? 'Add another…' : 'Paste a color…'}
                aria-invalid={error ? true : undefined}
                aria-describedby="brand-color-hint"
                spellCheck={false}
                autoComplete="off"
                maxLength={120}
                className={`${chip} w-[150px] bg-white outline-none placeholder:text-mid focus:ring-2 ${error ? 'ring-error focus:ring-error' : 'ring-signal/60 focus:ring-signal'}`}
              />
            </li>
          )}
        </ul>
        <p id="brand-color-hint" className={`mt-2 text-[12px] ${error ? 'text-error' : 'text-mid'}`} aria-live="polite">
          {error || (full ? 'That’s the most a palette holds. Remove one to add another.' : 'Hex, #RGB shorthand, rgb() or a CSS color name. Up to 5.')}
        </p>
      </fieldset>

      <fieldset className="mt-5">
        <legend className="text-[13px] font-medium">
          Mood <span className="font-normal text-mid">(optional)</span>
        </legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {MOODS.map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mood === m}
              onClick={() => setMood(mood === m ? null : m)}
              className={`${chip} ${mood === m ? 'bg-graphite font-medium text-white ring-graphite' : 'bg-white ring-hair hover:ring-graphite/40'}`}
            >
              {m}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="mt-5">
        <p className="text-[13px] font-medium" id="brand-ref-h">
          Reference <span className="font-normal text-mid">(optional)</span>
        </p>
        <button
          type="button"
          aria-describedby="brand-ref-h"
          onClick={() => file.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={drop}
          disabled={full || reading}
          className={`mt-2 w-full rounded-xl border border-dashed px-4 py-4 text-center transition-colors disabled:opacity-50 ${over ? 'border-signal bg-signal/5' : 'border-scale hover:border-graphite/50'}`}
        >
          <span className="block text-[13px] font-medium">{reading ? 'Reading colors…' : 'Drop a logo or screenshot, or choose one'}</span>
          <span className="mt-0.5 block text-[12px] text-mid">We pull its main colors. The image stays on your device.</span>
        </button>
        <input
          ref={file}
          type="file"
          accept="image/*"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            void readImage(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button variant="primary" type="submit" disabled={!colors.length && !draft.trim()}>
          Make 4 options
        </Button>
        <Button variant="text" onClick={onSkip}>
          Skip, start from a look
        </Button>
      </div>
    </form>
  );
}

function OptionCard({ index, option, selected, onSelect, onUse }: { index: number; option: BrandOption; selected: boolean; onSelect: () => void; onUse: () => void }) {
  const bg = useMemo(() => thumbnailFor(option.params, 384, 216), [option.params]);
  return (
    <li
      className={`glass glass-strong flex flex-col rounded-2xl p-2 transition-shadow ${selected ? 'ring-2 ring-signal' : ''}`}
      onClick={onSelect}
      onMouseEnter={onSelect}
    >
      <button
        type="button"
        onClick={onUse}
        onFocus={onSelect}
        aria-label={`Use option ${index + 1}, ${option.label}`}
        className="aspect-video w-full rounded-xl ring-1 ring-black/5"
        style={{ background: bg }}
      />
      <div className="flex items-center gap-2 px-2 pt-2.5 pb-1">
        <span className="text-[14px] font-semibold">{option.label}</span>
        <span className="inline-flex items-center gap-1 rounded-full bg-pass/10 px-2 py-0.5 text-[12px] text-pass">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-pass" />
          Dark text {option.darkText.toFixed(1)} : 1
        </span>
        <Button variant={selected ? 'primary' : 'quiet'} onClick={onUse} onFocus={onSelect} className="ml-auto" aria-label={`Use ${option.label}`}>
          Use this
        </Button>
      </div>
    </li>
  );
}

/** Step 2: four looks from the cues. Pick one to start editing; it is one undo step. */
function OptionsGrid({
  colors,
  mood,
  options,
  onUse,
  onMore,
  onBack,
}: {
  colors: string[];
  mood: Mood | null;
  options: BrandOption[];
  onUse: (o: BrandOption) => void;
  onMore: () => void;
  onBack: () => void;
}) {
  const [selected, setSelected] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), [options]);

  // 1–4 picks, Enter uses, R makes four more, Escape goes back to the cues
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.target instanceof HTMLInputElement) return;
      const n = Number(e.key);
      if (n >= 1 && n <= options.length) setSelected(n - 1);
      else if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) onUse(options[selected]);
      else if (e.key.toLowerCase() === 'r') onMore();
      else if (e.key === 'Escape') onBack();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [options, selected, onUse, onMore, onBack]);

  return (
    <section
      aria-labelledby="start-options-h"
      // Two 16:9 previews per row at --thumb-h, so the grid's width follows the screen's height
      className="pointer-events-auto mx-auto w-full sm:max-w-[min(1100px,calc(var(--thumb-h)*32/9+60px))]"
    >
      <div className="glass glass-strong flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-3 sm:px-6">
        <div>
          <h2 id="start-options-h" ref={heading} tabIndex={-1} className="text-[20px] font-semibold tracking-tight outline-none">
            4 options from your brand
          </h2>
          <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[12px] text-mid">
            {colors.map((c) => (
              <span key={c} aria-hidden="true" className="h-3 w-3 rounded-full ring-1 ring-black/10" style={{ background: c }} />
            ))}
            <span>
              {colors.map((c) => c.toUpperCase()).join(', ')}
              {mood && ` · ${mood}`}
            </span>
          </p>
        </div>
        <div className="flex items-center gap-4">
          <Button variant="text" onClick={onBack} className="!text-signal hover:underline">
            Edit cues
          </Button>
          <Button onClick={onMore}>Make 4 more</Button>
        </div>
      </div>

      <ul className="mt-3 grid gap-3 sm:grid-cols-2" aria-label="Options">
        {options.map((o, i) => (
          <OptionCard key={`${o.style}-${o.params.seed}`} index={i} option={o} selected={selected === i} onSelect={() => setSelected(i)} onUse={() => onUse(o)} />
        ))}
      </ul>

      <p className="glass mx-auto mt-3 hidden w-fit rounded-lg px-3 py-1.5 text-[12px] text-mid sm:block">
        1–4 to pick · Enter to use · R for 4 more · Esc to edit cues · after you pick, {navigator.platform.includes('Mac') ? '⌘Z' : 'Ctrl+Z'} goes back
      </p>
    </section>
  );
}

/** First visit: start from brand colors and a mood instead of a built-in look. Reopened from Help. */
export function BrandStart({ top }: { top: number }) {
  const { setParams, closeStart } = useGradientStore();
  const [colors, setColors] = useState<string[]>([]);
  const [mood, setMood] = useState<Mood | null>(null);
  const [round, setRound] = useState<number | null>(null);
  const options = useMemo(() => (round === null ? [] : makeOptions({ colors, mood }, round)), [colors, mood, round]);

  useEffect(() => track('Brand start shown'), []);

  return (
    <div
      // Phone: a sheet from the bottom. Wider: as tall as its content, from the top bar down.
      // It scrolls only if the screen is too short for even the smallest previews.
      className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex flex-col overflow-y-auto sm:inset-x-4 sm:bottom-auto"
      style={
        {
          top,
          maxHeight: `calc(100dvh - ${top}px - 12px)`,
          // Previews get whatever height is left after the header, labels and hint, split over two rows
          '--thumb-h': `clamp(110px, calc((100dvh - ${top}px - 310px) / 2), 320px)`,
        } as CSSProperties
      }
    >
      {round === null || !options.length ? (
        <CueCard
          colors={colors}
          setColors={setColors}
          mood={mood}
          setMood={setMood}
          onSkip={() => {
            track('Brand start skipped');
            closeStart();
          }}
          onMake={() => setRound(0)}
        />
      ) : (
        <OptionsGrid
          colors={colors}
          mood={mood}
          options={options}
          onBack={() => setRound(null)}
          onMore={() => setRound((r) => (r ?? 0) + 1)}
          onUse={(o) => {
            setParams(o.params);
            track('Brand option used', { style: o.style, round: round ?? 0, colors: colors.length, mood: mood ?? 'none' });
            closeStart();
          }}
        />
      )}
    </div>
  );
}
