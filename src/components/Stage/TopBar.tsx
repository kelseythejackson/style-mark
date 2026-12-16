import { forwardRef, useEffect, useRef, useState } from 'react';
import { reducedMotion } from '../../engine/motion';
import { ASPECTS } from '../../engine/types';
import { useHistory } from '../../store/history';
import { useHelp } from '../Help/help';
import { useGradientStore, type View } from '../../store/useGradientStore';
import { Button, Segmented } from '../ui';

const MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent);
const UNDO_KEYS = MAC ? '⌘Z' : 'Ctrl+Z';
const REDO_KEYS = MAC ? 'Shift ⌘Z' : 'Ctrl+Y';

/** Undo and redo for the look. `stacked` lays them out as menu rows. */
function HistoryButtons({ stacked = false, after }: { stacked?: boolean; after?: () => void }) {
  const { past, future, undo, redo } = useHistory();
  const row = stacked ? '!justify-between !px-2 !py-2' : '';
  const keys = (k: string) => (stacked ? <span className="text-[12px] font-normal text-mid">{k}</span> : null);
  return (
    <>
      <Button
        variant="text"
        onClick={() => { undo(); after?.(); }}
        disabled={!past.length}
        title={stacked ? undefined : `Undo (${UNDO_KEYS})`}
        aria-keyshortcuts={MAC ? 'Meta+Z' : 'Control+Z'}
        className={row}
      >
        Undo{keys(UNDO_KEYS)}
      </Button>
      <Button
        variant="text"
        onClick={() => { redo(); after?.(); }}
        disabled={!future.length}
        title={stacked ? undefined : `Redo (${REDO_KEYS})`}
        aria-keyshortcuts={MAC ? 'Meta+Shift+Z' : 'Control+Y'}
        className={row}
      >
        Redo{keys(REDO_KEYS)}
      </Button>
    </>
  );
}

const VIEWS: { id: View; label: string }[] = [
  { id: 'edit', label: 'Edit' },
  { id: 'context', label: 'In context' },
  { id: 'outputs', label: 'Outputs' },
];

const playLabel = (playing: boolean) => (reducedMotion ? 'Still' : playing ? 'Pause' : 'Play');
const stillTitle = reducedMotion ? 'Animation is off because your system asks for reduced motion' : undefined;

/** Phones: the secondary controls behind one button, so the bar stays a single row. */
function MoreMenu() {
  const { view, aspect, setAspect, playing, togglePlaying, randomizeSeed, setBenchHidden } = useGradientStore();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  const then = (fn: () => void) => () => {
    fn();
    setOpen(false);
  };

  return (
    <div ref={wrap} className="relative roomy:hidden">
      <Button ref={trigger} variant="text" aria-expanded={open} aria-controls="bar-more" onClick={() => setOpen((o) => !o)} className="!px-2 !py-1.5">
        More
      </Button>
      {open && (
        <div id="bar-more" className="glass glass-strong absolute top-full right-0 z-30 mt-3 flex w-60 flex-col gap-1 rounded-xl p-2">
          <Button variant="text" onClick={then(togglePlaying)} disabled={reducedMotion} aria-pressed={!playing} title={stillTitle} className="!justify-start !px-2 !py-2">
            {playLabel(playing)}
          </Button>
          <Button variant="text" onClick={then(randomizeSeed)} className="!justify-start !px-2 !py-2">
            Shuffle
          </Button>
          <HistoryButtons stacked after={() => setOpen(false)} />
          {view === 'edit' && (
            <div className="px-2 py-1.5">
              <p className="mb-1.5 text-[12px] text-mid">Export frame</p>
              <Segmented label="Export frame" options={ASPECTS} value={aspect} onChange={(v) => { setAspect(v); setOpen(false); }} glass />
            </div>
          )}
          <Button variant="text" onClick={then(() => setBenchHidden(true))} className="!justify-start !px-2 !py-2">
            Hide panels
          </Button>
          <Button variant="text" onClick={then(() => useHelp.getState().setOpen(true))} className="!justify-start !px-2 !py-2">
            Help
          </Button>
        </div>
      )}
    </div>
  );
}

/** Floating glass bar: title and playback, the view switch, then framing and export. */
export const TopBar = forwardRef<HTMLElement>(function TopBar(_, ref) {
  const { view, setView, aspect, setAspect, playing, togglePlaying, randomizeSeed, setBenchHidden } = useGradientStore();
  const { open: help, setOpen: setHelp } = useHelp();

  return (
    <header
      ref={ref}
      className="glass absolute inset-x-3 top-3 z-30 flex items-center justify-between gap-x-4 gap-y-2 rounded-xl py-1.5 pr-1.5 pl-1.5 roomy:inset-x-4 roomy:top-4 roomy:flex-wrap roomy:py-2 roomy:pr-2 roomy:pl-4 roomy:xl:grid roomy:xl:grid-cols-[1fr_auto_1fr]"
    >
      {/* Phones show only the view switch and More; the title stays for screen readers */}
      <div className="flex items-center gap-4 compact:contents xl:gap-5">
        <h1 className="text-[15px] font-semibold compact:sr-only">Brand Gradient</h1>
        <Button variant="text" onClick={togglePlaying} disabled={reducedMotion} aria-pressed={!playing} aria-keyshortcuts="Space" title={stillTitle ?? `${playLabel(playing)} (Space)`} className="compact:hidden">
          {playLabel(playing)}
        </Button>
        <Button variant="text" onClick={randomizeSeed} aria-keyshortcuts="S" title="Shuffle (S)" className="compact:hidden">
          Shuffle
        </Button>
        <div className="flex items-center gap-4 compact:hidden">
          <HistoryButtons />
        </div>
      </div>
      <Segmented label="View" options={VIEWS} value={view} onChange={setView} glass />
      {/* Controls that only apply to some views keep their space when hidden,
          so the bar is the same height and layout in every view */}
      <div className="hidden flex-wrap items-center gap-x-3 gap-y-2 roomy:flex xl:gap-x-4 roomy:xl:flex-nowrap roomy:xl:justify-end">
        <div className={view === 'edit' ? '' : 'invisible'} inert={view !== 'edit'}>
          <Segmented label="Export frame" options={ASPECTS} value={aspect} onChange={setAspect} glass />
        </div>
        <Button variant="text" onClick={() => setBenchHidden(true)}>
          Hide panels
        </Button>
        <Button variant="text" onClick={() => setHelp(!help)} aria-expanded={help} aria-keyshortcuts="?" title="Help (?)">
          Help
        </Button>
        <div className={view === 'outputs' ? 'invisible' : ''} inert={view === 'outputs'}>
          <Button variant="primary" onClick={() => setView('outputs')}>
            Export
          </Button>
        </div>
      </div>
      <MoreMenu />
    </header>
  );
});
