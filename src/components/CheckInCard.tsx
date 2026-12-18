import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/lib/supabase';
import { todayISO, type Goal, type PrepArea } from '@/lib/types';
import { Check, Loader2, Sparkles } from 'lucide-react';

interface CheckInCardProps {
  areas: PrepArea[];
  goals?: Goal[];
  onSaved: () => void;
  alreadyLoggedToday: boolean;
}

export default function CheckInCard({ areas, goals = [], onSaved, alreadyLoggedToday }: CheckInCardProps) {
  const [content, setContent] = useState('');
  const [areaId, setAreaId] = useState<string>('');
  const [goalId, setGoalId] = useState<string>('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (saved) {
      const t = setTimeout(() => setSaved(false), 2600);
      return () => clearTimeout(t);
    }
  }, [saved]);

  const save = async () => {
    const text = content.trim();
    if (!text || busy) return;
    setBusy(true);
    setError(null);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const { error: err } = await supabase.from('reflections').insert({
      content: text,
      area_id: areaId || null,
      goal_id: goalId || null,
      entry_date: todayISO(),
    });
    if (err) {
      setError('Something went wrong. Please try again.');
      setBusy(false);
      return;
    }
    setContent('');
    setAreaId('');
    setGoalId('');
    setSaved(true);
    setBusy(false);
    onSaved();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="relative overflow-hidden rounded-2xl border border-charcoal/10 bg-cream shadow-card"
    >
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-terracotta via-peach-deep to-lavender" />

      <div className="p-6 sm:p-7">
        <AnimatePresence mode="wait">
          {saved ? (
            <motion.div
              key="saved"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="flex items-center gap-3 py-6"
            >
              <div className="w-10 h-10 rounded-full bg-sage-light border border-sage flex items-center justify-center shrink-0">
                <Check className="w-5 h-5 text-sage-deep" />
              </div>
              <div>
                <p className="font-semibold text-charcoal">Logged.</p>
                <p className="text-sm text-charcoal-soft">
                  See you tomorrow — or write another anytime.
                </p>
              </div>
            </motion.div>
          ) : (
            <motion.div key="form" exit={{ opacity: 0, y: -8 }}>
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-4 h-4 text-terracotta-deep" />
                <p className="text-xs font-semibold uppercase tracking-wide text-charcoal-soft">
                  {alreadyLoggedToday ? 'Another reflection for today' : 'Daily check-in'}
                </p>
              </div>

              <h2 className="text-lg sm:text-xl font-semibold text-charcoal leading-snug mb-4">
                What did you learn or accomplish today?
              </h2>

              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') save();
                }}
                rows={3}
                placeholder="One sentence is enough..."
                className="w-full resize-none rounded-xl bg-ivory border border-charcoal/15 px-4 py-3 text-charcoal placeholder-charcoal-light leading-relaxed focus:outline-none focus:ring-2 focus:ring-terracotta/50 focus:border-terracotta transition"
              />

              <div className="flex flex-col sm:flex-row sm:items-center gap-3 mt-4">
                {areas.length > 0 && (
                  <select
                    value={areaId}
                    onChange={(e) => setAreaId(e.target.value)}
                    className="rounded-xl bg-ivory border border-charcoal/15 px-3 py-2 text-sm text-charcoal-soft focus:outline-none focus:ring-2 focus:ring-terracotta/50 transition"
                  >
                    <option value="">No specific area</option>
                    {areas.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                )}
                {goals.length > 0 && (
                  <select
                    value={goalId}
                    onChange={(e) => setGoalId(e.target.value)}
                    className="rounded-xl bg-ivory border border-charcoal/15 px-3 py-2 text-sm text-charcoal-soft focus:outline-none focus:ring-2 focus:ring-terracotta/50 transition"
                  >
                    <option value="">No specific goal</option>
                    {goals.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.title}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  onClick={save}
                  disabled={!content.trim() || busy}
                  className="sm:ml-auto flex items-center justify-center gap-2 rounded-xl bg-terracotta px-6 py-2.5 font-semibold text-cream hover:bg-terracotta-deep active:scale-[0.98] disabled:opacity-40 transition shadow-sm"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  Save
                </button>
              </div>

              {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
