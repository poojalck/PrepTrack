import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/lib/supabase';
import { nextAreaColor, type PrepArea } from '@/lib/types';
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
    const color = nextAreaColor(areas.map((a) => a.color));
    const { data, error } = await supabase
      .from('prep_areas')
      .insert({ name, color })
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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-charcoal/40 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 40 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-cream border border-charcoal/10 rounded-t-2xl sm:rounded-2xl p-6 shadow-pop max-h-[85vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-charcoal">Your preparation areas</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-charcoal-soft hover:text-charcoal hover:bg-charcoal/5 transition"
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
                className="flex items-center gap-3 rounded-xl bg-ivory border border-charcoal/10 px-4 py-3"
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
                      className="flex-1 bg-transparent text-charcoal text-sm focus:outline-none border-b border-terracotta"
                    />
                    <button
                      onClick={() => rename(area)}
                      className="p-1.5 rounded-lg text-sage-deep hover:bg-sage-light transition"
                      aria-label="Save name"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setEditingId(null)}
                      className="p-1.5 rounded-lg text-charcoal-soft hover:bg-charcoal/5 transition"
                      aria-label="Cancel"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </>
                ) : deletingId === area.id ? (
                  <>
                    <span className="flex-1 text-sm text-charcoal-soft">
                      Delete "{area.name}"? Reflections and goals are kept.
                    </span>
                    <button
                      onClick={() => remove(area)}
                      className="text-xs font-medium text-red-600 hover:text-red-700 px-2 py-1 rounded-lg hover:bg-red-50 transition"
                    >
                      Delete
                    </button>
                    <button
                      onClick={() => setDeletingId(null)}
                      className="text-xs font-medium text-charcoal-soft hover:text-charcoal px-2 py-1 rounded-lg hover:bg-charcoal/5 transition"
                    >
                      Keep
                    </button>
                  </>
                ) : (
                  <>
                    <span className="flex-1 text-sm text-charcoal truncate">{area.name}</span>
                    <button
                      onClick={() => {
                        setEditingId(area.id);
                        setEditName(area.name);
                      }}
                      className="p-1.5 rounded-lg text-charcoal-soft hover:text-charcoal hover:bg-charcoal/5 transition"
                      aria-label={`Rename ${area.name}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeletingId(area.id)}
                      className="p-1.5 rounded-lg text-charcoal-soft hover:text-red-600 hover:bg-red-50 transition"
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
          <p className="text-sm text-charcoal-soft text-center py-6">
            No areas yet. Create your first one below, or skip areas entirely —
            everything works without them.
          </p>
        )}

        <div className="flex gap-2 mt-5">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && add()}
            placeholder="New area, e.g. Operating Systems"
            className="flex-1 rounded-xl bg-ivory border border-charcoal/15 px-4 py-2.5 text-sm text-charcoal placeholder-charcoal-light focus:outline-none focus:ring-2 focus:ring-terracotta/50 focus:border-terracotta transition"
          />
          <button
            onClick={add}
            disabled={busy || !newName.trim()}
            className="rounded-xl bg-terracotta px-4 text-cream disabled:opacity-40 transition active:scale-95 hover:bg-terracotta-deep"
            aria-label="Add area"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <p className="mt-3 text-xs text-charcoal-light">
          Areas are yours alone — simple names, your own words. Colors are assigned automatically.
        </p>
      </motion.div>
    </div>
  );
}
