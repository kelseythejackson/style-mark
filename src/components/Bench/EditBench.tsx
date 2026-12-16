import { forwardRef } from 'react';
import { ParameterColumns } from './ParameterColumns';
import { SpectrumRail } from './SpectrumRail';
import { StartFrom } from './StartFrom';

/** Edit view: the optical bench on glass, floating over the live art. */
export const EditBench = forwardRef<HTMLElement>(function EditBench(_, ref) {
  return (
    <section
      ref={ref}
      aria-label="Edit the look"
      data-bench
      // As tall as its controls; only a short screen caps it and lets it scroll
      style={{ maxHeight: 'var(--bench-max)' }}
      className="glass absolute inset-x-3 bottom-3 z-20 overflow-y-auto rounded-2xl px-5 pt-4 pb-5 sm:inset-x-4 sm:bottom-4 sm:px-6 dock:top-[var(--bench-top)]! dock:right-3! dock:bottom-3! dock:left-auto! dock:h-auto! dock:max-h-none! dock:w-[var(--bench-w)]! dock:px-5!"
    >
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,560px)_minmax(0,1fr)] lg:gap-12 dock:grid-cols-[minmax(0,1fr)]! dock:gap-6!">
        <div className="min-w-0 space-y-4">
          <SpectrumRail />
          <StartFrom />
        </div>
        <ParameterColumns />
      </div>
    </section>
  );
});
