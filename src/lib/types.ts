export interface PrepArea {
  id: string;
  name: string;
  color: string;
  created_at: string;
}

export interface Reflection {
  id: string;
  content: string;
  area_id: string | null;
  goal_id: string | null;
  entry_date: string;
  created_at: string;
  updated_at: string;
}

export interface Milestone {
  id: string;
  title: string;
  achieved: boolean;
  achieved_at: string | null;
  created_at: string;
}

export interface Profile {
  id: string;
  career_aspiration: string | null;
  onboarded: boolean;
}

export type GoalType = 'quantitative' | 'qualitative';

export type GoalStatus = 'not_started' | 'in_progress' | 'completed' | 'on_hold';

export const GOAL_STATUS_LABELS: Record<GoalStatus, string> = {
  not_started: 'Not started',
  in_progress: 'In progress',
  completed: 'Completed',
  on_hold: 'On hold',
};

export const GOAL_STATUS_COLORS: Record<GoalStatus, { bg: string; text: string; border: string }> = {
  not_started: { bg: '#EAE3D5', text: '#6B6A62', border: '#D9D2C3' },
  in_progress: { bg: '#DCE4D7', text: '#6F8467', border: '#C4D1BD' },
  completed: { bg: '#F3D6C5', text: '#A85F3C', border: '#EBC4AE' },
  on_hold: { bg: '#DCD5EB', text: '#9488B8', border: '#CBC2DF' },
};

export interface Goal {
  id: string;
  title: string;
  description: string | null;
  goal_type: GoalType;
  target_amount: number | null;
  current_amount: number;
  unit: string | null;
  status: GoalStatus;
  deadline: string | null;
  area_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface GoalUpdate {
  id: string;
  goal_id: string;
  delta: number | null;
  note: string | null;
  entry_date: string;
  created_at: string;
}

export interface GoalMilestone {
  id: string;
  goal_id: string;
  title: string;
  position: number;
  completed: boolean;
  completed_at: string | null;
  created_at: string;
}

export const AREA_COLORS = [
  '#D99A7C',
  '#A8B9A0',
  '#9488B8',
  '#DFA580',
  '#6F8467',
  '#C89AB8',
  '#8FB0C9',
  '#C9A96A',
] as const;

export function nextAreaColor(usedColors: string[]): string {
  const available = AREA_COLORS.find((c) => !usedColors.includes(c));
  return available ?? AREA_COLORS[usedColors.length % AREA_COLORS.length];
}

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDate(dateISO: string): string {
  const [y, m, d] = dateISO.split('-').map(Number);
  const date = new Date(y, (m ?? 1) - 1, d ?? 1);
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
  });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function relativeDay(dateISO: string): string {
  const today = todayISO();
  const yesterday = (() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${m}-${day}`;
  })();
  if (dateISO === today) return 'Today';
  if (dateISO === yesterday) return 'Yesterday';
  return formatDate(dateISO);
}

export function daysUntil(dateISO: string): number {
  const target = new Date(dateISO + 'T00:00:00').getTime();
  const today = new Date(todayISO() + 'T00:00:00').getTime();
  return Math.round((target - today) / 86400000);
}

export function goalProgressPct(goal: Goal): number | null {
  if (goal.goal_type !== 'quantitative' || !goal.target_amount || goal.target_amount <= 0) return null;
  return Math.max(0, Math.min(100, (goal.current_amount / goal.target_amount) * 100));
}

export function estimateCompletion(goal: Goal, updates: GoalUpdate[]): string | null {
  if (goal.goal_type !== 'quantitative' || !goal.target_amount || goal.target_amount <= 0) return null;
  if (goal.current_amount >= goal.target_amount) return null;

  const dated = updates.filter((u) => u.entry_date && u.delta !== null && u.delta > 0);
  if (dated.length < 3) return null;
  const distinctDays = new Set(dated.map((u) => u.entry_date));
  if (distinctDays.size < 3) return null;

  const times = [...distinctDays].map((d) => new Date(d + 'T00:00:00').getTime());
  const first = Math.min(...times);
  const last = Math.max(...times);
  const spanDays = Math.max(1, Math.round((last - first) / 86400000));

  const totalDelta = dated.reduce((s, u) => s + Number(u.delta), 0);
  const pace = totalDelta / spanDays;
  if (pace <= 0) return null;

  const remaining = goal.target_amount - goal.current_amount;
  const daysLeft = Math.ceil(remaining / pace);
  const eta = new Date(Date.now() + daysLeft * 86400000);
  return eta.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
}
