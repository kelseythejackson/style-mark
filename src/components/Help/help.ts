import { create } from 'zustand';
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
