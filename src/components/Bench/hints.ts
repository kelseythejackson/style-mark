import type { GradientStyle, NumericKey } from '../../engine/types';

type Hint = string | Partial<Record<GradientStyle | 'default', string>>;

/** What each slider does, shown on the slider. Same wording as the Help glossary. */
const HINTS: Record<NumericKey, Hint> = {
  speed: 'How fast it moves. 0 is still.',
  angle: 'Which way it points.',
  softness: 'How soft the edges, blends and highlights are.',
  grain: 'Fine film grain. It stays the same size at every export size.',
  ribbons: 'How many bands, from 1 to 3.',
  width: 'How wide each band is.',
  twist: 'How often the bands turn edge-on. Edge-on parts are darker and thinner.',
  curve: 'How much the bands wave.',
  spread: 'Fans each band out into a wedge, like light through a prism. Below 0 it fans the other way.',
  glow: 'A soft wash of color off each band.',
  fibers: 'Fine silk-like streaks along each band.',
  intensity: 'How strongly the color fields swirl.',
  scale: { default: 'Higher makes smaller, busier shapes.', particles: 'Higher makes the ring smaller in the frame.' },
  drops: 'How many drops the rings spread from.',
  rings: 'How close together the rings are.',
  relief: 'How deep the surface looks.',
  detail: 'The small waves on top of the big ones.',
  tilt: {
    default: 'Lowers your view toward a horizon that fades into the last color.',
    particles: 'How far the ring tips back, from nearly face-on to nearly edge-on.',
  },
  sheen: { default: 'Shifts the colors with the slope, like a soap film.', particles: 'How bright the highlight on each bead is.' },
  density: 'How many beads there are. Low leaves little more than the clump; high fills the whole ring.',
  bead: 'How big the beads are. Bigger beads means fewer of them.',
  scatter: 'How far beads stray from the ring on its thin side.',
  grid: 'How many blocks across.',
  breakup: 'How much the blocks break apart.',
  drift: 'How far the blocks wander.',
  gap: 'The space between blocks.',
};

export function hintFor(key: NumericKey, style: GradientStyle): string | undefined {
  const h = HINTS[key];
  return typeof h === 'string' ? h : (h[style] ?? h.default);
}
