import type { CSSProperties } from 'react';
import { DEFAULT_PARAMS, type ControlDef } from '../../engine/types';
import { useGradientStore } from '../../store/useGradientStore';

/** A measured setting: label, value, and a hairline track with a needle. Double-click resets it. */
export function NeedleSlider({ def }: { def: ControlDef }) {
  const value = useGradientStore((s) => s.params[def.key]);
  const setParam = useGradientStore((s) => s.setParam);
  const id = `ctl-${def.key}`;
  const text = def.format(value);
  const p = ((value - def.min) / (def.max - def.min)) * 100;
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between text-[13px]">
        <label htmlFor={id}>{def.label}</label>
        <output htmlFor={id} className="font-medium">
          {text}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={def.min}
        max={def.max}
        step={def.step}
        value={value}
        aria-valuetext={text}
        onChange={(e) => setParam(def.key, Number(e.target.value))}
        onDoubleClick={() => setParam(def.key, DEFAULT_PARAMS[def.key])}
        title="Double-click to reset"
        className="needle-range"
        style={{ '--p': `${p}%` } as CSSProperties}
      />
    </div>
  );
}
