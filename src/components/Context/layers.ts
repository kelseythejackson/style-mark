import type { BrandText, PlacementId } from '../../engine/types';

export type LayerId = 'brand' | 'headline' | 'subhead' | 'cta';

export const LAYER_LABEL: Record<LayerId, string> = {
  brand: 'Brand name',
  headline: 'Headline',
  subhead: 'Subhead',
  cta: 'Button label',
};

/** Which text layers each placement carries. */
export const LAYERS: Record<PlacementId, LayerId[]> = {
  hero: ['headline', 'subhead', 'cta'],
  social: ['brand', 'headline'],
  square: ['brand', 'headline'],
  story: ['brand', 'headline', 'cta'],
};

/** Width each placement is exported at, to report text sizes as they will really appear. */
export const EXPORT_WIDTH: Record<PlacementId, number> = { hero: 1920, social: 1200, square: 1080, story: 1080 };

export type LayerResult = {
  /** Lowest contrast seen recently, or null when it can't be measured. */
  ratio: number | null;
  /** 3 for large text (24 px and up at full size), 4.5 otherwise: WCAG AA. */
  need: number;
  /** Font size at full export size. */
  px: number;
  /** Button only: its fill against the art around it, lowest recently. Needs 3:1 (WCAG 1.4.11). Null when unmeasured. */
  edge?: number | null;
  /** True when the text color follows the art live, so the reading is for now, not the last 10 s. */
  live?: boolean;
  /** Where to pin the reading, relative to the placement. */
  pin: { x: number; y: number; below: boolean };
};

/** Dark text uses one color, so every dark layer passes on art kept readable for black text. */
export const ink = (t: BrandText) =>
  t.ink === 'dark'
    ? { text: '#1B1E2B', soft: '#1B1E2B', button: '#1B1E2B', buttonText: '#FFFFFF', scrim: '#FFFFFF' }
    : { text: '#FFFFFF', soft: '#F2F3F5', button: '#FFFFFF', buttonText: '#1B1E2B', scrim: '#0E1018' };

export const brandFont = (t: BrandText) => (t.type === 'serif' ? '"Young Serif", Georgia, serif' : '"Instrument Sans Variable", system-ui, sans-serif');
