import React, { useEffect, useState } from 'react';
import { CalendarClockIcon } from 'lucide-react';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatClockParts(d: Date) {
  const ap = d.getHours() >= 12 ? 'PM' : 'AM';
  let h = d.getHours() % 12;
  if (h === 0) h = 12;
  const time = `${h}:${String(d.getMinutes()).padStart(2, '0')} ${ap}`;
  const date = `${DAYS[d.getDay()].slice(0, 3)} ${MONTHS[d.getMonth()]} ${d.getDate()} ${d.getFullYear()}`;
  return { date, time };
}

// Live client clock — ticks every second with responsive layout for mobile
export const HeaderClock = React.memo(function HeaderClock() {
  const [clock, setClock] = useState(() => formatClockParts(new Date()));

  useEffect(() => {
    const id = setInterval(() => setClock(formatClockParts(new Date())), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <span className="glass-surface inline-flex items-center gap-1.5 rounded-xl border border-white/60 dark:border-white/10 px-2.5 sm:px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 shadow-2xs">
      <CalendarClockIcon className="h-3.5 w-3.5 text-brand dark:text-blue-400 shrink-0" aria-hidden="true" />
      <span className="hidden sm:inline font-semibold text-slate-500 dark:text-slate-400">{clock.date} · </span>
      <span className="font-bold tabular-nums">{clock.time}</span>
    </span>
  );
});
