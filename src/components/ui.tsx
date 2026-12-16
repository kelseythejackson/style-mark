import { useState, type ButtonHTMLAttributes, type ReactNode, type Ref } from 'react';
import { isHex } from '../engine/types';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'quiet' | 'text'; ref?: Ref<HTMLButtonElement> };

const VARIANTS = {
  primary: 'bg-graphite text-white hover:bg-black px-4 py-2',
  quiet: 'bg-plate text-graphite ring-1 ring-hair hover:bg-white px-3 py-1.5',
  text: 'text-graphite hover:text-signal px-0 py-0',
};

export function Button({ variant = 'quiet', className = '', ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg text-[13px] font-medium whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-40 ${VARIANTS[variant]} ${className}`}
      {...rest}
    />
  );
}

/** Segmented control: one choice of a few, shown as pressed buttons. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  glass = false,
  compact = false,
}: {
  label: string;
  options: readonly { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  /** On glass: a translucent track instead of the solid bench grey. */
  glass?: boolean;
  compact?: boolean;
}) {
  return (
    <div role="group" aria-label={label} className={`flex rounded-lg p-[3px] ${glass ? 'bg-graphite/[0.07]' : 'bg-seg'}`}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={`rounded-md text-[13px] transition-colors ${compact ? 'px-2 py-0.5' : 'px-3 py-1.5'} ${
            value === o.id ? 'bg-white font-medium text-graphite shadow-[0_1px_2px_rgb(0_0_0/0.06)]' : 'text-mid hover:text-graphite'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Hex text field that keeps a draft while typing and commits valid values on Enter or blur. */
export function HexField({ value, onCommit, label, className = '' }: { value: string; onCommit: (hex: string) => void; label: string; className?: string }) {
  const [draft, setDraft] = useState(value);
  const [synced, setSynced] = useState(value);
  if (value !== synced) {
    setSynced(value);
    setDraft(value);
  }
  const commit = () => {
    const v = (draft.startsWith('#') ? draft : `#${draft}`).toLowerCase();
    if (isHex(v)) onCommit(v);
    else setDraft(value);
  };
  return (
    <input
      value={draft.toUpperCase()}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && commit()}
      aria-label={label}
      spellCheck={false}
      maxLength={7}
      className={`rounded bg-transparent text-[12px] font-medium outline-none hover:bg-plate focus:bg-plate focus:ring-2 focus:ring-signal ${className}`}
    />
  );
}

export function Heading({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2 id={id} className="text-[15px] font-semibold">
      {children}
    </h2>
  );
}
