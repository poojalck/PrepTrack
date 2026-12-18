import { useMemo, useState } from 'react';
import { type Goal, type PrepArea } from '@/lib/types';
import GoalCard from '@/components/GoalCard';
import { Select } from '@/components/ui';
import { Plus, Target, Compass } from 'lucide-react';

interface GoalsListProps {
  goals: Goal[];
  areas: PrepArea[];
  onOpenGoal: (id: string) => void;
  onNewGoal: () => void;
}

export default function GoalsList({ goals, areas, onOpenGoal, onNewGoal }: GoalsListProps) {
  const [areaFilter, setAreaFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('active');

  const filtered = useMemo(() => {
    let list = goals;
    if (areaFilter !== 'all') list = list.filter((g) => g.area_id === areaFilter);
    if (statusFilter === 'active') list = list.filter((g) => g.status !== 'completed');
    else if (statusFilter === 'completed') list = list.filter((g) => g.status === 'completed');

    return [...list].sort((a, b) => {
      const aDone = a.status === 'completed' ? 1 : 0;
      const bDone = b.status === 'completed' ? 1 : 0;
      if (aDone !== bDone) return aDone - bDone;
      return b.updated_at.localeCompare(a.updated_at);
    });
  }, [goals, areaFilter, statusFilter]);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <h2 className="text-xl font-bold text-charcoal mr-auto">Goals</h2>
        {areas.length > 0 && (
          <Select value={areaFilter} onChange={(e) => setAreaFilter(e.target.value)} className="text-xs">
            <option value="all">All areas</option>
            {areas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </Select>
        )}
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="text-xs">
          <option value="active">Active</option>
          <option value="completed">Completed</option>
          <option value="all">All</option>
        </Select>
        <button
          onClick={onNewGoal}
          className="inline-flex items-center gap-2 rounded-xl bg-terracotta text-cream px-4 py-2 text-sm font-semibold hover:bg-terracotta-deep shadow-sm transition active:scale-[0.98]"
        >
          <Plus className="w-4 h-4" />
          New goal
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-charcoal/20 bg-cream/60 py-16 text-center">
          {goals.length === 0 ? (
            <>
              <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-terracotta-light flex items-center justify-center">
                <Target className="w-7 h-7 text-terracotta-deep" />
              </div>
              <p className="font-semibold text-charcoal mb-1">No goals yet</p>
              <p className="text-sm text-charcoal-soft mb-5 max-w-sm mx-auto">
                Track anything measurable, or any ongoing journey — from "150 problems" to "become a better writer".
              </p>
            </>
          ) : (
            <>
              <Compass className="w-10 h-10 mx-auto mb-3 text-charcoal-light" />
              <p className="text-sm text-charcoal-soft">No goals match these filters.</p>
            </>
          )}
          <button
            onClick={onNewGoal}
            className="inline-flex items-center gap-2 rounded-xl bg-terracotta text-cream px-5 py-2.5 text-sm font-semibold hover:bg-terracotta-deep shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            Add your first goal
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((g) => (
            <GoalCard
              key={g.id}
              goal={g}
              area={areas.find((a) => a.id === g.area_id)}
              onOpen={() => onOpenGoal(g.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
