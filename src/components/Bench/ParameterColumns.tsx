import { CONTROL_BY_KEY, GROUPS, STYLES } from '../../engine/types';
import { useGradientStore } from '../../store/useGradientStore';
import { Heading } from '../ui';
import { NeedleSlider } from './NeedleSlider';
import { track } from '../../telemetry/analytics';

export function ParameterColumns() {
  const style = useGradientStore((s) => s.params.style);
  const setParam = useGradientStore((s) => s.setParam);
  const textSafe = useGradientStore((s) => s.params.textSafe !== false);
  return (
    <div className="grid gap-x-8 gap-y-6 sm:grid-cols-3 dock:grid-cols-1!">
      {GROUPS.map((g) => (
        <section key={g.id} aria-labelledby={`group-${g.id}`}>
          <div className="flex min-h-7 items-center justify-between gap-2">
            <Heading id={`group-${g.id}`}>{g.label}</Heading>
            {/* The style changes which shape settings exist, so it lives with them */}
            {g.id === 'shape' && (
              <select
                aria-label="Visual style"
                value={style}
                onChange={(e) => {
                  setParam('style', e.target.value as typeof style);
                  track('Style chosen', { style: e.target.value });
                }}
                className="style-select rounded-md bg-graphite/[0.07] py-1 pr-7 pl-2.5 text-[13px] font-medium text-graphite outline-none hover:bg-graphite/[0.11] focus-visible:ring-2 focus-visible:ring-signal"
              >
                {STYLES.filter((o) => !o.hidden || o.id === style).map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            )}
            {/* Keeps the art light enough that dark text passes WCAG AA anywhere on it */}
            {g.id === 'light' && (
              <button
                type="button"
                role="switch"
                aria-checked={textSafe}
                onClick={() => setParam('textSafe', !textSafe)}
                title="Lift anything too dark so dark text passes WCAG AA anywhere on the art"
                className="flex items-center gap-1.5 rounded-md py-1 pr-0.5 pl-1.5 text-[13px] text-mid hover:text-graphite focus-visible:ring-2 focus-visible:ring-signal focus-visible:outline-none"
              >
                Black text safe
                <span aria-hidden="true" className={`relative h-4 w-7 rounded-full transition-colors ${textSafe ? 'bg-graphite' : 'bg-graphite/20'}`}>
                  <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white shadow-sm transition-[left] ${textSafe ? 'left-[14px]' : 'left-0.5'}`} />
                </span>
              </button>
            )}
          </div>
          <div className="mt-2.5 space-y-3">
            {g.keys[style].map((k) => (
              <NeedleSlider key={k} def={CONTROL_BY_KEY[k]} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
