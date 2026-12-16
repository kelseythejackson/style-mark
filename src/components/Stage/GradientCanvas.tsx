import { useEffect, useRef, useState } from 'react';
import { cssBackground } from '../../engine/color';
import { rendererHandle } from '../../engine/rendererHandle';
import { GradientRenderer, type FrameRect } from '../../engine/runtime.js';
import { useGradientStore } from '../../store/useGradientStore';

/** The full-bleed live art. `frame` is where the export crop sits on the stage (CSS px). */
export function GradientCanvas({ frame }: { frame: FrameRect | null }) {
  const params = useGradientStore((s) => s.params);
  const playing = useGradientStore((s) => s.playing);
  const box = useRef<HTMLDivElement>(null);
  const renderer = useRef<GradientRenderer | null>(null);
  const [failed, setFailed] = useState(false);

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
    return () => {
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
      {failed && (
        <p className="absolute top-20 left-1/2 -translate-x-1/2 rounded bg-black/60 px-2 py-1 text-xs text-white">
          WebGL2 unavailable. Showing the static CSS fallback.
        </p>
      )}
    </div>
  );
}
