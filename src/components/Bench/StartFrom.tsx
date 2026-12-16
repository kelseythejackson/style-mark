import { useMemo, useState } from 'react';
import { thumbnailFor } from '../../engine/thumbnail';
import { STARTERS, type GradientParams } from '../../engine/types';
import { useGradientStore } from '../../store/useGradientStore';
import { Button, Heading } from '../ui';
import { track } from '../../telemetry/analytics';

function PresetChip({ name, params, current, onLoad, onDelete }: { name: string; params: GradientParams; current: boolean; onLoad: () => void; onDelete?: () => void }) {
  const bg = useMemo(() => thumbnailFor(params), [params]);
  return (
    <div className={`flex shrink-0 items-center rounded-lg ${current ? 'bg-plate ring-1 ring-graphite/15' : 'hover:bg-plate/70'}`}>
      <button type="button" onClick={onLoad} aria-current={current || undefined} className="flex items-center gap-2 rounded-lg py-1 pr-3 pl-1 text-[13px]">
        <span aria-hidden="true" className="h-[30px] w-12 rounded" style={{ background: bg }} />
        <span className={`whitespace-nowrap ${current ? 'font-medium' : 'text-mid'}`}>{name}</span>
      </button>
      {onDelete && (
        <button type="button" aria-label={`Delete ${name}`} title={`Delete ${name}`} onClick={onDelete} className="mr-1 -ml-2 grid h-6 w-6 place-items-center rounded text-mid hover:text-graphite">
          ×
        </button>
      )}
    </div>
  );
}

/** Built-in starting points, then your saved looks. */
export function StartFrom() {
  const presets = useGradientStore((s) => s.presets);
  const { setParams, savePreset, deletePreset } = useGradientStore();
  const [current, setCurrent] = useState<string | null>(null);
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState('');
  const [status, setStatus] = useState('');

  const load = (id: string, p: GradientParams, label: string, saved = false) => {
    setParams({ ...p, colors: [...p.colors] });
    // A saved look's name is the user's own text, so it is reported only as "saved"
    track('Look loaded', { look: saved ? 'saved' : label });
    setCurrent(id);
    setStatus(`Loaded ${label}.`);
  };

  return (
    <section aria-labelledby="start-h">
      <div className="flex items-baseline justify-between">
        <Heading id="start-h">Start from</Heading>
        {!naming && (
          <button type="button" onClick={() => setNaming(true)} className="text-[13px] font-medium text-signal hover:underline">
            Save this look
          </button>
        )}
      </div>

      {naming && (
        <form
          className="mt-2 flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const label = name.trim() || `Look ${presets.length + 1}`;
            savePreset(label);
            track('Look saved');
            setName('');
            setNaming(false);
            setStatus(`Saved ${label}.`);
          }}
        >
          <label htmlFor="look-name" className="sr-only">
            Name for this look
          </label>
          <input
            id="look-name"
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && setNaming(false)}
            placeholder="Name this look"
            className="min-w-0 flex-1 rounded-lg bg-plate px-3 py-1.5 text-[13px] ring-1 ring-hair outline-none placeholder:text-mid focus:ring-2 focus:ring-signal"
          />
          <Button variant="primary" type="submit" className="!py-1.5">
            Save
          </Button>
          <Button variant="text" onClick={() => setNaming(false)}>
            Cancel
          </Button>
        </form>
      )}

      <ul className="looks-row -mx-1 mt-2 flex gap-1.5 overflow-x-auto px-1 py-1" aria-label="Looks">
        {STARTERS.filter((s) => !s.hidden).map((s) => (
          <li key={s.name}>
            <PresetChip name={s.name} params={s.params} current={current === s.name} onLoad={() => load(s.name, s.params, s.name)} />
          </li>
        ))}
        {presets.map((p) => (
          <li key={p.id}>
            <PresetChip
              name={p.name}
              params={p.params}
              current={current === p.id}
              onLoad={() => load(p.id, p.params, p.name, true)}
              onDelete={() => {
                deletePreset(p.id);
                setStatus(`Deleted ${p.name}.`);
              }}
            />
          </li>
        ))}
      </ul>
      <p role="status" aria-live="polite" className="sr-only">
        {status}
      </p>
    </section>
  );
}
