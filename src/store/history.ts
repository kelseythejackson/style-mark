import { create } from 'zustand';
import type { GradientParams } from '../engine/types';
import { useGradientStore } from './useGradientStore';
import { track } from '../telemetry/analytics';

/**
 * Undo and redo for the look (colors, shape, light, motion, seed). Changes that arrive in a
 * quick burst, such as a slider drag or a held arrow key, are one step: only the state from
 * before the burst is recorded. Kept in memory only, so a reload starts a fresh history.
 */
const LIMIT = 100;
const BURST_MS = 500;

type History = {
  past: GradientParams[];
  future: GradientParams[];
  undo: () => void;
  redo: () => void;
};

let applying = false;
let lastChange = 0;

const apply = (params: GradientParams) => {
  applying = true;
  useGradientStore.getState().setParams(params);
  applying = false;
};

export const useHistory = create<History>()((set, get) => ({
  past: [],
  future: [],
  undo: () => {
    const { past, future } = get();
    const prev = past.at(-1);
    if (!prev) return;
    track('Undo');
    const current = useGradientStore.getState().params;
    set({ past: past.slice(0, -1), future: [current, ...future] });
    lastChange = 0; // the next edit after an undo is always its own step
    apply(prev);
  },
  redo: () => {
    const { past, future } = get();
    const next = future[0];
    if (!next) return;
    const current = useGradientStore.getState().params;
    set({ past: [...past, current].slice(-LIMIT), future: future.slice(1) });
    lastChange = 0;
    apply(next);
  },
}));

useGradientStore.subscribe((state, prevState) => {
  if (applying || state.params === prevState.params) return;
  const now = performance.now();
  if (now - lastChange > BURST_MS) {
    useHistory.setState((h) => ({ past: [...h.past, prevState.params].slice(-LIMIT), future: [] }));
  } else if (useHistory.getState().future.length) {
    useHistory.setState({ future: [] });
  }
  lastChange = now;
});

/** True when the key press belongs to a text field, which has its own undo. */
const isTextEntry = (el: Element | null) =>
  el instanceof HTMLTextAreaElement ||
  (el instanceof HTMLElement && el.isContentEditable) ||
  (el instanceof HTMLInputElement && !['range', 'color', 'checkbox', 'radio', 'button', 'submit'].includes(el.type));

/** ⌘Z / Ctrl+Z undoes, ⇧⌘Z / Ctrl+Shift+Z / Ctrl+Y redoes. Call once from the app root. */
export function handleHistoryKey(e: KeyboardEvent) {
  if (!(e.metaKey || e.ctrlKey) || e.altKey || isTextEntry(document.activeElement)) return;
  const key = e.key.toLowerCase();
  if (key === 'z' && !e.shiftKey) useHistory.getState().undo();
  else if ((key === 'z' && e.shiftKey) || (key === 'y' && e.ctrlKey && !e.metaKey)) useHistory.getState().redo();
  else return;
  e.preventDefault();
}
