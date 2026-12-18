import { goalProgressPct, GOAL_STATUS_COLORS, GOAL_STATUS_LABELS, daysUntil, type Goal, type PrepArea } from '@/lib/types';
import { ProgressBar, Pill } from '@/components/ui';
import { CalendarDays } from 'lucide-react';

export default function GoalCard({ goal, area, onOpen }: { goal: Goal; area?: PrepArea; onOpen: () => void }) {
  const pct = goalProgressPct(goal);
  const statusColors = GOAL_STATUS_COLORS[goal.status];
  const days = goal.deadline && goal.status !== 'completed' ? daysUntil(goal.deadline) : null;

  return (
    <button
      onClick={onOpen}
      className="text-left w-full rounded-2xl border border-charcoal/10 bg-cream shadow-card hover:shadow-pop hover:-translate-y-0.5 transition-all p-5"
    >
      <div className="flex items-start justify-between gap-3 mb-2">
        <h3 className="font-semibold text-charcoal leading-snug">{goal.title}</h3>
        <span
          className="shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
          style={{ backgroundColor: statusColors.bg, color: statusColors.text, border: `1px solid ${statusColors.border}` }}
        >
          {GOAL_STATUS_LABELS[goal.status]}
        </span>
      </div>

      {goal.description && <p className="text-sm text-charcoal-soft line-clamp-2 mb-3">{goal.description}</p>}

      <div className="flex items-center gap-2 mb-4 text-xs text-charcoal-soft">
        {area && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: area.color }} />
            {area.name}
          </span>
        )}
        {area && goal.deadline && <span className="text-charcoal/25">·</span>}
        {goal.deadline && (
          <span className="inline-flex items-center gap-1">
            <CalendarDays className="w-3 h-3" />
            {new Date(goal.deadline + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
          </span>
        )}
      </div>

      {pct !== null ? (
        <div>
          <div className="flex items-baseline justify-between mb-1.5">
            <span className="text-sm font-semibold text-charcoal">
              {goal.current_amount} <span className="font-normal text-charcoal-soft">/ {goal.target_amount} {goal.unit ?? ''}</span>
            </span>
            <span className="text-sm font-bold text-terracotta-deep">{Math.round(pct)}%</span>
          </div>
          <ProgressBar pct={pct} color={goal.status === 'completed' ? '#6F8467' : '#D99A7C'} />
          {goal.status !== 'completed' && goal.target_amount != null && (
            <p className="mt-1.5 text-xs text-charcoal-soft">
              {Math.max(0, goal.target_amount - goal.current_amount)} {goal.unit ?? ''} to go
            </p>
          )}
        </div>
      ) : goal.goal_type === 'quantitative' ? (
        <p className="text-sm text-charcoal-soft">
          {goal.current_amount} {goal.unit ?? 'done'} so far — no target set yet
        </p>
      ) : (
        <p className="text-sm text-charcoal-soft italic">
          Ongoing journey — progress is yours to define
        </p>
      )}

      {days !== null && (days < 0 || days <= 7) && (
        <p className={`mt-2 text-xs font-medium ${days < 0 ? 'text-red-600' : 'text-terracotta-deep'}`}>
          {days < 0 ? `Overdue by ${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'}` : days === 0 ? 'Due today' : `${days} day${days === 1 ? '' : 's'} left`}
        </p>
      )}
    </button>
  );
}
