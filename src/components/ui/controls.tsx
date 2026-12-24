import { ReactNode, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import type { ShellVisibilityMode } from '../../store/useVanStore';

export const VISIBILITY_MODES: { id: ShellVisibilityMode; label: string }[] = [
  { id: 'solid', label: 'Solid' },
  { id: 'xray', label: 'X-Ray' },
  { id: 'hidden', label: 'Hide' },
];

export function CollapsibleSection({
  title,
  icon,
  badge,
  defaultOpen = true,
  action,
  children,
}: {
  title: string;
  icon?: ReactNode;
  badge?: ReactNode;
  defaultOpen?: boolean;
  action?: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="overflow-hidden rounded-lg border border-slate-800/80 bg-slate-950/35">
      <div className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 hover:bg-slate-800/40">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
        >
          {open ? (
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-500" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-500" />
          )}
          {icon && <span className="shrink-0 text-slate-400">{icon}</span>}
          <span className="truncate text-[10px] font-semibold uppercase tracking-wider text-slate-300">
            {title}
          </span>
        </button>
        <div className="flex shrink-0 items-center gap-1.5">
          {badge}
          {action}
        </div>
      </div>
      {open && (
        <div className="space-y-2 border-t border-slate-800/60 px-2.5 py-2">
          {children}
        </div>
      )}
    </section>
  );
}

export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  accent = 'sky',
}: {
  label?: string;
  options: { id: T; label: string; swatch?: string; title?: string }[];
  value: T;
  onChange: (val: T) => void;
  accent?: 'sky' | 'amber';
}) {
  const activeClass =
    accent === 'amber'
      ? 'bg-amber-400 text-slate-950 shadow-sm'
      : 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-500/35';

  return (
    <div className="space-y-1">
      {label && <div className="text-[11px] text-slate-300">{label}</div>}
      <div
        className="grid gap-0.5 rounded-lg bg-slate-950/70 p-0.5 ring-1 ring-slate-800"
        style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      >
        {options.map((opt) => {
          const active = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              title={opt.title}
              aria-pressed={active}
              onClick={() => onChange(opt.id)}
              className={`flex items-center justify-center gap-1 rounded-md px-1 py-1 text-[10px] font-medium transition-colors ${
                active
                  ? activeClass
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
              }`}
            >
              {opt.swatch && (
                <span
                  className="h-2 w-2 shrink-0 rounded-full ring-1 ring-white/25"
                  style={{ backgroundColor: opt.swatch }}
                />
              )}
              <span className="truncate">{opt.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function TriStateRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: ShellVisibilityMode;
  onChange: (mode: ShellVisibilityMode) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-md bg-slate-950/50 px-2 py-1">
      <span className="truncate text-[11px] text-slate-300">{label}</span>
      <div className="flex shrink-0 rounded-md bg-slate-900 p-0.5 ring-1 ring-slate-800">
        {VISIBILITY_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            aria-pressed={value === m.id}
            onClick={() => onChange(m.id)}
            className={`rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
              value === m.id
                ? 'bg-sky-500/20 text-sky-300'
                : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function SwatchGrid<T extends string>({
  label,
  options,
  value,
  onChange,
  columns = 2,
}: {
  label?: string;
  options: { id: T; label: string; color: string; title?: string }[];
  value: T;
  onChange: (val: T) => void;
  columns?: 2 | 3;
}) {
  return (
    <div className="space-y-1">
      {label && <div className="text-[11px] text-slate-300">{label}</div>}
      <div
        className={`grid gap-1 rounded-lg bg-slate-950/70 p-0.5 ring-1 ring-slate-800 ${
          columns === 3 ? 'grid-cols-3' : 'grid-cols-2'
        }`}
      >
        {options.map((opt) => {
          const active = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              title={opt.title}
              aria-pressed={active}
              onClick={() => onChange(opt.id)}
              className={`flex items-center justify-center gap-1.5 rounded-md px-1.5 py-1 text-[10px] font-medium transition-colors ${
                active
                  ? 'bg-sky-500/20 text-sky-200 ring-1 ring-sky-500/40'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
              }`}
            >
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-white/25"
                style={{ backgroundColor: opt.color }}
              />
              <span className="truncate">{opt.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ToggleChip({
  label,
  active,
  onClick,
  accent = 'sky',
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  accent?: 'sky' | 'amber';
}) {
  const activeClass =
    accent === 'amber'
      ? 'bg-amber-500/20 text-amber-200 ring-amber-400/40'
      : 'bg-sky-500/20 text-sky-300 ring-sky-500/40';

  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-md px-2 py-1 text-[10px] font-medium ring-1 transition-colors ${
        active
          ? activeClass
          : 'bg-slate-900/60 text-slate-500 ring-slate-800 hover:text-slate-300'
      }`}
    >
      {label}
    </button>
  );
}
