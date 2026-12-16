import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { randomHex } from '../engine/color';
import {
  ASPECTS,
  DEFAULT_PARAMS,
  DEFAULT_TEXT,
  MAX_COLORS,
  MIN_COLORS,
  PLACEMENTS,
  sanitizeParams,
  sanitizeText,
  type AspectId,
  type BrandText,
  type GradientParams,
  type PlacementId,
} from '../engine/types';

export type View = 'edit' | 'context' | 'outputs';

export type Preset = { id: string; name: string; params: GradientParams; createdAt: number };

type State = {
  params: GradientParams;
  playing: boolean;
  aspect: AspectId;
  presets: Preset[];
  /** Which glass is on the stage. */
  view: View;
  /** Art only: every panel hidden. */
  benchHidden: boolean;
  placement: PlacementId;
  text: BrandText;
  /** The brand-cues start screen is showing. */
  startOpen: boolean;
  /** The start screen has been shown and closed once; it does not open by itself after that. */
  startSeen: boolean;
  openStart: () => void;
  closeStart: () => void;
  setView: (view: View) => void;
  setBenchHidden: (hidden: boolean) => void;
  setPlacement: (placement: PlacementId) => void;
  setText: (patch: Partial<BrandText>) => void;
  setParam: <K extends keyof GradientParams>(key: K, value: GradientParams[K]) => void;
  setParams: (params: GradientParams) => void;
  setColor: (index: number, hex: string) => void;
  addColor: () => void;
  removeColor: (index: number) => void;
  moveColor: (index: number, dir: -1 | 1) => void;
  randomizeSeed: () => void;
  togglePlaying: () => void;
  setAspect: (aspect: AspectId) => void;
  savePreset: (name: string) => void;
  deletePreset: (id: string) => void;
};

type Persisted = Pick<State, 'params' | 'presets' | 'aspect' | 'placement' | 'text' | 'startSeen'>;

const withColors =(s: State, colors: string[]) => ({ params: { ...s.params, colors } });

export const useGradientStore = create<State>()(
  persist(
    (set) => ({
      params: DEFAULT_PARAMS,
      playing: true,
      aspect: '16:9',
      presets: [],
      view: 'edit',
      benchHidden: false,
      placement: 'hero',
      text: DEFAULT_TEXT,
      startOpen: false,
      startSeen: false,

      openStart: () => set({ startOpen: true, view: 'edit', benchHidden: false }),
      closeStart: () => set({ startOpen: false, startSeen: true }),
      // Going to another view or hiding the panels leaves the start screen
      setView: (view) => set((s) => ({ view, benchHidden: false, startOpen: false, startSeen: s.startSeen || s.startOpen })),
      setBenchHidden: (benchHidden) => set((s) => ({ benchHidden, startOpen: false, startSeen: s.startSeen || s.startOpen })),
      setPlacement: (placement) => set({ placement }),
      setText: (patch) => set((s) => ({ text: { ...s.text, ...patch } })),
      setParam: (key, value) => set((s) => ({ params: { ...s.params, [key]: value } })),
      setParams: (params) => set({ params }),
      setColor: (i, hex) => set((s) => withColors(s, s.params.colors.map((c, j) => (j === i ? hex : c)))),
      addColor: () =>
        set((s) => (s.params.colors.length >= MAX_COLORS ? s : withColors(s, [...s.params.colors, randomHex()]))),
      removeColor: (i) =>
        set((s) => (s.params.colors.length <= MIN_COLORS ? s : withColors(s, s.params.colors.filter((_, j) => j !== i)))),
      moveColor: (i, dir) =>
        set((s) => {
          const j = i + dir;
          const c = [...s.params.colors];
          if (j < 0 || j >= c.length) return s;
          [c[i], c[j]] = [c[j], c[i]];
          return withColors(s, c);
        }),
      randomizeSeed: () => set((s) => ({ params: { ...s.params, seed: Math.floor(Math.random() * 10000) } })),
      togglePlaying: () => set((s) => ({ playing: !s.playing })),
      setAspect: (aspect) => set({ aspect }),
      savePreset: (name) =>
        set((s) => ({
          presets: [
            {
              id: crypto.randomUUID(),
              name: name.trim() || `Preset ${s.presets.length + 1}`,
              params: s.params,
              createdAt: Date.now(),
            },
            ...s.presets,
          ],
        })),
      deletePreset: (id) => set((s) => ({ presets: s.presets.filter((p) => p.id !== id) })),
    }),
    {
      name: 'brand-gradient',
      version: 2,
      // v1 only had the mesh style: keep old presets looking the same, and start the canvas on the new default.
      migrate: (persisted, version) => {
        const p = (persisted ?? {}) as Persisted;
        if (version < 2) {
          return {
            ...p,
            params: DEFAULT_PARAMS,
            presets: (p.presets ?? []).map((x) => ({ ...x, params: { ...x.params, style: 'mesh' as const } })),
          };
        }
        return p; // merge() below validates every field
      },
      partialize: (s) => ({ params: s.params, presets: s.presets, aspect: s.aspect, placement: s.placement, text: s.text, startSeen: s.startSeen }),
      // localStorage is user-editable: validate everything on the way in.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<State>;
        return {
          ...current,
          aspect: ASPECTS.some((a) => a.id === p.aspect) ? (p.aspect as AspectId) : current.aspect,
          params: p.params ? sanitizeParams(p.params) : current.params,
          placement: PLACEMENTS.some((x) => x.id === p.placement) ? (p.placement as PlacementId) : current.placement,
          text: p.text ? sanitizeText(p.text) : current.text,
          // Saved state from before the start screen existed means a returning user: don't show it to them
          startSeen: p.startSeen === true || (p.startSeen === undefined && p.params !== undefined),
          presets: Array.isArray(p.presets)
            ? p.presets
                .filter((x) => x && typeof x.id === 'string')
                .map((x) => ({ ...x, name: String(x.name), params: sanitizeParams(x.params) }))
            : [],
        };
      },
    },
  ),
);
