import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { goalProgressPct, todayISO, type Goal, type GoalUpdate, type Milestone, type PrepArea, type Reflection } from '@/lib/types';
import { Card, ProgressBar } from '@/components/ui';
import { Trophy, Target, Plus, X, CheckCircle2, Circle, Zap } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface AnalyticsProps {
  reflections: Reflection[];
  areas: PrepArea[];
  milestones: Milestone[];
  goals: Goal[];
  goalUpdates: GoalUpdate[];
  onDataChanged: () => void;
}

export default function Analytics({ reflections, areas, milestones, goals, goalUpdates, onDataChanged }: AnalyticsProps) {
  const stats = useMemo(() => {
    const dates = new Set(reflections.map((r) => r.entry_date));
    const sorted = [...dates].sort();

    // current streak: consecutive days ending today or yesterday
    let streak = 0;
    const dayMs = 86400000;
    const asTime = (d: string) => new Date(d + 'T00:00:00').getTime();
    const today = asTime(todayISO());
    let cursor = dates.has(todayISO()) ? today : today - dayMs;
    while (dates.has(new Date(cursor).toISOString().slice(0, 10)) && !isNaN(cursor)) {
      streak++;
      cursor -= dayMs;
    }

    // last 7 and 28 days trend
    const last7 = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today - (6 - i) * dayMs);
      const iso = d.toISOString().slice(0, 10);
      return { iso, count: reflections.filter((r) => r.entry_date === iso).length, label: 'SMTWTFS'[d.getDay()] };
    });
    const last28 = Array.from({ length: 28 }, (_, i) => {
      const iso = new Date(today - (27 - i) * dayMs).toISOString().slice(0, 10);
      return { iso, count: reflections.filter((r) => r.entry_date === iso).length };
    });

    const thisWeek = last7.reduce((s, d) => s + d.count, 0);
    const prevWeek = Array.from({ length: 7 }, (_, i) => {
      const iso = new Date(today - (13 - i) * dayMs).toISOString().slice(0, 10);
      return reflections.filter((r) => r.entry_date === iso).length;
    }).reduce((s, c) => s + c, 0);

    const byArea = new Map<string, number>();
    reflections.forEach((r) => {
      if (r.area_id) byArea.set(r.area_id, (byArea.get(r.area_id) ?? 0) + 1);
    });

    return {
      total: reflections.length,
      activeDays: dates.size,
      streak,
      last7,
      last28,
      thisWeek,
      prevWeek,
      firstDate: sorted[0],
      byArea,
    };
  }, [reflections]);

  const weekDelta = stats.thisWeek - stats.prevWeek;

  const goalProgress = useMemo(
    () =>
      goals
        .map((g) => ({ goal: g, pct: goalProgressPct(g) }))
        .sort((a, b) => (b.pct ?? 0) - (a.pct ?? 0))
        .slice(0, 6),
    [goals]
  );

  const addMilestone = async (title: string) => {
    if (!title.trim()) return;
    await supabase.from('milestones').insert({ title: title.trim() });
    onDataChanged();
  };

  const toggleMilestone = async (m: Milestone) => {
    await supabase
      .from('milestones')
      .update({ achieved: !m.achieved, achieved_at: !m.achieved ? new Date().toISOString() : null })
      .eq('id', m.id);
    onDataChanged();
  };

  const removeMilestone = async (id: string) => {
    await supabase.from('milestones').delete().eq('id', id);
    onDataChanged();
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Total reflections" value={stats.total} accent="bg-peach/50" />
        <StatCard label="Active days" value={stats.activeDays} accent="bg-lavender/40" />
        <StatCard
          label="Current streak"
          value={stats.streak}
          suffix={stats.streak === 1 ? 'day' : 'days'}
          accent="bg-sage-light/70"
        />
        <StatCard
          label="This week"
          value={stats.thisWeek}
          suffix={
            weekDelta === 0 ? 'same as last week' : `${weekDelta > 0 ? '+' : ''}${weekDelta} vs last week`
          }
          accent="bg-beige"
        />
      </div>

      {reflections.length > 0 && (
        <Card className="p-6">
          <h3 className="text-sm font-semibold text-charcoal mb-1">Daily trend — last 4 weeks</h3>
          <p className="text-xs text-charcoal-light mb-4">
            Each square is a day. Darker means more reflections that day.
          </p>
          <div className="grid gap-1.5 [grid-template-columns:repeat(14,minmax(0,1fr))] sm:[grid-template-columns:repeat(28,minmax(0,1fr))]">
            {stats.last28.map((d, i) => (
              <motion.div
                key={d.iso}
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.012 }}
                title={`${d.iso}: ${d.count} reflection${d.count === 1 ? '' : 's'}`}
                className="aspect-square rounded-md"
                style={{
                  backgroundColor:
                    d.count === 0
                      ? 'rgba(57,56,50,0.06)'
                      : d.count === 1
                        ? 'rgba(217,154,124,0.55)'
                        : 'rgba(168,95,60,0.85)',
                }}
              />
            ))}
          </div>
        </Card>
      )}

      {goalProgress.length > 0 && (
        <Card className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <Target className="w-4 h-4 text-terracotta-deep" />
            <h3 className="text-sm font-semibold text-charcoal">Quantitative goal progress</h3>
          </div>
          <div className="space-y-4">
            {goalProgress.map(({ goal, pct }) => (
              <div key={goal.id}>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-charcoal font-medium">{goal.title}</span>
                  <span className="text-charcoal-soft">
                    {pct !== null
                      ? `${Math.round(pct)}% · ${goal.current_amount}/${goal.target_amount} ${goal.unit ?? ''}`
                      : goal.status === 'completed'
                        ? 'Completed'
                        : 'No target set'}
                  </span>
                </div>
                <ProgressBar pct={pct ?? 0} color={goal.status === 'completed' ? '#6F8467' : '#D99A7C'} />
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-charcoal-light">
            Percentages come only from goals with a measurable target — nothing here is estimated.
          </p>
        </Card>
      )}

      {areas.length > 0 && stats.total > 0 && (
        <Card className="p-6">
          <h3 className="text-sm font-semibold text-charcoal mb-4">Activity across your areas</h3>
          <div className="space-y-3">
            {areas.map((a) => {
              const count = stats.byArea.get(a.id) ?? 0;
              const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
              return (
                <div key={a.id}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-charcoal font-medium">{a.name}</span>
                    <span className="text-charcoal-soft">
                      {count} reflection{count === 1 ? '' : 's'}
                    </span>
                  </div>
                  <ProgressBar pct={pct} color={a.color} />
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <Card className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <Trophy className="w-4 h-4 text-terracotta-deep" />
          <h3 className="text-sm font-semibold text-charcoal">Personal milestones</h3>
        </div>
        <MilestoneList milestones={milestones} onToggle={toggleMilestone} onRemove={removeMilestone} onAdd={addMilestone} />
      </Card>
    </div>
  );
}

function StatCard({
  label,
  value,
  suffix,
  accent,
}: {
  label: string;
  value: number;
  suffix?: string;
  accent: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={`rounded-2xl border border-charcoal/10 shadow-card p-4 sm:p-5 ${accent}`}
    >
      <p className="text-2xl sm:text-3xl font-extrabold text-charcoal">{value}</p>
      <p className="text-xs text-charcoal-soft mt-1">{label}</p>
      {suffix && <p className="text-[11px] text-charcoal-light mt-0.5">{suffix}</p>}
    </motion.div>
  );
}

function MilestoneList({
  milestones,
  onToggle,
  onRemove,
  onAdd,
}: {
  milestones: Milestone[];
  onToggle: (m: Milestone) => void;
  onRemove: (id: string) => void;
  onAdd: (title: string) => void;
}) {
  const [newTitle, setNewTitle] = useState('');
  const [showInput, setShowInput] = useState(false);

  return (
    <div className="space-y-2">
      {milestones.map((m) => (
        <motion.div
          key={m.id}
          layout
          className="group flex items-center gap-3 rounded-xl bg-ivory border border-charcoal/10 px-4 py-3"
        >
          <button onClick={() => onToggle(m)} aria-label={m.achieved ? 'Mark as not achieved' : 'Mark as achieved'}>
            {m.achieved ? (
              <CheckCircle2 className="w-5 h-5 text-sage-deep" />
            ) : (
              <Circle className="w-5 h-5 text-charcoal-light hover:text-charcoal-soft transition" />
            )}
          </button>
          <span className={`flex-1 text-sm ${m.achieved ? 'text-charcoal-light line-through' : 'text-charcoal'}`}>
            {m.title}
          </span>
          <button
            onClick={() => onRemove(m.id)}
            className="p-1.5 rounded-lg text-charcoal-light opacity-0 group-hover:opacity-100 hover:text-red-600 hover:bg-red-50 transition"
            aria-label="Remove milestone"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </motion.div>
      ))}

      {showInput ? (
        <div className="flex gap-2">
          <input
            autoFocus
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && newTitle.trim()) {
                onAdd(newTitle);
                setNewTitle('');
                setShowInput(false);
              }
              if (e.key === 'Escape') setShowInput(false);
            }}
            placeholder="e.g. Finished my first project"
            className="flex-1 rounded-xl bg-ivory border border-charcoal/15 px-3 py-2 text-sm text-charcoal placeholder-charcoal-light focus:outline-none focus:ring-2 focus:ring-terracotta/50"
          />
          <button
            onClick={() => {
              if (newTitle.trim()) {
                onAdd(newTitle);
                setNewTitle('');
                setShowInput(false);
              }
            }}
            className="rounded-xl bg-beige border border-charcoal/15 hover:border-charcoal/30 px-3 text-charcoal transition"
            aria-label="Add milestone"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <button
          onClick={() => setShowInput(true)}
          className="flex items-center gap-2 text-sm text-charcoal-soft hover:text-terracotta-deep transition pt-1"
        >
          <Zap className="w-4 h-4" />
          {milestones.length === 0 ? 'Add your first milestone (optional)' : 'Add another'}
        </button>
      )}
    </div>
  );
}
