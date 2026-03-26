import { Trophy, Flame, CheckCircle2, XCircle, TrendingUp, Minus, RotateCcw } from 'lucide-react';
import { format } from 'date-fns';
import { getLevelInfo, LEVEL_THRESHOLDS, LEVEL_NAMES } from '../types';
import { useApp } from '../store/AppContext';

export default function StatsPanel() {
  const { state, resetState } = useApp();
  const { stats, pointHistory } = state;
  const levelInfo = getLevelInfo(stats.totalPoints);

  const recent = pointHistory.slice(0, 20);

  return (
    <div className="space-y-6">
      {/* Level card */}
      <div className="bg-bg-elevated rounded-2xl border border-white/10 p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-slate-400 text-xs uppercase tracking-wide mb-1">Current Level</p>
            <div className="flex items-center gap-2">
              <span className="text-white text-2xl font-bold">{levelInfo.level}</span>
              <span className="text-violet-400 font-medium">{levelInfo.name}</span>
            </div>
          </div>
          <div className="text-right">
            <p className="text-slate-400 text-xs">Total Points</p>
            <p className="text-white text-2xl font-bold">{stats.totalPoints.toLocaleString()}</p>
          </div>
        </div>

        <div className="mb-1 flex justify-between text-xs text-slate-500">
          <span>{levelInfo.name}</span>
          <span>{levelInfo.pointsToNext} pts to {LEVEL_NAMES[levelInfo.level] ?? 'Max'}</span>
        </div>
        <div className="h-2 bg-white/15 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-violet-500 to-indigo-500 rounded-full transition-all duration-700"
            style={{ width: `${levelInfo.progress}%` }}
          />
        </div>
      </div>

      {/* Stat grid */}
      <div className="grid grid-cols-2 gap-3">
        <StatBox
          icon={<CheckCircle2 size={18} className="text-emerald-400" />}
          label="Completed"
          value={stats.completedTasks}
          color="emerald"
        />
        <StatBox
          icon={<Flame size={18} className="text-orange-400" />}
          label="Best Streak"
          value={`${stats.longestStreak}d`}
          color="orange"
        />
        <StatBox
          icon={<XCircle size={18} className="text-red-400" />}
          label="Expired"
          value={stats.expiredTasks}
          color="red"
        />
        <StatBox
          icon={<TrendingUp size={18} className="text-blue-400" />}
          label="Penalties"
          value={`−${stats.totalPenaltyPoints}`}
          color="blue"
        />
      </div>

      {/* Levels progress */}
      <div className="bg-bg-elevated rounded-2xl border border-white/10 p-4">
        <p className="text-slate-400 text-xs uppercase tracking-wide mb-3">Level Road</p>
        <div className="space-y-1.5">
          {LEVEL_THRESHOLDS.slice(0, 8).map((threshold, i) => {
            const isCurrent = levelInfo.level === i + 1;
            const isPast = stats.totalPoints >= threshold;
            return (
              <div
                key={i}
                className={`flex items-center gap-2.5 py-1.5 px-2.5 rounded-lg transition-all ${
                  isCurrent
                    ? 'bg-violet-500/30 border border-violet-500/40'
                    : isPast
                    ? 'opacity-40'
                    : 'opacity-25'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ${
                    isPast ? 'bg-violet-500 text-white' : 'bg-white/15 text-slate-500'
                  }`}
                >
                  {i + 1}
                </div>
                <span
                  className={`flex-1 text-sm font-medium ${isPast ? 'text-white' : 'text-slate-500'}`}
                >
                  {LEVEL_NAMES[i]}
                </span>
                <span className="text-xs text-slate-500">{threshold.toLocaleString()} pts</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Point history */}
      {recent.length > 0 && (
        <div className="bg-bg-elevated rounded-2xl border border-white/10 p-4">
          <p className="text-slate-400 text-xs uppercase tracking-wide mb-3">Recent Points</p>
          <div className="space-y-1">
            {recent.map((event) => (
              <div key={event.id} className="flex items-center gap-2 py-1">
                {event.amount > 0 ? (
                  <TrendingUp size={12} className="text-emerald-400 shrink-0" />
                ) : event.amount < 0 ? (
                  <Minus size={12} className="text-red-400 shrink-0" />
                ) : null}
                <span className="text-slate-400 text-xs flex-1 min-w-0 truncate">{event.reason}</span>
                <span
                  className={`text-xs font-semibold shrink-0 ${
                    event.amount > 0 ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {event.amount > 0 ? '+' : ''}{event.amount}
                </span>
                <span className="text-slate-600 text-xs shrink-0">
                  {format(new Date(event.timestamp), 'h:mm a')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Reset */}
      <div className="pt-2">
        <button
          onClick={() => {
            if (confirm('Reset all data? This cannot be undone.')) resetState();
          }}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-red-500/30 text-red-400/60 hover:text-red-400 hover:border-red-500/50 hover:bg-red-500/10 transition-all text-sm"
        >
          <RotateCcw size={14} />
          Reset All Data
        </button>
      </div>
    </div>
  );
}

function StatBox({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  color: string;
}) {
  return (
    <div className={`bg-bg-elevated rounded-xl border border-${color}-500/20 p-4`}>
      <div className="flex items-center gap-2 mb-2">
        {icon}
        <span className="text-slate-400 text-xs">{label}</span>
      </div>
      <p className="text-white text-xl font-bold">{value}</p>
    </div>
  );
}
