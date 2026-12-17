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

export const AREA_COLORS = [
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#ec4899',
  '#14b8a6',
  '#f97316',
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
