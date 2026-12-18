import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { supabase } from '@/lib/supabase';
import {
  estimateCompletion,
  formatDate,
  formatDateTime,
  goalProgressPct,
  GOAL_STATUS_LABELS,
  GOAL_STATUS_COLORS,
  daysUntil,
  type Goal,
  type GoalMilestone,
  type GoalStatus,
  type GoalUpdate,
  type PrepArea,
  type Reflection,
} from '@/lib/types';
import { Button, Card, Input, ProgressBar } from '@/components/ui';
import {
  ArrowLeft,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronUp,
  Loader2,
  MapPin,
  Minus,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';

interface GoalDetailProps {
  goal: Goal;
  areas: PrepArea[];
  updates: GoalUpdate[];
  reflections: Reflection[];
  milestones: GoalMilestone[];
  onBack: () => void;
  onEdit: () => void;
  onDataChanged: () => void;
}

export default function GoalDetail({
  goal,
  areas,
  updates,
  reflections,
  milestones,
  onBack,
  onEdit,
  onDataChanged,
}: GoalDetailProps) {
  const area = areas.find((a) => a.id === goal.area_id);
  const pct = goalProgressPct(goal);
  const eta = useMemo(() => estimateCompletion(goal, updates), [goal, updates]);
  const days = goal.deadline && goal.status !== 'completed' ? daysUntil(goal.deadline) : null;

  const linkedReflections = useMemo(
    () => reflections.filter((r) => r.goal_id === goal.id),
    [reflections, goal.id]
  );

  const [delta, setDelta] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [editingAmount, setEditingAmount] = useState(false);
  const [amountValue, setAmountValue] = useState(String(goal.current_amount));
  const [newMilestone, setNewMilestone] = useState('');
  const [editingMilestoneId, setEditingMilestoneId] = useState<string | null>(null);
  const [milestoneEditTitle, setMilestoneEditTitle] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteEditText, setNoteEditText] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setAmountValue(String(goal.current_amount));
    setEditingAmount(false);
    setDelta('');
    setNote('');
    setConfirmDelete(false);
  }, [goal.id, goal.current_amount]);

  const statusColors = GOAL_STATUS_COLORS[goal.status];

  const bump = async (amount: number) => {
    if (busy || amount === 0) return;
    setBusy(true);
    const next = Math.max(0, goal.current_amount + amount);
    const { error: err } = await supabase
      .from('goals')
      .update({
        current_amount: next,
        status: next >= (goal.target_amount ?? Infinity) && goal.target_amount != null && goal.target_amount > 0
          ? 'completed'
          : goal.status === 'not_started'
            ? 'in_progress'
            : goal.status,
      })
      .eq('id', goal.id);
    if (!err) {
      await supabase.from('goal_updates').insert({
        goal_id: goal.id,
        delta: next - goal.current_amount,
        note: note.trim() || null,
      });
      setNote('');
    }
    setBusy(false);
    onDataChanged();
  };

  const logNote = async () => {
    const text = note.trim();
    if (!text || busy) return;
    setBusy(true);
    await supabase.from('goal_updates').insert({ goal_id: goal.id, delta: null, note: text });
    if (goal.status === 'not_started') {
      await supabase.from('goals').update({ status: 'in_progress' }).eq('id', goal.id);
    }
    setNote('');
    setBusy(false);
    onDataChanged();
  };

  const saveDirectAmount = async () => {
    const value = parseFloat(amountValue);
    if (isNaN(value) || value < 0) {
      setEditingAmount(false);
      return;
    }
    const diff = value - goal.current_amount;
    setEditingAmount(false);
    if (diff === 0) return;
    await supabase
      .from('goals')
      .update({
        current_amount: value,
        status:
          goal.target_amount != null && goal.target_amount > 0 && value >= goal.target_amount
            ? 'completed'
            : goal.status === 'not_started'
              ? 'in_progress'
              : goal.status,
      })
      .eq('id', goal.id);
    await supabase.from('goal_updates').insert({
      goal_id: goal.id,
      delta: diff,
      note: 'Direct edit',
    });
    onDataChanged();
  };

  const setStatus = async (status: GoalStatus) => {
    await supabase.from('goals').update({ status }).eq('id', goal.id);
    onDataChanged();
  };

  const deleteGoal = async () => {
    await supabase.from('goals').delete().eq('id', goal.id);
    onBack();
    onDataChanged();
  };

  const addMilestone = async () => {
    const title = newMilestone.trim();
    if (!title) return;
    setNewMilestone('');
    await supabase.from('goal_milestones').insert({
      goal_id: goal.id,
      title,
      position: milestones.length,
    });
    onDataChanged();
  };

  const toggleMilestone = async (m: GoalMilestone) => {
    await supabase
      .from('goal_milestones')
      .update({ completed: !m.completed, completed_at: !m.completed ? new Date().toISOString() : null })
      .eq('id', m.id);
    onDataChanged();
  };

  const renameMilestone = async () => {
    const title = milestoneEditTitle.trim();
    if (!title || !editingMilestoneId) {
      setEditingMilestoneId(null);
      return;
    }
    await supabase.from('goal_milestones').update({ title }).eq('id', editingMilestoneId);
    setEditingMilestoneId(null);
    onDataChanged();
  };

  const moveMilestone = async (m: GoalMilestone, dir: -1 | 1) => {
    const sorted = [...milestones].sort((a, b) => a.position - b.position);
    const idx = sorted.findIndex((x) => x.id === m.id);
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= sorted.length) return;
    const other = sorted[swapIdx];
    await supabase.from('goal_milestones').update({ position: other.position }).eq('id', m.id);
    await supabase.from('goal_milestones').update({ position: m.position }).eq('id', other.id);
    onDataChanged();
  };

  const deleteMilestone = async (id: string) => {
    await supabase.from('goal_milestones').delete().eq('id', id);
    onDataChanged();
  };

  const saveNoteEdit = async () => {
    const text = noteEditText.trim();
    if (!text || !editingNoteId) {
      setEditingNoteId(null);
      return;
    }
    await supabase.from('goal_updates').update({ note: text }).eq('id', editingNoteId);
    setEditingNoteId(null);
    onDataChanged();
  };

  const deleteUpdate = async (id: string) => {
    const update = updates.find((u) => u.id === id);
    if (update && update.delta !== null && update.delta !== 0) {
      await supabase
        .from('goals')
        .update({ current_amount: Math.max(0, goal.current_amount - update.delta) })
        .eq('id', goal.id);
    }
    await supabase.from('goal_updates').delete().eq('id', id);
    onDataChanged();
  };

  const sortedMilestones = [...milestones].sort((a, b) => a.position - b.position);
  const doneMilestones = sortedMilestones.filter((m) => m.completed).length;

  const timeline = useMemo(
    () =>
      [
        ...updates.map((u) => ({ kind: 'update' as const, at: u.created_at, u })),
        ...linkedReflections.map((r) => ({ kind: 'reflection' as const, at: r.created_at, r })),
      ].sort((a, b) => b.at.localeCompare(a.at)),
    [updates, linkedReflections]
  );

  return (
    <div className="space-y-6">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm text-charcoal-soft hover:text-charcoal transition"
      >
        <ArrowLeft className="w-4 h-4" />
        All goals
      </button>

      {/* Header */}
      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-charcoal leading-tight">{goal.title}</h1>
            <div className="flex flex-wrap items-center gap-2 mt-3">
              <span
                className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                style={{ backgroundColor: statusColors.bg, color: statusColors.text, border: `1px solid ${statusColors.border}` }}
              >
                {GOAL_STATUS_LABELS[goal.status]}
              </span>
              {area && (
                <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium bg-charcoal/5 text-charcoal-soft border border-charcoal/10">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: area.color }} />
                  {area.name}
                </span>
              )}
              {goal.deadline && (
                <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium bg-charcoal/5 text-charcoal-soft border border-charcoal/10">
                  <CalendarDays className="w-3 h-3" />
                  {formatDate(goal.deadline)}
                  {days !== null && (days < 0 || days <= 7) && (
                    <span className={days < 0 ? 'text-red-600 font-semibold' : 'text-terracotta-deep font-semibold'}>
                      · {days < 0 ? `${Math.abs(days)}d overdue` : days === 0 ? 'due today' : `${days}d left`}
                    </span>
                  )}
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={onEdit}>
              <Pencil className="w-3.5 h-3.5" />
              Edit
            </Button>
            {confirmDelete ? (
              <div className="flex items-center gap-1">
                <button
                  onClick={deleteGoal}
                  className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5 hover:bg-red-100 transition"
                >
                  Delete goal
                </button>
                <button
                  onClick={() => setConfirmDelete(false)}
                  className="p-1.5 rounded-lg text-charcoal-soft hover:bg-charcoal/5 transition"
                  aria-label="Cancel delete"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmDelete(true)}
                className="p-2.5 rounded-xl text-charcoal-soft hover:text-red-600 hover:bg-red-50 transition"
                aria-label="Delete goal"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {goal.description && <p className="text-sm text-charcoal-soft leading-relaxed">{goal.description}</p>}

        {/* Status switcher */}
        <div className="flex flex-wrap gap-2 mt-5 pt-5 border-t border-charcoal/10">
          {(Object.keys(GOAL_STATUS_LABELS) as GoalStatus[]).map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition border ${
                goal.status === s
                  ? 'bg-charcoal text-cream border-charcoal'
                  : 'bg-cream text-charcoal-soft border-charcoal/15 hover:border-charcoal/30'
              }`}
            >
              {GOAL_STATUS_LABELS[s]}
            </button>
          ))}
        </div>
      </Card>

      {/* Progress summary */}
      <Card className="p-6">
        {goal.goal_type === 'quantitative' ? (
          <QuantSummary
            goal={goal}
            pct={pct}
            eta={eta}
            busy={busy}
            delta={delta}
            setDelta={setDelta}
            note={note}
            setNote={setNote}
            editingAmount={editingAmount}
            setEditingAmount={setEditingAmount}
            amountValue={amountValue}
            setAmountValue={setAmountValue}
            saveDirectAmount={saveDirectAmount}
            bump={bump}
            logNote={logNote}
          />
        ) : (
          <QualSummary
            goal={goal}
            doneMilestones={doneMilestones}
            totalMilestones={sortedMilestones.length}
            note={note}
            setNote={setNote}
            busy={busy}
            logNote={logNote}
          />
        )}
      </Card>

      {/* Milestones */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-charcoal">
            Milestones
            {sortedMilestones.length > 0 && (
              <span className="ml-2 font-normal text-charcoal-soft">
                {doneMilestones} of {sortedMilestones.length} done
              </span>
            )}
          </h3>
        </div>

        <div className="space-y-2">
          {sortedMilestones.map((m, i) => (
            <motion.div
              key={m.id}
              layout
              className="group flex items-center gap-3 rounded-xl bg-beige/50 border border-charcoal/10 px-4 py-3"
            >
              <button onClick={() => toggleMilestone(m)} aria-label={m.completed ? 'Mark incomplete' : 'Mark complete'}>
                {m.completed ? (
                  <Check className="w-5 h-5 text-sage-deep" />
                ) : (
                  <span className="block w-5 h-5 rounded-full border-2 border-charcoal/25 hover:border-sage-deep transition" />
                )}
              </button>
              {editingMilestoneId === m.id ? (
                <Input
                  autoFocus
                  value={milestoneEditTitle}
                  onChange={(e) => setMilestoneEditTitle(e.target.value)}
                  onBlur={renameMilestone}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') renameMilestone();
                    if (e.key === 'Escape') setEditingMilestoneId(null);
                  }}
                  className="flex-1 py-1.5 text-sm"
                />
              ) : (
                <span
                  onDoubleClick={() => {
                    setEditingMilestoneId(m.id);
                    setMilestoneEditTitle(m.title);
                  }}
                  className={`flex-1 text-sm ${m.completed ? 'text-charcoal-light line-through' : 'text-charcoal'}`}
                >
                  {m.title}
                </span>
              )}
              <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition">
                <button
                  onClick={() => moveMilestone(m, -1)}
                  disabled={i === 0}
                  className="p-1 rounded text-charcoal-soft hover:text-charcoal hover:bg-charcoal/5 disabled:opacity-30 transition"
                  aria-label="Move up"
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => moveMilestone(m, 1)}
                  disabled={i === sortedMilestones.length - 1}
                  className="p-1 rounded text-charcoal-soft hover:text-charcoal hover:bg-charcoal/5 disabled:opacity-30 transition"
                  aria-label="Move down"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => {
                    setEditingMilestoneId(m.id);
                    setMilestoneEditTitle(m.title);
                  }}
                  className="p-1 rounded text-charcoal-soft hover:text-charcoal hover:bg-charcoal/5 transition"
                  aria-label="Rename milestone"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => deleteMilestone(m.id)}
                  className="p-1 rounded text-charcoal-soft hover:text-red-600 hover:bg-red-50 transition"
                  aria-label="Delete milestone"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="flex gap-2 mt-4">
          <Input
            value={newMilestone}
            onChange={(e) => setNewMilestone(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addMilestone()}
            placeholder="Add a milestone, e.g. Finish chapter 3"
            className="flex-1"
          />
          <Button variant="secondary" onClick={addMilestone} disabled={!newMilestone.trim()}>
            <Plus className="w-4 h-4" />
          </Button>
        </div>
      </Card>

      {/* Activity timeline */}
      <Card className="p-6">
        <h3 className="text-sm font-semibold text-charcoal mb-4">Activity</h3>
        {timeline.length === 0 ? (
          <p className="text-sm text-charcoal-soft">
            No activity yet. Log progress above or link a daily check-in to this goal.
          </p>
        ) : (
          <div className="relative pl-5 space-y-4">
            <div className="absolute left-[5px] top-1.5 bottom-1.5 w-px bg-charcoal/10" />
            {timeline.map((item) =>
              item.kind === 'update' ? (
                <div key={item.u.id} className="relative group">
                  <span className="absolute -left-5 top-1.5 w-2.5 h-2.5 rounded-full bg-terracotta ring-4 ring-cream" />
                  {editingNoteId === item.u.id ? (
                    <div className="flex gap-2">
                      <Input
                        autoFocus
                        value={noteEditText}
                        onChange={(e) => setNoteEditText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') saveNoteEdit();
                          if (e.key === 'Escape') setEditingNoteId(null);
                        }}
                        className="flex-1 py-1.5 text-sm"
                      />
                      <button onClick={saveNoteEdit} className="p-1.5 text-sage-deep rounded-lg hover:bg-sage-light transition" aria-label="Save note">
                        <Check className="w-4 h-4" />
                      </button>
                      <button onClick={() => setEditingNoteId(null)} className="p-1.5 text-charcoal-soft rounded-lg hover:bg-charcoal/5 transition" aria-label="Cancel">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div>
                      <p className="text-sm text-charcoal">
                        {item.u.delta !== null && item.u.delta !== 0 && (
                          <span className={`font-semibold mr-1.5 ${Number(item.u.delta) > 0 ? 'text-sage-deep' : 'text-terracotta-deep'}`}>
                            {Number(item.u.delta) > 0 ? '+' : ''}
                            {item.u.delta}
                          </span>
                        )}
                        {item.u.note ?? (item.u.delta !== null ? 'Progress logged' : 'Note')}
                      </p>
                      <p className="text-xs text-charcoal-light mt-0.5">{formatDateTime(item.u.created_at)}</p>
                      <div className="flex gap-1 mt-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition">
                        <button
                          onClick={() => {
                            setEditingNoteId(item.u.id);
                            setNoteEditText(item.u.note ?? '');
                          }}
                          className="p-1 rounded text-charcoal-soft hover:text-charcoal hover:bg-charcoal/5 transition"
                          aria-label="Edit note"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => deleteUpdate(item.u.id)}
                          className="p-1 rounded text-charcoal-soft hover:text-red-600 hover:bg-red-50 transition"
                          aria-label="Delete entry"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div key={item.r.id} className="relative">
                  <span className="absolute -left-5 top-1.5 w-2.5 h-2.5 rounded-full bg-lavender-deep ring-4 ring-cream" />
                  <p className="text-sm text-charcoal">{item.r.content}</p>
                  <p className="text-xs text-charcoal-light mt-0.5 flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-lavender/60 text-lavender-deep px-2 py-0.5 text-[10px] font-medium">
                      <Sparkles className="w-2.5 h-2.5" />
                      daily check-in
                    </span>
                    {formatDateTime(item.r.created_at)}
                  </p>
                </div>
              )
            )}
          </div>
        )}
      </Card>
    </div>
  );
}

function QuantSummary({
  goal,
  pct,
  eta,
  busy,
  delta,
  setDelta,
  note,
  setNote,
  editingAmount,
  setEditingAmount,
  amountValue,
  setAmountValue,
  saveDirectAmount,
  bump,
  logNote,
}: {
  goal: Goal;
  pct: number | null;
  eta: string | null;
  busy: boolean;
  delta: string;
  setDelta: (v: string) => void;
  note: string;
  setNote: (v: string) => void;
  editingAmount: boolean;
  setEditingAmount: (v: boolean) => void;
  amountValue: string;
  setAmountValue: (v: string) => void;
  saveDirectAmount: () => void;
  bump: (amount: number) => void;
  logNote: () => void;
}) {
  const remaining =
    goal.target_amount != null && goal.target_amount > 0 ? Math.max(0, goal.target_amount - goal.current_amount) : null;

  return (
    <div>
      <div className="flex items-center gap-3 mb-4">
        {editingAmount ? (
          <div className="flex items-center gap-2">
            <Input
              autoFocus
              type="number"
              min="0"
              value={amountValue}
              onChange={(e) => setAmountValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') saveDirectAmount();
                if (e.key === 'Escape') setEditingAmount(false);
              }}
              className="w-28 py-1.5"
            />
            <button onClick={saveDirectAmount} className="p-1.5 text-sage-deep rounded-lg hover:bg-sage-light transition" aria-label="Save amount">
              <Check className="w-4 h-4" />
            </button>
            <button onClick={() => setEditingAmount(false)} className="p-1.5 text-charcoal-soft rounded-lg hover:bg-charcoal/5 transition" aria-label="Cancel">
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={() => setEditingAmount(true)}
            className="text-4xl font-extrabold text-charcoal hover:text-terracotta-deep transition group flex items-baseline gap-1"
            title="Click to edit"
          >
            {goal.current_amount}
            {goal.unit && <span className="text-lg font-semibold text-charcoal-soft">{goal.unit}</span>}
            <Pencil className="w-3.5 h-3.5 text-charcoal-light opacity-0 group-hover:opacity-100 transition" />
          </button>
        )}
        {goal.target_amount != null && goal.target_amount > 0 && (
          <span className="text-charcoal-soft text-sm">
            of {goal.target_amount} {goal.unit ?? ''}
          </span>
        )}
      </div>

      {pct !== null ? (
        <div>
          <ProgressBar pct={pct} color={goal.status === 'completed' ? '#6F8467' : '#D99A7C'} />
          <div className="flex flex-wrap items-baseline justify-between gap-2 mt-2.5">
            <p className="text-sm font-semibold text-charcoal">
              {Math.round(pct)}% complete
              {remaining !== null && (
                <span className="font-normal text-charcoal-soft"> · {remaining} {goal.unit ?? ''} remaining</span>
              )}
            </p>
            {eta && (
              <p className="text-xs text-charcoal-soft flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                At your pace, you may finish around {eta}
              </p>
            )}
          </div>
        </div>
      ) : (
        <p className="text-sm text-charcoal-soft">No target set — edit the goal to add one and unlock progress tracking.</p>
      )}

      <div className="mt-6 pt-5 border-t border-charcoal/10">
        <p className="text-xs font-semibold text-charcoal-soft mb-3">Log progress</p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => bump(-1)}
            disabled={busy || goal.current_amount <= 0}
            className="w-10 h-10 rounded-xl border border-charcoal/15 bg-cream flex items-center justify-center text-charcoal hover:border-charcoal/30 disabled:opacity-40 transition"
            aria-label="Decrease by 1"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            onClick={() => bump(1)}
            disabled={busy}
            className="w-10 h-10 rounded-xl border border-charcoal/15 bg-cream flex items-center justify-center text-charcoal hover:border-charcoal/30 disabled:opacity-40 transition"
            aria-label="Increase by 1"
          >
            <Plus className="w-4 h-4" />
          </button>
          <Input
            type="number"
            value={delta}
            onChange={(e) => setDelta(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                const n = parseFloat(delta);
                if (!isNaN(n) && n !== 0) {
                  bump(n);
                  setDelta('');
                }
              }
            }}
            placeholder="Add amount"
            className="w-28"
          />
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && (parseFloat(delta) ? bump(parseFloat(delta)) : logNote())}
            placeholder="Note (optional)"
            className="flex-1 min-w-[10rem]"
          />
          <Button
            onClick={() => {
              const n = parseFloat(delta);
              if (!isNaN(n) && n !== 0) {
                bump(n);
                setDelta('');
              } else {
                logNote();
              }
            }}
            disabled={busy}
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            Log
          </Button>
        </div>
      </div>
    </div>
  );
}

function QualSummary({
  goal,
  doneMilestones,
  totalMilestones,
  note,
  setNote,
  busy,
  logNote,
}: {
  goal: Goal;
  doneMilestones: number;
  totalMilestones: number;
  note: string;
  setNote: (v: string) => void;
  busy: boolean;
  logNote: () => void;
}) {
  return (
    <div>
      <p className="text-4xl font-extrabold text-charcoal mb-1">{GOAL_STATUS_LABELS[goal.status]}</p>
      <p className="text-sm text-charcoal-soft mb-4">
        {totalMilestones > 0
          ? `${doneMilestones} of ${totalMilestones} milestones done`
          : 'Ongoing journey — progress here is yours to define. No forced percentages.'}
      </p>

      <div className="mt-6 pt-5 border-t border-charcoal/10">
        <p className="text-xs font-semibold text-charcoal-soft mb-3">Add a reflection or update</p>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && logNote()}
            placeholder="What moved forward today?"
            className="flex-1 min-w-[12rem]"
          />
          <Button onClick={logNote} disabled={busy || !note.trim()}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            Log
          </Button>
        </div>
      </div>
    </div>
  );
}
