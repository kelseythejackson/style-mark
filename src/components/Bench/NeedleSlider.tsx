import type { CSSProperties } from 'react';
import { DEFAULT_PARAMS, type ControlDef } from '../../engine/types';
import { useGradientStore } from '../../store/useGradientStore';
import { hintFor } from './hints';

/**
 * A measured setting: label, value, and a hairline track with a needle. Double-click resets it.
 * What the setting does shows above it when the label is hovered or the slider has keyboard focus.
 */
export function NeedleSlider({ def }: { def: ControlDef }) {
  const value = useGradientStore((s) => s.params[def.key]);
  const style = useGradientStore((s) => s.params.style);
  const hint = hintFor(def.key, style);
  const setParam = useGradientStore((s) => s.setParam);
  const id = `ctl-${def.key}`;
  const text = def.format(value);
  const p = ((value - def.min) / (def.max - def.min)) * 100;
  return (
    <div className="group relative">
      {hint && (
        <span
          id={`${id}-hint`}
          className="pointer-events-none absolute bottom-full left-0 z-10 mb-1 max-w-[260px] rounded-md bg-graphite px-2 py-1 text-[12px] leading-[16px] text-white opacity-0 shadow-sm transition-opacity group-has-[input:focus-visible]:opacity-100 group-has-[label:hover]:opacity-100 group-has-[label:hover]:delay-300"
        >
          {hint}
        </span>
      )}
      <div className="mb-1 flex items-baseline justify-between text-[13px]">
        <label htmlFor={id} className={hint ? 'cursor-help underline decoration-graphite/25 decoration-dotted underline-offset-[3px]' : undefined}>
          {def.label}
        </label>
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
        aria-describedby={hint ? `${id}-hint` : undefined}
        onChange={(e) => setParam(def.key, Number(e.target.value))}
        onDoubleClick={() => setParam(def.key, DEFAULT_PARAMS[def.key])}
        title="Double-click to reset"
        className="needle-range"
        style={{ '--p': `${p}%` } as CSSProperties}
      />
    </div>
  );
}
