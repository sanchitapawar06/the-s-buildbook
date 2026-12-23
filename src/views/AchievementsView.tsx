import React from 'react';
import { Award, Check } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { LEVELS } from '../lib/gamification';

export const AchievementsView: React.FC = () => {
  const { gamification } = useWorkspace();
  const unlockedCount = gamification.achievements.filter((a) => a.unlocked).length;

  return (
    <div className="max-w-5xl mx-auto space-y-10 animate-gold-in">
      <header className="pb-6 border-b border-[#D4AF37]/20 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs text-[#D4AF37] mb-1 tabular-nums">
            {unlockedCount} of {gamification.achievements.length} badges unlocked
          </div>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#F5F3ED]">
            Achievements &amp; Progression
          </h1>
          <p className="text-sm text-[#A5A5A5] mt-1">Earned exclusively through verified tasks, sessions, worksheets, and shipped projects.</p>
        </div>
      </header>

      {/* Level & XP Overview */}
      <section className="surface-card rounded-lg p-7 space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <div className="text-xs text-[#A5A5A5] mb-1">Current Rank</div>
            <div className="font-display text-3xl font-semibold text-[#F0D98A]">
              {gamification.currentLevel.name}
            </div>
          </div>
          <div className="text-right">
            <div className="font-mono text-2xl text-[#F5F3ED] tabular-nums">
              {gamification.totalXp.toLocaleString()} XP
            </div>
            <div className="text-xs text-[#767676] mt-0.5 tabular-nums">
              {gamification.nextLevel
                ? `${gamification.nextLevel.minXp - gamification.totalXp} XP to ${gamification.nextLevel.name}`
                : 'Highest tier achieved'}
            </div>
          </div>
        </div>
        <div className="h-1.5 w-full bg-[#242424] rounded-full overflow-hidden">
          <div className="h-full bg-[#D4AF37] transition-all duration-300" style={{ width: `${gamification.levelProgressPct}%` }} />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 pt-3 border-t border-[#F5F3ED]/8 text-xs">
          {[
            { label: 'Tasks', val: gamification.xpBreakdown.tasks },
            { label: 'Deep Work', val: gamification.xpBreakdown.deepWork },
            { label: 'Learning', val: gamification.xpBreakdown.learning },
            { label: 'Milestones', val: gamification.xpBreakdown.milestones },
            { label: 'Weekly Reviews', val: gamification.xpBreakdown.weeklyReviews },
            { label: 'Shipped Projects', val: gamification.xpBreakdown.monthlyProjects },
          ].map((x) => (
            <div key={x.label}>
              <div className="text-[#767676]">{x.label}</div>
              <div className="font-mono text-[#F5F3ED] tabular-nums mt-0.5">{x.val} XP</div>
            </div>
          ))}
        </div>
      </section>

      {/* Streak Trackers */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {[
          {
            label: 'Daily Activity Streak',
            current: `${gamification.currentDailyStreak} days`,
            longest: `Longest: ${gamification.longestDailyStreak} days`,
            note: 'Protected on marked recovery days',
          },
          {
            label: 'Weekly Consistency Streak',
            current: `${gamification.currentWeeklyStreak} weeks`,
            longest: `Longest: ${gamification.longestWeeklyStreak} weeks`,
            note: 'Active weeks or completed reviews',
          },
          {
            label: 'Project Shipping Streak',
            current: `${gamification.projectShippingStreak} months`,
            longest: 'Consecutive shipped months',
            note: 'Based on Shipped status in calendar',
          },
        ].map((st) => (
          <div key={st.label} className="surface-panel rounded-lg p-6 space-y-1.5">
            <div className="text-xs text-[#A5A5A5]">{st.label}</div>
            <div className="font-display text-3xl font-semibold text-[#F0D98A] tabular-nums">{st.current}</div>
            <div className="text-xs text-[#F5F3ED] tabular-nums">{st.longest}</div>
            <div className="text-[11px] text-[#767676] pt-1">{st.note}</div>
          </div>
        ))}
      </section>

      {/* Unlockable Badges */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold text-[#F5F3ED] border-b border-[#F5F3ED]/10 pb-2">
          Badges
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {gamification.achievements.map((badge) => (
            <div
              key={badge.id}
              className={`rounded-lg p-5 space-y-3 transition-colors ${
                badge.unlocked
                  ? 'bg-[#1D1D1D] border border-[#D4AF37]/50 animate-gold-in'
                  : 'surface-panel opacity-75'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`w-9 h-9 rounded-full flex items-center justify-center border ${
                  badge.unlocked
                    ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#F0D98A]'
                    : 'border-[#F5F3ED]/12 bg-[#111111] text-[#555555]'
                }`}>
                  {badge.unlocked ? <Check className="w-4 h-4" /> : <Award className="w-4 h-4" />}
                </span>
                <span className="text-[11px] font-mono tabular-nums text-[#A5A5A5]">
                  {badge.unlocked ? 'Unlocked' : badge.progressLabel}
                </span>
              </div>
              <div>
                <h3 className={`font-display text-lg font-semibold ${badge.unlocked ? 'text-[#F0D98A]' : 'text-[#F5F3ED]'}`}>
                  {badge.title}
                </h3>
                <p className="text-xs text-[#767676] mt-1 leading-relaxed">{badge.description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Level Ladder */}
      <section className="surface-panel rounded-lg p-6 space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#F5F3ED]">Progression Ladder</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {LEVELS.map((lvl) => {
            const reached = gamification.totalXp >= lvl.minXp;
            const current = gamification.currentLevel.name === lvl.name;
            return (
              <div
                key={lvl.name}
                className={`p-3 rounded border text-center ${
                  current
                    ? 'border-[#D4AF37] bg-[#D4AF37]/12'
                    : reached
                      ? 'border-[#D4AF37]/30 bg-[#1D1D1D]'
                      : 'border-[#F5F3ED]/8 bg-[#111111]'
                }`}
              >
                <div className={`text-xs font-medium ${current ? 'text-[#F0D98A]' : reached ? 'text-[#F5F3ED]' : 'text-[#767676]'}`}>
                  {lvl.name}
                </div>
                <div className="text-[10px] font-mono text-[#767676] tabular-nums mt-1">{lvl.minXp}+ XP</div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
