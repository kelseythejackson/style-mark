import { useEffect, useRef, type ReactNode } from 'react';
import { useGradientStore } from '../../store/useGradientStore';
import { Button } from '../ui';
import { useHelp } from './help';

const MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent);
const MOD = MAC ? '⌘' : 'Ctrl+';

const STEPS: [string, string][] = [
  ['Edit', 'Set 3 to 5 brand colors and pick a style. The art updates as you go.'],
  ['In context', 'See your headline and button on the art, with a contrast reading for each.'],
  ['Outputs', 'Download PNGs for each placement, or copy code that draws the art live on your site.'],
];

/** Every word on the bench that isn't everyday language. Checked against what the shader does. */
const TERMS: { group: string; items: [string, string][] }[] = [
  {
    group: 'Styles',
    items: [
      ['Ribbon', 'Twisting bands of light. Your colors run across each band like a spectrum.'],
      ['Mesh', 'Soft fields of color that drift and blend. The first color is the base.'],
      ['Flow', 'A moving liquid surface, lit from one side. Colors run from troughs to crests.'],
      ['Ripple', 'Rings spreading from one to three drops, with the same trough-to-crest colors.'],
      ['Particles', 'Shaded beads circling a tilted ring, bunched into a clump on one side and thinning out on the other. Each bead takes a color from your palette.'],
    ],
  },
  {
    group: 'Ribbon settings',
    items: [
      ['Ribbons', 'How many bands, from 1 to 3.'],
      ['Width', 'How wide each band is.'],
      ['Twist', 'How often the bands turn edge-on. Edge-on parts are darker and thinner.'],
      ['Curve', 'How much the bands wave.'],
      ['Spread', 'Fans each band out into a wedge, like light through a prism. Below 0 it fans the other way.'],
      ['Glow', 'A soft wash of color off each band.'],
      ['Fibers', 'Fine silk-like streaks along each band.'],
    ],
  },
  {
    group: 'Mesh, Flow and Ripple settings',
    items: [
      ['Intensity', 'Mesh: how strongly the color fields swirl.'],
      ['Scale', 'Mesh and Flow: higher makes smaller, busier shapes.'],
      ['Drops · Rings', 'Ripple: how many drops, and how close together their rings are.'],
      ['Relief', 'Flow and Ripple: how deep the surface looks.'],
      ['Tilt', 'Flow and Ripple: lowers your view toward a horizon that fades into the last color.'],
      ['Sheen', 'Flow and Ripple: shifts the colors with the slope, like a soap film.'],
      ['Detail', 'Flow: the small waves on top of the big ones.'],
    ],
  },
  {
    group: 'Particles settings',
    items: [
      ['Density', 'How many beads there are. Low leaves little more than the clump; high fills the whole ring.'],
      ['Bead size', 'How big the beads are. Bigger beads means fewer of them.'],
      ['Scatter', 'How far beads stray from the ring on its thin side.'],
      ['Tilt', 'How far the ring tips back, from nearly face-on to nearly edge-on.'],
      ['Scale', 'Higher makes the ring smaller in the frame.'],
      ['Sheen', 'How bright the highlight on each bead is.'],
    ],
  },
  {
    group: 'Every style',
    items: [
      ['Softness', 'How soft the edges, blends and highlights are.'],
      ['Grain', 'Fine film grain. It stays the same size at every export size.'],
      ['Speed · Direction', 'How fast it moves (0 is still) and which way it points.'],
    ],
  },
  {
    group: 'Readability',
    items: [
      ['AA contrast', 'The WCAG 2.1 minimum: 4.5 : 1 for text under 24 px, 3 : 1 for larger text and for a button against the art.'],
      ['Black text safe', 'Lightens anything darker than a set level, so dark text passes AA anywhere on the art. It changes the colors you see and export; the palette notes which.'],
      ['Scrim', 'A soft wash behind the text that raises contrast without changing the art.'],
      ['Fix automatically', 'In context picks a text color that passes on this art, or black and white that follow it. Check only reports and leaves the text alone.'],
    ],
  },
  {
    group: 'Frames',
    items: [['Hero · Social · Square · Story', 'The shape the stage previews: a 16:9 website hero, a 1200 × 630 social card or link preview, a 1:1 square post and a 9:16 story. Downloads come in every shape either way.']],
  },
];

