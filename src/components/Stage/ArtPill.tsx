import { useGradientStore } from '../../store/useGradientStore';
import { Button } from '../ui';
import { reducedMotion } from '../../engine/motion';

/** Art only: the panels are hidden; this pill is the way back. */
export function ArtPill() {
  const { playing, togglePlaying, setBenchHidden, setView } = useGradientStore();
  return (
    <div role="toolbar" aria-label="Art only" className="glass absolute bottom-6 left-1/2 z-20 flex -translate-x-1/2 items-center gap-5 rounded-xl py-1.5 pr-1.5 pl-4">
      <Button variant="text" onClick={() => setBenchHidden(false)} autoFocus>
        Show panels
      </Button>
      {!reducedMotion && (
        <Button variant="text" onClick={togglePlaying} aria-pressed={!playing}>
          {playing ? 'Pause' : 'Play'}
        </Button>
      )}
      <Button variant="primary" onClick={() => setView('outputs')}>
        Export
      </Button>
    </div>
  );
}
