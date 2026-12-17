import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { formatDate, relativeDay, type PrepArea, type Reflection } from '@/lib/types';
import { supabase } from '@/lib/supabase';
import { Pencil, Trash2, Check, X, CalendarDays, Filter } from 'lucide-react';

interface TimelineProps {
  reflections: Reflection[];
  areas: PrepArea[];
  onDataChanged: () => void;
}

export default function Timeline({ reflections, areas, onDataChanged }: TimelineProps) {
  const [filter, setFilter] = useState<string>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [editArea, setEditArea] = useState<string>('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const areaById = useMemo(() => {
    const map = new Map<string, PrepArea>();
    areas.forEach((a) => map.set(a.id, a));
    return map;
  }, [areas]);

  const filtered = useMemo(
    () => (filter === 'all' ? reflections : reflections.filter((r) => r.area_id === filter)),
    [reflections, filter]
  );

  const grouped = useMemo(() => {
    const groups = new Map<string, Reflection[]>();
    filtered.forEach((r) => {
      const list = groups.get(r.entry_date) ?? [];
      list.push(r);
      groups.set(r.entry_date, list);
    });
    return [...groups.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [filtered]);

  const saveEdit = async (r: Reflection) => {
    const text = editText.trim();
    if (!text) return;
    const { error } = await supabase
      .from('reflections')
      .update({ content: text, area_id: editArea || null })
      .eq('id', r.id);
    if (!error) {
      setEditingId(null);
      onDataChanged();
    }
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from('reflections').delete().eq('id', id);
    if (!error) {
      setDeletingId(null);
      onDataChanged();
    }
  };

  return (
    <div>
      {areas.length > 0 && (
        <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-1 -mx-1 px-1">
          <Filter className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <FilterChip label="All" active={filter === 'all'} onClick={() => setFilter('all')} />
          {areas.map((a) => (
            <FilterChip
              key={a.id}
              label={a.name}
              color={a.color}
              active={filter === a.id}
              onClick={() => setFilter(a.id)}
            />
          ))}
        </div>
      )}

      {grouped.length === 0 ? (
        <div className="text-center py-16 text-slate-500">
          <CalendarDays className="w-10 h-10 mx-auto mb-3 opacity-50" />
          <p className="text-sm">
            {reflections.length === 0
              ? 'Your reflections will appear here. Write your first one above.'
              : 'No reflections match this filter yet.'}
          </p>
        </div>
      ) : (
        <div className="relative pl-6 space-y-8">
          <div className="absolute left-[7px] top-2 bottom-2 w-px bg-gradient-to-b from-amber-400/50 via-white/10 to-transparent" />
          {grouped.map(([date, entries]) => (
            <div key={date}>
              <div className="relative flex items-center gap-2 mb-3">
                <span className="absolute -left-6 w-3.5 h-3.5 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 ring-4 ring-slate-950" />
                <span className="text-sm font-semibold text-white">
                  {relativeDay(date) === formatDate(date) ? (
                    formatDate(date)
                  ) : (
                    <>
                      {relativeDay(date)}{' '}
                      <span className="font-normal text-slate-500">· {formatDate(date)}</span>
                    </>
                  )}
                </span>
              </div>
              <div className="space-y-3">
                <AnimatePresence>
                  {entries.map((r) => {
                    const area = r.area_id ? areaById.get(r.area_id) : undefined;
                    return (
                      <motion.div
                        key={r.id}
                        layout
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.97 }}
                        className="group rounded-2xl border border-white/10 bg-white/5 p-4 hover:border-white/20 transition"
                      >
                        {editingId === r.id ? (
                          <div className="space-y-3">
                            <textarea
                              value={editText}
                              onChange={(e) => setEditText(e.target.value)}
                              rows={3}
                              className="w-full resize-none rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-amber-400/60"
                            />
                            {areas.length > 0 && (
                              <select
                                value={editArea}
                                onChange={(e) => setEditArea(e.target.value)}
                                className="rounded-lg bg-white/5 border border-white/10 px-3 py-1.5 text-xs text-slate-300 focus:outline-none"
                              >
                                <option value="" className="bg-slate-900">
                                  No specific area
                                </option>
                                {areas.map((a) => (
                                  <option key={a.id} value={a.id} className="bg-slate-900">
                                    {a.name}
                                  </option>
                                ))}
                              </select>
                            )}
                            <div className="flex gap-2 justify-end">
                              <button
                                onClick={() => setEditingId(null)}
                                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition"
                                aria-label="Cancel edit"
                              >
                                <X className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => saveEdit(r)}
                                className="p-2 rounded-lg text-emerald-400 hover:bg-emerald-400/10 transition"
                                aria-label="Save edit"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ) : deletingId === r.id ? (
                          <div className="flex items-center justify-between gap-3">
                            <p className="text-sm text-slate-300">Delete this reflection?</p>
                            <div className="flex gap-2">
                              <button
                                onClick={() => setDeletingId(null)}
                                className="text-xs font-medium text-slate-400 hover:text-white px-2 py-1 rounded-lg hover:bg-white/10 transition"
                              >
                                Keep
                              </button>
                              <button
                                onClick={() => remove(r.id)}
                                className="text-xs font-medium text-red-400 hover:text-red-300 px-2 py-1 rounded-lg hover:bg-red-400/10 transition"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-wrap">
                              {r.content}
                            </p>
                            <div className="flex items-center justify-between mt-3">
                              {area ? (
                                <span
                                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs"
                                  style={{
                                    backgroundColor: `${area.color}22`,
                                    color: area.color,
                                    border: `1px solid ${area.color}44`,
                                  }}
                                >
                                  {area.name}
                                </span>
                              ) : (
                                <span />
                              )}
                              <div className="flex gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition">
                                <button
                                  onClick={() => {
                                    setEditingId(r.id);
                                    setEditText(r.content);
                                    setEditArea(r.area_id ?? '');
                                  }}
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-white hover:bg-white/10 transition"
                                  aria-label="Edit reflection"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => setDeletingId(r.id)}
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-400/10 transition"
                                  aria-label="Delete reflection"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </>
                        )}
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function FilterChip({
  label,
  active,
  onClick,
  color,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  color?: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition border ${
        active
          ? 'text-slate-950 bg-gradient-to-r from-amber-400 to-orange-500 border-transparent'
          : 'text-slate-400 border-white/10 bg-white/5 hover:text-white hover:border-white/20'
      }`}
      style={!active && color ? { color, borderColor: `${color}44`, backgroundColor: `${color}14` } : undefined}
    >
      {label}
    </button>
  );
}
