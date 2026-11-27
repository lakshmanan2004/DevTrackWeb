import React from 'react';
import { ClockIcon } from 'lucide-react';
import { ProgressBar } from '../ui/ProgressBar';

interface ActiveTimerCardProps {
  onLog?: () => void;
  activeMinutes: number;
  firstSeen: string | null;
  missed: number;
}

const WORKDAY_MINUTES = 480;

export function ActiveTimerCard({ activeMinutes, firstSeen, missed }: ActiveTimerCardProps) {
  const pct = Math.min(100, Math.round((activeMinutes / WORKDAY_MINUTES) * 100));
  const h = Math.floor(activeMinutes / 60);
  const m = activeMinutes % 60;

  return (
    <section
      aria-label="Active session timer"
      className="glass-card relative overflow-hidden rounded-2xl sm:rounded-3xl p-4 sm:p-6 lg:p-7 shadow-glass"
    >
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 sm:gap-y-6">
        <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
          <div className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl bg-brand/10 border border-brand/20 shadow-xs text-brand shrink-0">
            <ClockIcon className="h-6 w-6 sm:h-7 sm:w-7" />
          </div>
          <div>
            <p className="font-mono text-3xl sm:text-5xl font-extrabold tracking-tight text-navy dark:text-white">
              {String(h).padStart(2, '0')}:{String(m).padStart(2, '0')}
            </p>
            <p className="mt-0.5 sm:mt-1 text-[11px] sm:text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Active Time
            </p>
          </div>
        </div>

        <div className="w-full sm:min-w-[240px] sm:flex-1 max-w-xl">
          <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
            <span className="tracking-wide uppercase text-[11px] text-slate-500">Workday Target Progress</span>
            <span className="tabular-nums font-mono text-brand font-bold">{pct}%</span>
          </div>
          <div className="mt-2">
            <ProgressBar value={pct} height="md" label="Workday progress" />
          </div>
          <p className="mt-1.5 sm:mt-2 text-xs font-medium text-slate-500">
            {h}h {String(m).padStart(2, '0')}m tracked of 8h standard workday
          </p>
        </div>

        <div className="flex items-center w-full sm:w-auto">
          <dl className="grid grid-cols-2 sm:flex w-full sm:w-auto items-center gap-2.5 sm:gap-6 text-xs">
            <div className="glass-subcard hover-tile px-3.5 py-2 sm:px-4 sm:py-2.5">
              <dt className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-slate-500">First Seen</dt>
              <dd className="mt-0.5 font-mono font-bold text-navy dark:text-white text-sm">{firstSeen || '—'}</dd>
            </div>
            <div className="glass-subcard hover-tile px-3.5 py-2 sm:px-4 sm:py-2.5">
              <dt className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-slate-500">Missed Slots</dt>
              <dd className={`mt-0.5 font-mono font-bold text-sm ${missed ? 'text-rose-600' : 'text-emerald-600'}`}>
                {missed}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
