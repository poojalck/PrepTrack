import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/lib/supabase';
import { nextAreaColor, AREA_COLORS, type PrepArea } from '@/lib/types';
import { Plus, X, Pencil, Check, Trash2 } from 'lucide-react';

interface AreasManagerProps {
  areas: PrepArea[];
  onAreasChanged: (areas: PrepArea[]) => void;
  onClose: () => void;
}

export default function AreasManager({ areas, onAreasChanged, onClose }: AreasManagerProps) {
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const add = async () => {
    const name = newName.trim();
    if (!name || busy) return;
    setBusy(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const color = nextAreaColor(areas.map((a) => a.color));
    const { data, error } = await supabase
      .from('prep_areas')
      .insert({ user_id: user.id, name, color })
      .select();
    if (!error && data) {
      onAreasChanged([...areas, ...data]);
      setNewName('');
    }
    setBusy(false);
  };

  const rename = async (area: PrepArea) => {
    const name = editName.trim();
    if (!name || busy) return;
    setBusy(true);
    const { data, error } = await supabase
      .from('prep_areas')
      .update({ name })
      .eq('id', area.id)
      .select();
    if (!error && data) onAreasChanged(areas.map((a) => (a.id === area.id ? data[0] : a)));
    setEditingId(null);
    setBusy(false);
  };

  const remove = async (area: PrepArea) => {
    if (busy) return;
    setBusy(true);
    const { error } = await supabase.from('prep_areas').delete().eq('id', area.id);
    if (!error) onAreasChanged(areas.filter((a) => a.id !== area.id));
    setDeletingId(null);
    setBusy(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 40 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-slate-900 border border-white/10 rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl max-h-[85vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-white">Your preparation areas</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2">
          <AnimatePresence>
            {areas.map((area) => (
              <motion.div
                key={area.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="flex items-center gap-3 rounded-xl bg-white/5 border border-white/10 px-4 py-3"
              >
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: area.color }}
                />
                {editingId === area.id ? (
                  <>
                    <input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') rename(area);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      autoFocus
                      className="flex-1 bg-transparent text-white text-sm focus:outline-none border-b border-amber-400/60"
                    />
                    <button
                      onClick={() => rename(area)}
                      className="p-1.5 rounded-lg text-emerald-400 hover:bg-emerald-400/10 transition"
                      aria-label="Save name"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setEditingId(null)}
                      className="p-1.5 rounded-lg text-slate-400 hover:bg-white/10 transition"
                      aria-label="Cancel"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </>
                ) : deletingId === area.id ? (
                  <>
                    <span className="flex-1 text-sm text-slate-300">
                      Delete "{area.name}"? Reflections are kept.
                    </span>
                    <button
                      onClick={() => remove(area)}
                      className="text-xs font-medium text-red-400 hover:text-red-300 px-2 py-1 rounded-lg hover:bg-red-400/10 transition"
                    >
                      Delete
                    </button>
                    <button
                      onClick={() => setDeletingId(null)}
                      className="text-xs font-medium text-slate-400 hover:text-white px-2 py-1 rounded-lg hover:bg-white/10 transition"
                    >
                      Keep
                    </button>
                  </>
                ) : (
                  <>
                    <span className="flex-1 text-sm text-white truncate">{area.name}</span>
                    <button
                      onClick={() => {
                        setEditingId(area.id);
                        setEditName(area.name);
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition"
                      aria-label={`Rename ${area.name}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeletingId(area.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-400/10 transition"
                      aria-label={`Delete ${area.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {areas.length === 0 && (
          <p className="text-sm text-slate-500 text-center py-6">
            No areas yet. Create your first one below, or skip areas entirely —
            reflections work without them.
          </p>
        )}

        <div className="flex gap-2 mt-5">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && add()}
            placeholder="New area, e.g. Operating Systems"
            className="flex-1 rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400/60 focus:border-transparent transition"
          />
          <button
            onClick={add}
            disabled={busy || !newName.trim()}
            className="rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-4 text-slate-950 disabled:opacity-40 transition active:scale-95"
            aria-label="Add area"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <p className="mt-3 text-xs text-slate-500">
          Areas are yours alone — simple names, your own words. Suggested color pool:{' '}
          {AREA_COLORS.length} shades assigned automatically.
        </p>
      </motion.div>
    </div>
  );
}
