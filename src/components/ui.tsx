import { useEffect, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode, type Ref } from 'react';
import { parseColor } from '../engine/color';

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
  options: readonly { id: T; label: string; title?: string }[];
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
          title={o.title}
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

/**
 * Color text field. Keeps a draft while typing and commits on Enter or blur.
 * Accepts #RRGGBB, #RGB, rgb(), hsl() and CSS names (see parseColor), and shows them as hex.
 * A draft it can't read is kept, not thrown away: the field is marked invalid and reports it
 * through `onInvalid` so the parent can say what is wrong. Escape goes back to the last good value.
 */
export function HexField({
  value,
  onCommit,
  label,
  className = '',
  errorId,
  onInvalid,
}: {
  value: string;
  onCommit: (hex: string) => void;
  label: string;
  className?: string;
  /** id of the element that explains the error, linked with aria-describedby while invalid. */
  errorId?: string;
  onInvalid?: (invalid: boolean) => void;
}) {
  const [draft, setDraft] = useState(value);
  const [synced, setSynced] = useState(value);
  const [invalid, setInvalid] = useState(false);
  // A new value from elsewhere (color picker, undo, a loaded look) replaces any draft, valid or not.
  if (value !== synced) {
    setSynced(value);
    setDraft(value);
    setInvalid(false);
  }
  // Tell the parent when validity changes, and clear it if this field goes away while invalid.
  const report = useRef(onInvalid);
  useLayoutEffect(() => {
    report.current = onInvalid;
  });
  useEffect(() => {
    report.current?.(invalid);
    return () => {
      if (invalid) report.current?.(false);
    };
  }, [invalid]);

  const commit = () => {
    const v = parseColor(draft);
    if (v) {
      setInvalid(false);
      setDraft(v);
      if (v !== value) onCommit(v);
    } else setInvalid(true);
  };
  const revert = () => {
    setDraft(value);
    setInvalid(false);
  };
  return (
    <input
      value={/^#?[0-9a-f]*$/i.test(draft) ? draft.toUpperCase() : draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') commit();
        else if (e.key === 'Escape') revert();
      }}
      aria-label={label}
      aria-invalid={invalid || undefined}
      aria-describedby={invalid ? errorId : undefined}
      spellCheck={false}
      autoComplete="off"
      maxLength={40}
      className={`rounded text-[12px] font-medium outline-none focus:ring-2 ${
        invalid ? 'bg-white text-error ring-[1.5px] ring-error focus:ring-error' : 'bg-transparent hover:bg-plate focus:bg-plate focus:ring-signal'
      } ${className}`}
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