const SHORTCUTS: [string, string][] = [
  [`${MOD}Z`, 'Undo'],
  [MAC ? `Shift ${MOD}Z` : 'Ctrl+Y', 'Redo'],
  ['Space', 'Play or pause'],
  ['S', 'Shuffle'],
  ['1 · 2 · 3', 'Edit, In context, Outputs'],
  ['?', 'Open or close Help'],
  ['Esc', 'Close Help or a menu, or undo a color you are typing'],
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-5">
      <h3 className="text-[12px] font-semibold tracking-wide text-mid uppercase">{title}</h3>
      <div className="mt-2">{children}</div>
    </section>
  );
}

/** Help: how the app works, the words it uses, and its shortcuts. Non-modal, so the art stays usable. */
export function HelpPanel({ top }: { top: number }) {
  const { open, setOpen } = useHelp();
  const openStart = useGradientStore((s) => s.openStart);
  const panel = useRef<HTMLElement>(null);
  const returnTo = useRef<Element | null>(null);

  useEffect(() => {
    if (!open) return;
    returnTo.current = document.activeElement;
    panel.current?.focus();
    const esc = (e: KeyboardEvent) => {
      // Escape in a text field belongs to the field (a color field undoes the edit)
      if (e.key === 'Escape' && !e.defaultPrevented && !(e.target instanceof HTMLInputElement)) setOpen(false);
    };
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('keydown', esc);
      // Back to whatever opened Help, if it is still on the page
      if (returnTo.current instanceof HTMLElement && returnTo.current.isConnected) returnTo.current.focus();
    };
  }, [open, setOpen]);

  if (!open) return null;
  return (
    <section
      ref={panel}
      role="dialog"
      aria-labelledby="help-h"
      tabIndex={-1}
      style={{ top }}
      className="glass glass-strong absolute right-3 bottom-3 z-30 w-[min(420px,calc(100vw-24px))] overflow-y-auto rounded-2xl px-6 pt-5 pb-6 outline-none sm:right-4 sm:bottom-4"
    >
      <div className="flex items-center justify-between">
        <h2 id="help-h" className="text-[20px] font-semibold">
          Help
        </h2>
        <Button variant="text" onClick={() => setOpen(false)} className="!px-2 !py-1.5">
          Close
        </Button>
      </div>

      <Button
        className="mt-4 w-full"
        onClick={() => {
          setOpen(false);
          openStart();
        }}
      >
        Start from brand colors again
      </Button>

      <Section title="How it works">
        <ol className="space-y-2.5">
          {STEPS.map(([title, body], i) => (
            <li key={title} className="grid grid-cols-[20px_1fr] gap-x-2.5">
              <span aria-hidden="true" className="grid h-5 w-5 place-items-center rounded-full bg-graphite/[0.08] text-[11px] font-semibold">
                {i + 1}
              </span>
              <span className="text-[13px]">
                <span className="font-medium">{title}</span>
                <span className="block text-[12px] leading-[17px] text-mid">{body}</span>
              </span>
            </li>
          ))}
        </ol>
      </Section>

      <Section title="Words used here">
        {TERMS.map((g) => (
          <div key={g.group} className="mt-3 first:mt-0">
            <h4 className="text-[13px] font-semibold">{g.group}</h4>
            <dl className="mt-1 space-y-1.5">
              {g.items.map(([term, def]) => (
                <div key={term}>
                  <dt className="text-[13px] font-medium">{term}</dt>
                  <dd className="text-[12px] leading-[17px] text-mid">{def}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </Section>

      <Section title="On touch screens">
        <p className="text-[12px] leading-[17px] text-mid">Tap a color on the palette to change, copy, move or remove it.</p>
      </Section>

      <Section title="Keyboard">
        <dl className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1.5">
          {SHORTCUTS.map(([key, what]) => (
            <div key={key} className="contents">
              <dt>
                <kbd className="rounded border border-hair bg-white px-1.5 py-0.5 font-sans text-[12px] font-medium">{key}</kbd>
              </dt>
              <dd className="text-[12px] text-mid">{what}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section title="Something wrong?">
        <p className="text-[12px] leading-[17px] text-mid">
          <a
            href="https://github.com/kelseythejackson/style-mark/issues/new"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-graphite underline decoration-graphite/30 underline-offset-2 hover:text-signal"
          >
            Report a problem on GitHub
          </a>
          . Say what you did and what happened, and which browser you used. You need a free GitHub account.
        </p>
      </Section>
    </section>
  );
}
