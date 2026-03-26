import { Bell, CheckCheck, X, AlertTriangle, Clock, Zap } from 'lucide-react';
import { formatDistance } from 'date-fns';
import { Reminder } from '../types';
import { useApp } from '../store/AppContext';

const REMINDER_ICON = {
  upcoming: <Clock size={14} className="text-blue-400" />,
  starting: <Zap size={14} className="text-violet-400" />,
  expiring: <AlertTriangle size={14} className="text-amber-400" />,
  procrastination: <AlertTriangle size={14} className="text-orange-400" />,
};

const REMINDER_BG = {
  upcoming: 'border-blue-500/30 bg-blue-500/10',
  starting: 'border-violet-500/30 bg-violet-500/10',
  expiring: 'border-amber-500/40 bg-amber-500/15',
  procrastination: 'border-orange-500/50 bg-orange-500/15',
};

interface ReminderItemProps {
  reminder: Reminder;
}

function ReminderItem({ reminder }: ReminderItemProps) {
  const { dismissReminder } = useApp();
  const isProcrastination = reminder.type === 'procrastination';
  const now = new Date();

  return (
    <div
      className={`rounded-xl border p-3.5 animate-fade-in ${REMINDER_BG[reminder.type]}`}
    >
      <div className="flex items-start gap-2.5">
        <div className="mt-0.5">{REMINDER_ICON[reminder.type]}</div>
        <div className="flex-1 min-w-0">
          <p className="text-white text-sm leading-snug">{reminder.message}</p>
          <p className="text-slate-500 text-xs mt-1">
            {formatDistance(new Date(reminder.createdAt), now, { addSuffix: true })}
            {reminder.pointsAtStake && (
              <span className="ml-2 text-orange-400/80">
                ⚠ −{reminder.pointsAtStake} pts if ignored
              </span>
            )}
          </p>
        </div>
      </div>

      <div className="flex gap-2 mt-3">
        {isProcrastination ? (
          <>
            <button
              onClick={() => dismissReminder(reminder.id, true)}
              className="flex items-center gap-1.5 flex-1 justify-center py-1.5 rounded-lg bg-emerald-500/30 border border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/40 text-xs font-semibold transition-all"
            >
              <CheckCheck size={12} />
              On it! (+{2} pts)
            </button>
            <button
              onClick={() => dismissReminder(reminder.id, false)}
              className="flex items-center gap-1.5 flex-1 justify-center py-1.5 rounded-lg bg-red-500/15 border border-red-500/30 text-red-400 hover:bg-red-500/25 text-xs font-semibold transition-all"
            >
              <X size={12} />
              Snooze (−{reminder.pointsAtStake} pts)
            </button>
          </>
        ) : (
          <button
            onClick={() => dismissReminder(reminder.id, false)}
            className="flex items-center gap-1.5 flex-1 justify-center py-1.5 rounded-lg bg-white/10 border border-white/15 text-slate-400 hover:text-white hover:border-white/30 text-xs font-semibold transition-all"
          >
            <X size={12} />
            Dismiss
          </button>
        )}
      </div>
    </div>
  );
}

export default function RemindersPanel() {
  const { state } = useApp();
  const active = state.reminders.filter((r) => !r.dismissed);

  // Sort: procrastination first, then by time
  const sorted = [...active].sort((a, b) => {
    if (a.type === 'procrastination' && b.type !== 'procrastination') return -1;
    if (b.type === 'procrastination' && a.type !== 'procrastination') return 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  if (sorted.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-center">
        <div className="w-12 h-12 rounded-full bg-emerald-500/15 flex items-center justify-center mb-3">
          <Bell size={20} className="text-emerald-500" />
        </div>
        <p className="text-slate-400 text-sm">All clear!</p>
        <p className="text-slate-600 text-xs mt-1">No active reminders</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {sorted.map((r) => (
        <ReminderItem key={r.id} reminder={r} />
      ))}
    </div>
  );
}
