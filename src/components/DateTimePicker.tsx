import { useState, useRef, useEffect } from 'react';
import { format, addDays, startOfDay } from 'date-fns';
import { ChevronUp, ChevronDown, Calendar, Clock } from 'lucide-react';

interface Props {
  value: Date;
  onChange: (date: Date) => void;
  label?: string;
  minDate?: Date;
}

const HOURS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const MINUTE_QUICK = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

function sameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export default function DateTimePicker({ value, onChange, label, minDate }: Props) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'date' | 'time'>('date');
  const ref = useRef<HTMLDivElement>(null);

  // Derived display values
  const hour12 = value.getHours() % 12 || 12;
  const minute = value.getMinutes();
  const ampm = value.getHours() < 12 ? 'AM' : 'PM';

  // Local string state for the minute input so the user can freely edit
  // (e.g. clear "3" → "" → type "5") without being overridden by the
  // controlled value on every keystroke.
  const [minuteStr, setMinuteStr] = useState(String(minute).padStart(2, '0'));

  // Keep minuteStr in sync when minute changes via stepper or quick-pick
  useEffect(() => {
    setMinuteStr(String(minute).padStart(2, '0'));
  }, [minute]);

  // Quick date options
  const today = startOfDay(new Date());
  const quickDates = [
    { label: 'Today', date: today },
    { label: 'Tomorrow', date: addDays(today, 1) },
    { label: format(addDays(today, 2), 'EEE'), date: addDays(today, 2) },
    { label: format(addDays(today, 3), 'EEE'), date: addDays(today, 3) },
    { label: format(addDays(today, 4), 'EEE'), date: addDays(today, 4) },
    { label: format(addDays(today, 5), 'EEE'), date: addDays(today, 5) },
    { label: format(addDays(today, 6), 'EEE'), date: addDays(today, 6) },
  ];

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    function handle(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [open]);

  function setDate(day: Date) {
    const next = new Date(value);
    next.setFullYear(day.getFullYear(), day.getMonth(), day.getDate());
    onChange(next);
    setTab('time'); // auto-advance to time after picking date
  }

  function setHour(h: number) {
    const next = new Date(value);
    const hour24 = ampm === 'AM' ? (h === 12 ? 0 : h) : (h === 12 ? 12 : h + 12);
    next.setHours(hour24, next.getMinutes());
    onChange(next);
  }

  function setMinute(m: number) {
    const next = new Date(value);
    next.setMinutes(m);
    onChange(next);
  }

  function toggleAmPm() {
    const next = new Date(value);
    const h = next.getHours();
    next.setHours(h < 12 ? h + 12 : h - 12);
    onChange(next);
  }

  const displayDate = sameDay(value, today)
    ? 'Today'
    : sameDay(value, addDays(today, 1))
    ? 'Tomorrow'
    : format(value, 'MMM d');

  const displayTime = `${hour12}:${String(minute).padStart(2, '0')} ${ampm}`;

  return (
    <div className="relative" ref={ref}>
      {label && (
        <p className="text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wide flex items-center gap-1">
          <Clock size={11} />
          {label}
        </p>
      )}

      {/* Trigger button */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`w-full flex items-center gap-2 bg-bg-elevated border rounded-xl px-3 py-2.5 text-sm transition-all text-left ${
          open
            ? 'border-violet-500/60 ring-1 ring-violet-500/30'
            : 'border-white/10 hover:border-white/20'
        }`}
      >
        <Calendar size={14} className="text-slate-500 shrink-0" />
        <span className="text-slate-300 font-medium">{displayDate}</span>
        <span className="text-slate-500">·</span>
        <Clock size={14} className="text-slate-500 shrink-0" />
        <span className="text-white font-semibold">{displayTime}</span>
      </button>

      {/* Dropdown panel */}
      {open && (
        <div className="absolute z-50 top-full mt-2 left-0 right-0 bg-bg-card border border-white/10 rounded-2xl shadow-2xl overflow-hidden animate-fade-in">
          {/* Tab bar */}
          <div className="flex border-b border-white/5">
            <button
              type="button"
              onClick={() => setTab('date')}
              className={`flex-1 py-2.5 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                tab === 'date'
                  ? 'text-violet-400 border-b-2 border-violet-500'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              <Calendar size={12} />
              Date — {displayDate}
            </button>
            <button
              type="button"
              onClick={() => setTab('time')}
              className={`flex-1 py-2.5 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                tab === 'time'
                  ? 'text-violet-400 border-b-2 border-violet-500'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              <Clock size={12} />
              Time — {displayTime}
            </button>
          </div>

          {/* Date tab */}
          {tab === 'date' && (
            <div className="p-4">
              <div className="grid grid-cols-7 gap-1.5">
                {quickDates.map(({ label: lbl, date }) => {
                  const isSelected = sameDay(value, date);
                  const isPast = minDate ? date < startOfDay(minDate) : false;
                  return (
                    <button
                      key={lbl}
                      type="button"
                      disabled={isPast}
                      onClick={() => setDate(date)}
                      className={`flex flex-col items-center py-2.5 rounded-xl text-xs font-medium transition-all ${
                        isSelected
                          ? 'bg-violet-500/30 border border-violet-500/60 text-violet-300'
                          : isPast
                          ? 'opacity-30 cursor-not-allowed text-slate-600'
                          : 'bg-bg-elevated border border-white/5 text-slate-300 hover:border-white/20 hover:text-white'
                      }`}
                    >
                      <span className="text-slate-400 text-[10px] mb-0.5">{lbl}</span>
                      <span className="font-bold">{format(date, 'd')}</span>
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setTab('time')}
                className="w-full mt-3 py-2 rounded-xl bg-violet-500/20 border border-violet-500/30 text-violet-300 text-xs font-semibold hover:bg-violet-500/30 transition-all"
              >
                Set time →
              </button>
            </div>
          )}

          {/* Time tab */}
          {tab === 'time' && (
            <div className="p-4 space-y-4">
              {/* AM/PM */}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => ampm !== 'AM' && toggleAmPm()}
                  className={`flex-1 py-2 rounded-xl text-sm font-bold transition-all ${
                    ampm === 'AM'
                      ? 'bg-violet-500/30 border border-violet-500/60 text-violet-300'
                      : 'bg-bg-elevated border border-white/5 text-slate-500 hover:border-white/20'
                  }`}
                >
                  AM
                </button>
                <button
                  type="button"
                  onClick={() => ampm !== 'PM' && toggleAmPm()}
                  className={`flex-1 py-2 rounded-xl text-sm font-bold transition-all ${
                    ampm === 'PM'
                      ? 'bg-violet-500/30 border border-violet-500/60 text-violet-300'
                      : 'bg-bg-elevated border border-white/5 text-slate-500 hover:border-white/20'
                  }`}
                >
                  PM
                </button>
              </div>

              {/* Hour grid */}
              <div>
                <p className="text-xs text-slate-500 mb-2 uppercase tracking-wide">Hour</p>
                <div className="grid grid-cols-6 gap-1.5">
                  {HOURS.map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setHour(h)}
                      className={`py-2 rounded-xl text-sm font-semibold transition-all ${
                        hour12 === h
                          ? 'bg-violet-500/30 border border-violet-500/60 text-violet-300'
                          : 'bg-bg-elevated border border-white/5 text-slate-300 hover:border-white/20 hover:text-white'
                      }`}
                    >
                      {h}
                    </button>
                  ))}
                </div>
              </div>

              {/* Minute — typable input + stepper + quick picks */}
              <div>
                <p className="text-xs text-slate-500 mb-2 uppercase tracking-wide">Minute</p>

                {/* Typable input with +/- */}
                <div className="flex items-center gap-2 mb-2">
                  <button
                    type="button"
                    onClick={() => setMinute((minute + 59) % 60)}
                    className="p-2 rounded-lg bg-bg-elevated border border-white/10 text-slate-300 hover:border-white/30 hover:text-white transition-all"
                  >
                    <ChevronDown size={14} />
                  </button>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={2}
                    value={minuteStr}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/\D/g, '');
                      setMinuteStr(raw); // always allow editing freely
                      const v = parseInt(raw, 10);
                      if (!isNaN(v) && v >= 0 && v <= 59) setMinute(v);
                    }}
                    onBlur={() => {
                      // On blur, snap display back to the last valid committed value
                      setMinuteStr(String(minute).padStart(2, '0'));
                    }}
                    className="flex-1 text-center bg-bg-elevated border border-violet-500/40 rounded-xl py-2 text-white font-bold text-lg focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setMinute((minute + 1) % 60)}
                    className="p-2 rounded-lg bg-bg-elevated border border-white/10 text-slate-300 hover:border-white/30 hover:text-white transition-all"
                  >
                    <ChevronUp size={14} />
                  </button>
                </div>

                {/* Quick pick grid */}
                <div className="grid grid-cols-6 gap-1">
                  {MINUTE_QUICK.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMinute(m)}
                      className={`py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        minute === m
                          ? 'bg-violet-500/30 border border-violet-500/60 text-violet-300'
                          : 'bg-bg-elevated border border-white/5 text-slate-400 hover:border-white/20 hover:text-white'
                      }`}
                    >
                      :{String(m).padStart(2, '0')}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-full py-2 rounded-xl bg-violet-500/20 border border-violet-500/30 text-violet-300 text-xs font-semibold hover:bg-violet-500/30 transition-all"
              >
                ✓ Done
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
