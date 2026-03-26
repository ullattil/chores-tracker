import { Zap, Flame, Trophy, Star } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { getLevelInfo } from '../types';

export default function Header() {
  const { state } = useApp();
  const { totalPoints, currentStreak } = state.stats;
  const levelInfo = getLevelInfo(totalPoints);

  const activeReminders = state.reminders.filter((r) => !r.dismissed).length;

  return (
    <header className="sticky top-0 z-40 bg-bg-secondary/95 backdrop-blur border-b border-white/10">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        {/* Logo */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center">
            <Zap size={16} className="text-white" />
          </div>
          <span className="text-white font-bold text-lg tracking-tight hidden sm:block">
            Chrono<span className="text-violet-400">Chores</span>
          </span>
        </div>

        {/* Center: Level + Progress */}
        <div className="flex-1 max-w-xs hidden md:block">
          <div className="flex items-center gap-2 mb-0.5">
            <Star size={12} className="text-violet-400" />
            <span className="text-xs text-slate-400">
              Level {levelInfo.level} · {levelInfo.name}
            </span>
            <span className="ml-auto text-xs text-slate-500">{levelInfo.pointsToNext} to next</span>
          </div>
          <div className="h-1.5 bg-white/15 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-violet-500 to-indigo-500 rounded-full transition-all duration-700"
              style={{ width: `${levelInfo.progress}%` }}
            />
          </div>
        </div>

        {/* Right stats */}
        <div className="flex items-center gap-3">
          {currentStreak > 0 && (
            <div className="flex items-center gap-1 bg-orange-500/30 border border-orange-500/40 rounded-lg px-2.5 py-1">
              <Flame size={14} className="text-orange-400" />
              <span className="text-orange-300 text-sm font-semibold">{currentStreak}</span>
            </div>
          )}

          {activeReminders > 0 && (
            <div className="relative flex items-center">
              <div className="w-2 h-2 bg-red-500 rounded-full absolute -top-0.5 -right-0.5 animate-pulse" />
              <div className="bg-red-500/30 border border-red-500/40 rounded-lg px-2.5 py-1 text-red-300 text-xs font-medium">
                {activeReminders} alert{activeReminders > 1 ? 's' : ''}
              </div>
            </div>
          )}

          <div className="flex items-center gap-1.5 bg-violet-500/30 border border-violet-500/40 rounded-lg px-3 py-1.5">
            <Trophy size={14} className="text-violet-400" />
            <span className="text-white font-bold text-sm">{totalPoints.toLocaleString()}</span>
            <span className="text-violet-400 text-xs">pts</span>
          </div>
        </div>
      </div>
    </header>
  );
}
