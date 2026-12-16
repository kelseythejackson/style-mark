import { forwardRef, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { hexRgb, lowContrast, luminance, ratio, sampleBehind, type Layer, type Sample } from '../../engine/contrast';
import type { FrameRect } from '../../engine/runtime.js';
import { thumbnailFor } from '../../engine/thumbnail';
import { PLACEMENTS, type BrandText, type PlacementId } from '../../engine/types';
import { useGradientStore } from '../../store/useGradientStore';
import { trackOnce } from '../../telemetry/analytics';
import { Button, Heading, Segmented } from '../ui';
import { adaptiveFill } from './adaptive';
import { brandFont, EXPORT_WIDTH, ink, LAYER_LABEL, LAYERS, type LayerId, type LayerResult } from './layers';

/** Readings every 350 ms; about 10 s of them: moving art is judged by its worst recent moment. */
const EVERY = 350;
const HISTORY = 29;
/** Adaptive text follows the art over the last second. */
const LIVE = 3;
const SCRIM_ALPHA: Record<PlacementId, number> = { hero: 0.72, social: 0.6, square: 0.6, story: 0.6 };

const rgba = (hex: string, a: number) => {
  const [r, g, b] = hexRgb(hex);
  return `rgb(${r} ${g} ${b} / ${a})`;
};
const scrimBackground = (p: PlacementId, hex: string) =>
  p === 'hero'
    ? `linear-gradient(to right, ${rgba(hex, 0.72)} 0%, ${rgba(hex, 0.72)} 52%, ${rgba(hex, 0)} 80%)`
    : rgba(hex, SCRIM_ALPHA[p]);

type Results = Partial<Record<LayerId, LayerResult>>;
/** A button's shape needs 3:1 against what surrounds it (WCAG 1.4.11), like large text. */
const EDGE_NEED = 3;
const labelPasses = (r?: LayerResult) => !!r && r.ratio != null && r.ratio >= r.need;
const edgePasses = (r?: LayerResult) => r?.edge == null || r.edge >= EDGE_NEED;
const passes = (r?: LayerResult) => labelPasses(r) && edgePasses(r);
const status = (r: LayerResult) => (passes(r) ? 'Passes AA' : labelPasses(r) ? `Edge needs ${EDGE_NEED} : 1` : `Needs ${r.need} : 1`);

type Ink = BrandText['ink'];
/** Black and white across the text, following the art behind each part of it. */
type Adaptive = { url: string; ratio: number };
/** What auto-fix chose per layer: one text color, or adaptive black and white when no one color passes. */
type Fix = Partial<Record<LayerId, string | Adaptive>>;
/** Choose with a little headroom, keep while it passes: the colors don't flicker as the art moves. */
const HEADROOM = 1.1;
const DARK = { text: '#1B1E2B', soft: '#1B1E2B', max: '#000000' };
const LIGHT = { text: '#FFFFFF', soft: '#F2F3F5', max: '#FFFFFF' };
const COLOR_NAME: Record<string, string> = {
  [DARK.text]: 'Dark',
  [DARK.max]: 'Black',
  [LIGHT.text]: 'White',
  [LIGHT.soft]: 'Soft white',
};

const nameList = (ids: LayerId[]) => {
  const n = ids.map((id) => LAYER_LABEL[id].toLowerCase());
  return n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`;
};

/** The brand's text laid out for one placement, sized in container units so it scales with the frame. */
function PlacementContent({
  placement,
  text,
  colors,
  setEl,
}: {
  placement: PlacementId;
  text: BrandText;
  colors: Fix;
  setEl: (id: LayerId) => (el: HTMLElement | null) => void;
}) {
  const c = ink(text);
  const pl = (id: LayerId): CSSProperties => {
    const f = colors[id];
    if (!f) return {};
    if (typeof f === 'string') return { color: f };
    // the fill image shows through the letters only
    return { color: 'transparent', backgroundImage: `url(${f.url})`, backgroundSize: '100% 100%', WebkitBackgroundClip: 'text', backgroundClip: 'text' };
  };
  const button: CSSProperties = { background: c.button, color: c.buttonText };
  if (placement === 'hero')
    return (
      <div className="absolute inset-0 flex flex-col" style={{ padding: '4cqw 5cqw' }}>
        <div className="flex items-center justify-between">
          <span style={{ fontSize: '2cqw' }}>{text.brand}</span>
          <span className="flex" style={{ gap: '2.4cqw', fontSize: '1.15cqw' }}>
            <span>Product</span>
            <span>Pricing</span>
            <span>Docs</span>
          </span>
        </div>
        <div style={{ marginTop: '7cqw' }}>
          <h2 ref={setEl('headline')} className="w-fit" style={{ fontSize: '4.6cqw', lineHeight: 1.08, maxWidth: '50cqw', letterSpacing: '-0.02em', ...pl('headline') }}>
            {text.headline}
          </h2>
          <p ref={setEl('subhead')} className="w-fit" style={{ fontSize: '1.15cqw', lineHeight: 1.5, maxWidth: '34cqw', marginTop: '1.6cqw', color: c.soft, ...pl('subhead') }}>
            {text.subhead}
          </p>
          <span ref={setEl('cta')} className="inline-block rounded-full" style={{ ...button, marginTop: '2.4cqw', padding: '1cqw 2cqw', fontSize: '1.2cqw' }}>
            {text.cta}
          </span>
        </div>
      </div>
    );
  if (placement === 'story')
    return (
      <div className="absolute inset-0 flex flex-col justify-between" style={{ padding: '9cqw 8cqw' }}>
        <span ref={setEl('brand')} className="w-fit" style={{ fontSize: '3.4cqw', ...pl('brand') }}>
          {text.brand}
        </span>
        <h2 ref={setEl('headline')} className="w-fit" style={{ fontSize: '9cqw', lineHeight: 1.08, letterSpacing: '-0.02em', ...pl('headline') }}>
          {text.headline}
        </h2>
        <span ref={setEl('cta')} className="w-fit rounded-full" style={{ ...button, padding: '2.6cqw 5cqw', fontSize: '3.4cqw' }}>
          {text.cta}
        </span>
      </div>
    );
  // social card and square post: brand on top, headline at the bottom
  const square = placement === 'square';
  return (
    <div className="absolute inset-0 flex flex-col justify-between" style={{ padding: square ? '7cqw' : '5.5cqw 6cqw' }}>
      <span ref={setEl('brand')} className="w-fit" style={{ fontSize: square ? '2.2cqw' : '1.9cqw', ...pl('brand') }}>
        {text.brand}
      </span>
      <h2 ref={setEl('headline')} className="w-fit" style={{ fontSize: square ? '7.2cqw' : '5.4cqw', lineHeight: 1.08, maxWidth: square ? '80cqw' : '70cqw', letterSpacing: '-0.02em', ...pl('headline') }}>
        {text.headline}
      </h2>
    </div>
  );
}

function TextForm({ onDone }: { onDone: () => void }) {
  const text = useGradientStore((s) => s.text);
  const setText = useGradientStore((s) => s.setText);
  const field = (key: 'brand' | 'headline' | 'subhead' | 'cta', label: string) => (
    <label className="flex flex-col gap-1 text-[13px]">
      <span className="text-mid">{label}</span>
      <input
        value={text[key]}
        onChange={(e) => setText({ [key]: e.target.value })}
        className="rounded-lg bg-white/90 px-3 py-1.5 text-graphite ring-1 ring-graphite/15 outline-none focus:ring-2 focus:ring-signal"
      />
    </label>
  );
  return (
    <form
      className="mt-3 grid gap-3 sm:grid-cols-2 dock:grid-cols-1!"
      onSubmit={(e) => {
        e.preventDefault();
        onDone();
      }}
    >
      {field('brand', 'Brand name')}
      {field('cta', 'Button label')}
      <div className="sm:col-span-2 dock:col-span-1!">{field('headline', 'Headline')}</div>
      <div className="sm:col-span-2 dock:col-span-1!">{field('subhead', 'Subhead (website hero only)')}</div>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2 dock:col-span-1!">
        <Segmented label="Text color" options={[{ id: 'dark', label: 'Dark text' }, { id: 'light', label: 'Light text' }] as const} value={text.ink} onChange={(v) => setText({ ink: v })} glass />
        <Segmented label="Typeface" options={[{ id: 'serif', label: 'Serif' }, { id: 'sans', label: 'Sans' }] as const} value={text.type} onChange={(v) => setText({ type: v })} glass />
        <Button variant="primary" type="submit" className="ml-auto">
          Done
        </Button>
      </div>
    </form>
  );
}

/** In context: the stage becomes the placement, with brand text on the live art and a contrast reading per layer. */
export const ContextView = forwardRef<HTMLElement, { frame: FrameRect | null }>(function ContextView({ frame }, benchRef) {
  const placement = useGradientStore((s) => s.placement);
  const setPlacement = useGradientStore((s) => s.setPlacement);
  const text = useGradientStore((s) => s.text);
  const setText = useGradientStore((s) => s.setText);
  const params = useGradientStore((s) => s.params);
  const overlay = useRef<HTMLDivElement>(null);
  const els = useRef<Partial<Record<LayerId, HTMLElement | null>>>({});
  const [results, setResults] = useState<Results>({});
  const [editing, setEditing] = useState(false);
  const [fix, setFix] = useState<Fix | null>(null);
  const auto = text.auto;
  // Per-layer text colors auto-fix chose; empty when checking only
  const colors: Fix = auto && fix ? fix : {};
  const c = ink(text);
  const thumb = useMemo(() => thumbnailFor(params), [params]);
  const setEl = (id: LayerId) => (el: HTMLElement | null) => {
    els.current[id] = el;
  };

  useEffect(() => {
    const history: Partial<Record<LayerId, Sample[]>> = {};
    const inkFor = (k: Ink) => ink({ ...text, ink: k });
    const layerHex = (id: LayerId, k: Ink) => (id === 'subhead' ? inkFor(k).soft : inkFor(k).text);
    // Lowest contrast for this text color over the recent history; null when the art can't be sampled.
    const worst = (id: LayerId, hex: string, layer?: Layer) => {
      const h = history[id];
      if (!h?.length) return null;
      return Math.min(...h.map((s) => lowContrast(s.px, hex, layer)));
    };
    // Your text color, then a stronger one in the same direction, then the opposite text color.
    const candidates = (id: LayerId) => {
      const own = text.ink === 'dark' ? DARK : LIGHT;
      const other: Ink = text.ink === 'dark' ? 'light' : 'dark';
      return [...new Set([layerHex(id, text.ink), own.text, own.max, layerHex(id, other), (other === 'dark' ? DARK : LIGHT).max])];
    };
    const choose = (id: LayerId, need: number) => {
      for (const hex of candidates(id)) {
        const v = worst(id, hex);
        if (v == null || v >= need * HEADROOM) return hex;
      }
      return null; // no single color reaches AA over this art
    };
    let current: Fix = {};

    const measure = () => {
      const box = overlay.current;
      if (!box) return;
      const ob = box.getBoundingClientRect();
      const scale = EXPORT_WIDTH[placement] / ob.width;
      const ids = LAYERS[placement].filter((id) => els.current[id]);
      const need: Partial<Record<LayerId, number>> = {};
      const px: Partial<Record<LayerId, number>> = {};
      for (const id of ids) {
        const el = els.current[id]!;
        px[id] = parseFloat(getComputedStyle(el).fontSize) * scale;
        need[id] = px[id]! >= 24 ? 3 : 4.5;
        // For the button this is the art around its shape, for its edge contrast
        const sample = sampleBehind(el);
        const h = (history[id] ??= []);
        if (sample) {
          h.push(sample);
          if (h.length > HISTORY) h.shift();
        }
      }
      const textIds = ids.filter((id) => id !== 'cta');
      const scrim = !text.auto && text.scrim ? { hex: inkFor(text.ink).scrim, alpha: SCRIM_ALPHA[placement] } : undefined;
      if (text.auto) {
        const next: Fix = { ...current };
        for (const id of textIds) {
          const cur = next[id];
          const keep = typeof cur === 'string' && (worst(id, cur) ?? 99) >= need[id]!;
          if (keep) continue;
          // a single color if one passes; otherwise black and white that follow the art
          next[id] = choose(id, need[id]!) ?? adaptiveFill(history[id]?.slice(-LIVE) ?? [], text.ink, need[id]!) ?? layerHex(id, text.ink);
        }
        if (textIds.some((id) => next[id] !== current[id])) {
          current = next;
          setFix(next);
        }
      }
      const chosen = (id: LayerId) => (text.auto ? current[id] : undefined);
      const hexFor = (id: LayerId) => {
        const f = chosen(id);
        return typeof f === 'string' ? f : layerHex(id, text.ink);
      };

      const btn = inkFor(text.ink);
      const next: Results = {};
      for (const id of ids) {
        const el = els.current[id]!;
        const r = el.getBoundingClientRect();
        const f = chosen(id);
        const live = !!f && typeof f !== 'string';
        const value =
          id === 'cta' ? ratio(luminance(hexRgb(btn.buttonText)), luminance(hexRgb(btn.button))) : live ? (f as Adaptive).ratio : worst(id, hexFor(id), scrim);
        const right = r.right - ob.left;
        const pin = right + 220 < ob.width ? { x: right + 10, y: r.top - ob.top + 2, below: false } : { x: r.left - ob.left, y: r.bottom - ob.top + 6, below: true };
        const edge = id === 'cta' ? worst(id, btn.button, scrim) : undefined;
        next[id] = { ratio: value, need: need[id]!, px: px[id]!, pin, live, edge };
      }
      setResults(next);
    };
    const first = setTimeout(measure, 80);
    const timer = setInterval(measure, EVERY);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [placement, text, params, frame]);

  const layers = LAYERS[placement];
  const measured = layers.filter((id) => results[id]);
  const failing = measured.filter((id) => !passes(results[id]));
  const unmeasurable = measured.some((id) => results[id]?.ratio == null);
  // The button's label is fine but its shape blends into the art: text color can't fix that
  const edgeFail = layers.includes('cta') && labelPasses(results.cta) && !edgePasses(results.cta);
  const textFailing = failing.filter((id) => !(id === 'cta' && edgeFail));
  // Which checks fail on which placement, once per combination per visit (readings update every 350 ms)
  const failingKey = [...failing.map((id) => (id === 'cta' && edgeFail ? 'button-edge' : id))].sort().join(',');
  useEffect(() => {
    if (failingKey && !unmeasurable) trackOnce(`${placement}:${failingKey}:${auto}`, 'Contrast failed', { placement, layers: failingKey });
  }, [placement, failingKey, unmeasurable, auto]);
  const edgeNote = edgeFail ? ` The button blends into the art (under ${EDGE_NEED} : 1 at its edge). Check only has ways to fix it.` : '';
  // Layers whose color auto-fix changed from your choice
  const own = (id: LayerId) => (id === 'subhead' ? c.soft : c.text);
  const recolored = layers.filter((id) => typeof colors[id] === 'string' && colors[id] !== own(id));
  const following = layers.filter((id) => colors[id] && typeof colors[id] !== 'string');
  const changeNote =
    [
      recolored.length ? `Changed the text color of the ${nameList(recolored)}.` : '',
      following.length ? `The ${nameList(following)} ${following.length > 1 ? 'switch' : 'switches'} between black and white with the art behind ${following.length > 1 ? 'them' : 'it'}.` : '',
    ]
      .filter(Boolean)
      .join(' ') || 'No changes needed.';
  const colorName = (id: LayerId) => {
    const f = colors[id] ?? own(id);
    return typeof f === 'string' ? (COLOR_NAME[f] ?? 'Custom') : 'Black and white';
  };

  return (
    <>
      {frame && (
        <div
          ref={overlay}
          aria-hidden="true"
          className="pointer-events-none absolute z-10 overflow-hidden"
          style={{ left: frame.x, top: frame.y, width: frame.w, height: frame.h, containerType: 'size', fontFamily: brandFont(text), color: c.text }}
        >
          {!auto && text.scrim && <div className="absolute inset-0" style={{ background: scrimBackground(placement, c.scrim) }} />}
          <PlacementContent placement={placement} text={text} colors={colors} setEl={setEl} />
          {/* On a small preview the pins would cover the text; the list in the bench has the same readings */}
          {frame.w >= 420 &&
            layers.map((id) => {
            const r = results[id];
            if (!r) return null;
            const ok = passes(r);
            return (
              <span
                key={id}
                className="glass glass-strong absolute flex items-center gap-1.5 rounded-full px-2 py-0.5 font-sans text-[12px] font-medium whitespace-nowrap text-graphite"
                style={{ left: r.pin.x, top: r.pin.y }}
              >
                <span className={`h-2 w-2 rounded-full ${ok ? 'bg-pass' : 'bg-warn'}`} />
                {r.ratio == null
                  ? 'Not measured'
                  : labelPasses(r) && !edgePasses(r)
                    ? `Button edge ${r.edge!.toFixed(1)} : 1 too low here`
                    : `${r.ratio.toFixed(1)} : 1 ${ok ? 'passes' : 'too low here'}`}
              </span>
            );
          })}
        </div>
      )}

      <section
        ref={benchRef}
        aria-label="Check the look in context"
        data-bench
        style={{ maxHeight: 'var(--bench-max)' }}
      className="glass absolute inset-x-3 bottom-3 z-20 overflow-y-auto rounded-2xl px-5 pt-4 pb-5 sm:inset-x-4 sm:bottom-4 sm:px-6 dock:top-[var(--bench-top)]! dock:right-3! dock:bottom-3! dock:left-auto! dock:h-auto! dock:max-h-none! dock:w-[var(--bench-w)]! dock:px-5!"
      >
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-12 dock:grid-cols-[minmax(0,1fr)]! dock:gap-6!">
          <section aria-labelledby="placements-h" className="min-w-0">
            <Heading id="placements-h">Placements</Heading>
            <ul className="-mx-1 mt-2 flex gap-1 overflow-x-auto px-1 py-1">
              {PLACEMENTS.map((p) => {
                const active = p.id === placement;
                // fit inside a 112 × 63 well: wider than 16:9 fills the width, anything taller fills the height
                const wide = p.w / p.h >= 112 / 63;
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => setPlacement(p.id)}
                      className={`flex w-[124px] flex-col gap-1 rounded-xl p-1.5 text-left text-[13px] ${active ? 'bg-white/90 ring-1 ring-graphite/15' : 'hover:bg-white/50'}`}
                    >
                      <span className="grid h-[63px] w-full place-items-center">
                        <span className="rounded-[3px] ring-1 ring-black/10" style={{ aspectRatio: `${p.w} / ${p.h}`, [wide ? 'width' : 'height']: '100%', background: thumb }} />
                      </span>
                      <span className={active ? 'font-medium' : 'text-mid'}>{p.label}</span>
                      {active && measured.length > 0 && !unmeasurable && (
                        <span className={`text-[12px] font-medium ${failing.length ? 'text-warn' : 'text-pass'}`}>
                          {failing.length ? `${failing.length} to fix` : 'All text passes'}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          <section aria-labelledby="layers-h" className="min-w-0">
            <div className="flex items-center justify-between gap-3">
              <Heading id="layers-h">Text on this placement</Heading>
              {!editing && (
                <button type="button" onClick={() => setEditing(true)} className="text-[13px] font-medium text-signal hover:underline">
                  Edit text
                </button>
              )}
            </div>
            {editing ? (
              <TextForm onDone={() => setEditing(false)} />
            ) : (
              <>
                <ul className="mt-1.5">
                  {layers.map((id) => {
                    const r = results[id];
                    const ok = passes(r);
                    return (
                      <li key={id} className="grid grid-cols-[10px_minmax(0,1fr)_auto] items-center gap-x-3 border-b border-graphite/10 py-2 text-[13px] sm:grid-cols-[10px_120px_minmax(0,1fr)_170px_120px] dock:grid-cols-[10px_minmax(0,1fr)_auto]!">
                        <span className={`h-2 w-2 rounded-full ${!r ? 'bg-hair' : ok ? 'bg-pass' : 'bg-warn'}`} />
                        <span className="font-medium">{LAYER_LABEL[id]}</span>
                        <span className="hidden text-mid sm:block dock:hidden!">
                          {id === 'cta' ? (r?.edge != null ? `Button edge ${r.edge.toFixed(1)} : 1 on the art` : 'On a solid button') : r ? `${colorName(id)} ${text.type}, ${Math.round(r.px)} px at full size` : ''}
                        </span>
                        <span className="hidden sm:block dock:hidden!">{r?.ratio != null ? `${r.ratio.toFixed(1)} : 1${id === 'cta' ? '' : r.live ? ' now' : ' at its lowest'}` : 'Measuring…'}</span>
                        <span className={`font-medium ${ok ? 'text-pass' : 'text-warn'}`}>{r?.ratio == null ? '' : status(r)}</span>
                      </li>
                    );
                  })}
                </ul>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-[13px]">
                  <Segmented
                    label="Contrast"
                    options={[{ id: 'auto', label: 'Fix automatically' }, { id: 'check', label: 'Check only' }] as const}
                    value={auto ? 'auto' : 'check'}
                    onChange={(v) => setText({ auto: v === 'auto' })}
                    glass
                    compact
                  />
                  <span className="mx-1 text-mid">
                    {unmeasurable
                      ? 'Contrast needs WebGL2 to measure the art.'
                      : auto
                        ? (textFailing.length
                            ? `${nameList(textFailing).replace(/^./, (m) => m.toUpperCase())} can't reach AA with text color alone on this art.`
                            : `All text passes AA. ${changeNote}`) + edgeNote
                        : failing.length
                          ? `${failing.length} ${failing.length === 1 ? 'layer needs' : 'layers need'} work.`
                          : 'All text passes AA over the last 10 s of motion.'}
                  </span>
                  {!auto && (
                    <>
                      <Button onClick={() => setText({ scrim: !text.scrim })}>{text.scrim ? 'Remove the scrim' : 'Add a soft scrim behind text'}</Button>
                      <Button onClick={() => setText({ ink: text.ink === 'dark' ? 'light' : 'dark' })}>{text.ink === 'dark' ? 'Try light text' : 'Try dark text'}</Button>
                    </>
                  )}
                </div>
              </>
            )}
          </section>
        </div>
      </section>
    </>
  );
});
