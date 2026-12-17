import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/lib/supabase';
import { todayISO, type PrepArea } from '@/lib/types';
import { Check, Loader2, Sparkles } from 'lucide-react';

interface CheckInCardProps {
  areas: PrepArea[];
  onSaved: () => void;
  alreadyLoggedToday: boolean;
}

export default function CheckInCard({ areas, onSaved, alreadyLoggedToday }: CheckInCardProps) {
  const [content, setContent] = useState('');
  const [areaId, setAreaId] = useState<string>('');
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
      user_id: user.id,
      content: text,
      area_id: areaId || null,
      entry_date: todayISO(),
    });
    if (err) {
      setError('Something went wrong. Please try again.');
      setBusy(false);
      return;
    }
    setContent('');
    setAreaId('');
    setSaved(true);
    setBusy(false);
    onSaved();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="relative overflow-hidden rounded-3xl border border-white/10 bg-slate-900/70 backdrop-blur-xl shadow-2xl"
    >
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/60 to-transparent" />

      <div className="p-6 sm:p-8">
        <AnimatePresence mode="wait">
          {saved ? (
            <motion.div
              key="saved"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="flex items-center gap-3 py-6"
            >
              <div className="w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center shrink-0">
                <Check className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <p className="font-semibold text-white">Logged.</p>
                <p className="text-sm text-slate-400">
                  See you tomorrow — or write another anytime.
                </p>
              </div>
            </motion.div>
          ) : (
            <motion.div key="form" exit={{ opacity: 0, y: -8 }}>
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <p className="text-sm font-medium text-slate-400">
                  {alreadyLoggedToday ? 'Another reflection for today' : 'Daily check-in'}
                </p>
              </div>

              <h2 className="text-lg sm:text-xl font-semibold text-white leading-snug mb-4">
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
                className="w-full resize-none rounded-2xl bg-white/5 border border-white/10 px-4 py-3 text-white placeholder-slate-500 leading-relaxed focus:outline-none focus:ring-2 focus:ring-amber-400/60 focus:border-transparent transition"
              />

              <div className="flex flex-col sm:flex-row sm:items-center gap-3 mt-4">
                {areas.length > 0 && (
                  <select
                    value={areaId}
                    onChange={(e) => setAreaId(e.target.value)}
                    className="rounded-xl bg-white/5 border border-white/10 px-3 py-2.5 text-sm text-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-400/60 transition"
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
                <button
                  onClick={save}
                  disabled={!content.trim() || busy}
                  className="sm:ml-auto flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-6 py-2.5 font-semibold text-slate-950 hover:opacity-90 active:scale-[0.98] disabled:opacity-40 transition"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  Save
                </button>
              </div>

              {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
