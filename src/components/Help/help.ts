import { create } from 'zustand';
import { reducedMotion } from '../../engine/motion';
import { useGradientStore } from '../../store/useGradientStore';
import { track } from '../../telemetry/analytics';

export const useHelp = create<{ open: boolean; setOpen: (open: boolean) => void }>()((set) => ({
  open: false,
  setOpen: (open) =>
    set((s) => {
      if (open && !s.open) track('Help opened');
      return { open };
    }),
}));

/** "?" opens and closes Help, except while typing. Call once from the app root. */
export function handleHelpKey(e: KeyboardEvent) {
  const el = document.activeElement;
  const typing = el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && el.type === 'text') || (el instanceof HTMLElement && el.isContentEditable);
  if (e.key !== '?' || typing || e.metaKey || e.ctrlKey || e.altKey) return;
  e.preventDefault();
  useHelp.getState().setOpen(!useHelp.getState().open);
}

const VIEW_KEYS = { '1': 'edit', '2': 'context', '3': 'outputs' } as const;

/**
 * Space plays or pauses, S shuffles, 1/2/3 switch views. Not while typing, not while the start
 * screen is open (it has its own number keys), and Space is left to any focused control it would press.
 */
export function handleAppKey(e: KeyboardEvent) {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
  const el = document.activeElement;
  const typing = el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement || (el instanceof HTMLInputElement && el.type !== 'range') || (el instanceof HTMLElement && el.isContentEditable);
  const store = useGradientStore.getState();
  if (typing || store.startOpen) return;
  if (e.key === ' ') {
    if (el instanceof HTMLElement && el !== document.body && el.closest('button, a, input, summary, [tabindex]:not([tabindex="-1"])')) return;
    if (reducedMotion) return;
    store.togglePlaying();
  } else if (e.key === 's' || e.key === 'S') {
    if (e.shiftKey) return;
    store.randomizeSeed();
  } else if (e.key in VIEW_KEYS) {
    store.setView(VIEW_KEYS[e.key as keyof typeof VIEW_KEYS]);
  } else return;
  e.preventDefault();
}
