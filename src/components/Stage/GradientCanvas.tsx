import { useEffect, useRef, useState } from 'react';
import { cssBackground } from '../../engine/color';
import { rendererHandle } from '../../engine/rendererHandle';
import { GradientRenderer, type FrameRect } from '../../engine/runtime.js';
import { useGradientStore } from '../../store/useGradientStore';
import { track } from '../../telemetry/analytics';
import { note, report } from '../../telemetry/monitoring';

/** The full-bleed live art. `frame` is where the export crop sits on the stage (CSS px). */
export function GradientCanvas({ frame }: { frame: FrameRect | null }) {
  const params = useGradientStore((s) => s.params);
  const playing = useGradientStore((s) => s.playing);
  const box = useRef<HTMLDivElement>(null);
  const renderer = useRef<GradientRenderer | null>(null);
  const [failed, setFailed] = useState(false);
  /** Graphics context state: 'lost' while the browser restores it, 'stuck' if that takes too long. */
  const [context, setContext] = useState<'ok' | 'lost' | 'stuck'>('ok');

  useEffect(() => {
    // Create the canvas per mount: a canvas whose context was lost can't get a fresh one,
    // which matters under StrictMode's mount → unmount → mount.
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.className = 'absolute inset-0 block h-full w-full';
    box.current!.appendChild(canvas);
    const { params: initial, playing: initialPlaying } = useGradientStore.getState();
    let r: GradientRenderer | null = null;
    try {
      r = new GradientRenderer(canvas, initial, { maxDpr: 1, fps: 30 });
      renderer.current = rendererHandle.current = r;
      r.setPlaying(initialPlaying);
    } catch (err) {
      console.warn('[brand-gradient] falling back to CSS:', err);
      canvas.remove();
      // Only knowable after trying to create the WebGL context (an external system).
      // oxlint-disable-next-line react/set-state-in-effect
      setFailed(true);
    }
    // The renderer restores itself after a lost context; this only tells the user what is happening.
    let stuck = 0;
    const onLost = () => {
      setContext('lost');
      note('WebGL context lost');
      stuck = window.setTimeout(() => {
        setContext('stuck');
        report(new Error('WebGL context not restored within 4 s'), { area: 'renderer' });
        track('Preview stalled');
      }, 4000);
    };
    const onRestored = () => {
      note('WebGL context restored');
      clearTimeout(stuck);
      setContext('ok');
    };
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);
    return () => {
      clearTimeout(stuck);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      r?.destroy();
      canvas.remove();
      if (rendererHandle.current === r) rendererHandle.current = null;
      renderer.current = null;
    };
  }, []);

  useEffect(() => renderer.current?.setParams(params), [params]);
  useEffect(() => renderer.current?.setPlaying(playing), [playing]);
  useEffect(() => renderer.current?.setFrame(frame), [frame]);

  return (
    <div ref={box} className="absolute inset-0" style={{ background: cssBackground(params) }}>
      <div role="status" aria-live="polite" className="absolute top-20 left-1/2 z-[15] w-max max-w-[calc(100vw-32px)] -translate-x-1/2">
        {failed && (
          <p className="glass glass-strong rounded-lg px-3 py-2 text-[13px]">
            This browser can't draw the moving gradient, so you're seeing a still version. PNG export needs a browser with WebGL2.
          </p>
        )}
        {context === 'lost' && <p className="glass glass-strong rounded-lg px-3 py-2 text-[13px]">The graphics card reset. Restoring the preview…</p>}
        {context === 'stuck' && (
          <p className="glass glass-strong flex items-center gap-3 rounded-lg py-1.5 pr-1.5 pl-3 text-[13px]">
            The preview stopped after a graphics reset. Your look is saved.
            <button type="button" onClick={() => location.reload()} className="rounded-md bg-graphite px-3 py-1 font-medium text-white hover:bg-black">
              Reload
            </button>
          </p>
        )}
      </div>
    </div>
  );
}
