import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { EditBench } from './components/Bench/EditBench';
import { ContextView } from './components/Context/ContextView';
import { OutputsSheet } from './components/Export/OutputsSheet';
import { readHashParams } from './components/Presets/shareUrl';
import { ArtPill } from './components/Stage/ArtPill';
import { GradientCanvas } from './components/Stage/GradientCanvas';
import { TopBar } from './components/Stage/TopBar';
import type { FrameRect } from './engine/runtime.js';
import { ASPECTS, PLACEMENTS } from './engine/types';
import { useGradientStore } from './store/useGradientStore';

const GAP = 16;

export default function App() {
  const setParams = useGradientStore((s) => s.setParams);
  const view = useGradientStore((s) => s.view);
  const hidden = useGradientStore((s) => s.benchHidden);
  const aspect = useGradientStore((s) => s.aspect);
  const placement = useGradientStore((s) => s.placement);
  const bar = useRef<HTMLElement>(null);
  const lastBarBottom = useRef(72);
  const [frame, setFrame] = useState<FrameRect | null>(null);
  const [barBottom, setBarBottom] = useState(72);
  const [benchH, setBenchH] = useState(260);

  // In context frames the placement; every other view frames the export aspect ratio.
  const shape = view === 'context' ? PLACEMENTS.find((p) => p.id === placement)! : ASPECTS.find((a) => a.id === aspect) ?? ASPECTS[0];
  const ratio = shape.w / shape.h;

  // Open a share link: load its params, then clear the hash so a refresh keeps later edits.
  useEffect(() => {
    const shared = readHashParams();
    if (shared) {
      setParams(shared);
      history.replaceState(null, '', location.pathname + location.search);
    }
  }, [setParams]);

  // The bench is the same height in every view and its space is always reserved, so the frame,
  // and the art composed around it, stays put when you switch views or hide the panels.
  // Only the frame's shape changes, when In context shows a placement with a different aspect ratio.
  useLayoutEffect(() => {
    const fit = () => {
      const W = window.innerWidth;
      const H = window.innerHeight;
      const bench = W >= 1024 ? 292 : Math.round(H * 0.46); // 292 fits the tallest bench (Edit) without scrolling
      if (bar.current) lastBarBottom.current = bar.current.getBoundingClientRect().bottom;
      const inset = W >= 640 ? 16 : 12; // the bench's distance from the bottom edge
      const top = lastBarBottom.current + GAP;
      const bottom = H - inset - bench - GAP;
      const aw = W - GAP * 2;
      const ah = Math.max(80, bottom - top);
      let w = aw;
      let h = w / ratio;
      if (h > ah) {
        h = ah;
        w = h * ratio;
      }
      setFrame({ x: (W - w) / 2, y: top + (ah - h) / 2, w, h });
      setBarBottom(lastBarBottom.current);
      setBenchH(bench);
    };
    // Layout measurement of the top bar (an external system): sync is the point here.
    // oxlint-disable-next-line react/set-state-in-effect
    fit();
    const ro = new ResizeObserver(fit);
    if (bar.current) ro.observe(bar.current);
    window.addEventListener('resize', fit);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', fit);
    };
  }, [hidden, ratio]);

  return (
    <div className="fixed inset-0 overflow-hidden" style={{ '--bench-h': `${benchH}px` } as CSSProperties}>
      <GradientCanvas frame={frame} />

      {/* The export frame: everything outside it is veiled, lightly while editing and more in context */}
      {frame && !hidden && view !== 'outputs' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-[5] rounded-[3px] ring-1 ring-white/80"
          style={{
            left: frame.x,
            top: frame.y,
            width: frame.w,
            height: frame.h,
            boxShadow: `0 0 0 200vmax rgb(228 229 232 / ${view === 'context' ? 0.62 : 0.3})`,
          }}
        />
      )}

      {hidden ? (
        <ArtPill />
      ) : (
        <>
          <TopBar ref={bar} />
          {view === 'edit' && <EditBench />}
          {view === 'context' && <ContextView frame={frame} />}
          {view === 'outputs' && <OutputsSheet top={barBottom + 12} />}
        </>
      )}
    </div>
  );
}
