import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { GOAL_STATUS_LABELS, type Goal, type GoalStatus, type GoalType, type PrepArea } from '@/lib/types';
import { Button, Input, Modal, Select, Textarea } from '@/components/ui';
import { Compass, Target, Loader2 } from 'lucide-react';

export interface GoalDraft {
  title: string;
  description: string;
  goal_type: GoalType;
  target_amount: string;
  unit: string;
  starting_amount: string;
  status: GoalStatus;
  deadline: string;
  area_id: string;
}

const COMMON_UNITS = ['problems', 'chapters', 'books', 'projects', 'hours', 'pages', 'sessions'];

export function draftFromGoal(goal: Goal): GoalDraft {
  return {
    title: goal.title,
    description: goal.description ?? '',
    goal_type: goal.goal_type,
    target_amount: goal.target_amount != null ? String(goal.target_amount) : '',
    unit: goal.unit ?? '',
    starting_amount: '',
    status: goal.status,
    deadline: goal.deadline ?? '',
    area_id: goal.area_id ?? '',
  };
}

interface GoalFormProps {
  open: boolean;
  onClose: () => void;
  areas: PrepArea[];
  existing?: Goal | null;
  onSaved: () => void;
}

export default function GoalForm({ open, onClose, areas, existing, onSaved }: GoalFormProps) {
  const [draft, setDraft] = useState<GoalDraft>(() => initialDraft());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function initialDraft(): GoalDraft {
    return {
      title: '',
      description: '',
      goal_type: 'quantitative',
      target_amount: '',
      unit: '',
      starting_amount: '',
      status: 'not_started',
      deadline: '',
      area_id: '',
    };
  }

  // Re-seed the form whenever it opens for a different purpose.
  const [lastKey, setLastKey] = useState('');
  const purposeKey = `${open}-${existing?.id ?? 'new'}`;
  if (open && purposeKey !== lastKey) {
    setLastKey(purposeKey);
    setDraft(existing ? draftFromGoal(existing) : initialDraft());
    setError(null);
  }

  const set = <K extends keyof GoalDraft>(key: K, value: GoalDraft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const save = async () => {
    const title = draft.title.trim();
    if (!title || busy) return;

    const targetNum = parseFloat(draft.target_amount);
    if (draft.goal_type === 'quantitative' && draft.target_amount.trim() !== '' && (isNaN(targetNum) || targetNum <= 0)) {
      setError('Target amount must be a positive number.');
      return;
    }
    const startNum = parseFloat(draft.starting_amount);
    if (draft.goal_type === 'quantitative' && draft.starting_amount.trim() !== '' && (isNaN(startNum) || startNum < 0)) {
      setError('Starting amount cannot be negative.');
      return;
    }

    setBusy(true);
    setError(null);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setBusy(false);
      return;
    }

    const payload = {
      title,
      description: draft.description.trim() || null,
      goal_type: draft.goal_type,
      target_amount:
        draft.goal_type === 'quantitative' && draft.target_amount.trim() !== '' ? targetNum : null,
      unit: draft.goal_type === 'quantitative' ? draft.unit.trim() || null : null,
      status: draft.goal_type === 'qualitative' ? draft.status : 'in_progress',
      deadline: draft.deadline || null,
      area_id: draft.area_id || null,
    };

    let savedError: string | null = null;

    if (existing) {
      const { error: err } = await supabase.from('goals').update(payload).eq('id', existing.id);
      savedError = err?.message ?? null;
      if (!savedError && draft.goal_type === 'quantitative' && draft.starting_amount.trim() !== '') {
        const diff = startNum - existing.current_amount;
        if (diff !== 0) {
          await supabase.from('goal_updates').insert({
            goal_id: existing.id,
            delta: diff,
            note: 'Adjusted starting amount',
          });
        }
      }
    } else {
      const { data, error: err } = await supabase
        .from('goals')
        .insert(payload)
        .select('id');
      savedError = err?.message ?? null;
      if (!savedError && data && data[0] && draft.goal_type === 'quantitative' && startNum > 0) {
        await supabase.from('goal_updates').insert({
          goal_id: data[0].id,
          delta: startNum,
          note: 'Starting amount',
        });
      }
    }

    if (savedError) {
      setError('Something went wrong saving your goal. Please try again.');
      setBusy(false);
      return;
    }

    setBusy(false);
    onSaved();
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={existing ? 'Edit goal' : 'New goal'}>
      <div className="space-y-5">
        <div>
          <label className="block text-xs font-semibold text-charcoal-soft mb-1.5">What do you want to achieve?</label>
          <Input
            value={draft.title}
            onChange={(e) => set('title', e.target.value)}
            placeholder="e.g. Solve 150 LeetCode problems, Read 12 books, Improve communication"
            className="w-full"
            autoFocus
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-charcoal-soft mb-1.5">
            Description <span className="font-normal">(optional)</span>
          </label>
          <Textarea
            rows={2}
            value={draft.description}
            onChange={(e) => set('description', e.target.value)}
            placeholder="Why does this matter to you?"
            className="w-full"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-charcoal-soft mb-2">Goal type</label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => set('goal_type', 'quantitative')}
              className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
                draft.goal_type === 'quantitative'
                  ? 'border-terracotta bg-terracotta-light/50'
                  : 'border-charcoal/15 bg-cream hover:border-charcoal/30'
              }`}
            >
              <Target className={`w-5 h-5 shrink-0 mt-0.5 ${draft.goal_type === 'quantitative' ? 'text-terracotta-deep' : 'text-charcoal-light'}`} />
              <span>
                <span className={`block text-sm font-semibold ${draft.goal_type === 'quantitative' ? 'text-terracotta-deep' : 'text-charcoal'}`}>
                  Measurable
                </span>
                <span className="block text-xs text-charcoal-soft mt-0.5 leading-snug">
                  Track a number — problems, books, hours
                </span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => set('goal_type', 'qualitative')}
              className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
                draft.goal_type === 'qualitative'
                  ? 'border-lavender-deep bg-lavender/40'
                  : 'border-charcoal/15 bg-cream hover:border-charcoal/30'
              }`}
            >
              <Compass className={`w-5 h-5 shrink-0 mt-0.5 ${draft.goal_type === 'qualitative' ? 'text-lavender-deep' : 'text-charcoal-light'}`} />
              <span>
                <span className={`block text-sm font-semibold ${draft.goal_type === 'qualitative' ? 'text-lavender-deep' : 'text-charcoal'}`}>
                  Ongoing
                </span>
                <span className="block text-xs text-charcoal-soft mt-0.5 leading-snug">
                  Growth you define yourself — skills, habits, journeys
                </span>
              </span>
            </button>
          </div>
        </div>

        {draft.goal_type === 'quantitative' ? (
          <div className="space-y-4 rounded-2xl bg-beige/60 border border-charcoal/10 p-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-charcoal-soft mb-1.5">Target amount</label>
                <Input
                  type="number"
                  min="1"
                  value={draft.target_amount}
                  onChange={(e) => set('target_amount', e.target.value)}
                  placeholder="e.g. 150"
                  className="w-full"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-charcoal-soft mb-1.5">Unit</label>
                <Input
                  value={draft.unit}
                  onChange={(e) => set('unit', e.target.value)}
                  placeholder="e.g. problems"
                  list="unit-suggestions"
                  className="w-full"
                />
                <datalist id="unit-suggestions">
                  {COMMON_UNITS.map((u) => (
                    <option key={u} value={u} />
                  ))}
                </datalist>
              </div>
            </div>
            {!existing && (
              <div>
                <label className="block text-xs font-semibold text-charcoal-soft mb-1.5">
                  Already completed so far <span className="font-normal">(optional)</span>
                </label>
                <Input
                  type="number"
                  min="0"
                  value={draft.starting_amount}
                  onChange={(e) => set('starting_amount', e.target.value)}
                  placeholder="e.g. 42"
                  className="w-full"
                />
              </div>
            )}
            {existing && (
              <div>
                <label className="block text-xs font-semibold text-charcoal-soft mb-1.5">
                  Adjust current amount
                </label>
                <Input
                  type="number"
                  min="0"
                  value={draft.starting_amount}
                  onChange={(e) => set('starting_amount', e.target.value)}
                  placeholder={`Currently ${existing.current_amount}`}
                  className="w-full"
                />
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-2xl bg-lavender/30 border border-charcoal/10 p-4">
            <label className="block text-xs font-semibold text-charcoal-soft mb-1.5">Status</label>
            <Select
              value={draft.status}
              onChange={(e) => set('status', e.target.value as GoalStatus)}
              className="w-full"
            >
              {(Object.keys(GOAL_STATUS_LABELS) as GoalStatus[]).map((s) => (
                <option key={s} value={s}>
                  {GOAL_STATUS_LABELS[s]}
                </option>
              ))}
            </Select>
            <p className="mt-2 text-xs text-charcoal-soft leading-snug">
              Progress here is yours to define — milestones and reflections, never forced percentages.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-charcoal-soft mb-1.5">
              Deadline <span className="font-normal">(optional)</span>
            </label>
            <Input
              type="date"
              value={draft.deadline}
              onChange={(e) => set('deadline', e.target.value)}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-charcoal-soft mb-1.5">
              Area <span className="font-normal">(optional)</span>
            </label>
            <Select value={draft.area_id} onChange={(e) => set('area_id', e.target.value)} className="w-full">
              <option value="">No area — independent goal</option>
              {areas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex justify-end gap-3 pt-1">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} disabled={!draft.title.trim() || busy}>
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            {existing ? 'Save changes' : 'Create goal'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
