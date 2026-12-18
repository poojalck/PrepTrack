import { useState } from 'react';
import { motion } from 'framer-motion';
import { supabase } from '@/lib/supabase';
import { nextAreaColor, AREA_COLORS } from '@/lib/types';
import { Flame, Plus, X, ArrowRight, Sparkles } from 'lucide-react';

interface OnboardingProps {
  userId: string;
  onDone: () => void;
}

export default function Onboarding({ onDone }: OnboardingProps) {
  const [aspiration, setAspiration] = useState('');
  const [areas, setAreas] = useState<string[]>([]);
  const [newArea, setNewArea] = useState('');
  const [busy, setBusy] = useState(false);

  const addArea = () => {
    const name = newArea.trim();
    if (!name || areas.length >= AREA_COLORS.length) return;
    setAreas([...areas, name]);
    setNewArea('');
  };

  const finish = async () => {
    setBusy(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const trimmed = aspiration.trim();
    await supabase
      .from('profiles')
      .upsert({
        id: user.id,
        career_aspiration: trimmed || null,
        onboarded: true,
      });

    if (areas.length > 0) {
      await supabase.from('prep_areas').insert(
        areas.map((name, i) => ({
          name,
          color: nextAreaColor(areas.slice(0, i).map((_, j) => AREA_COLORS[j % AREA_COLORS.length])),
        }))
      );
    }
    onDone();
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden">
      <div className="absolute top-0 left-1/4 w-96 h-96 rounded-full bg-peach blur-3xl opacity-50" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 rounded-full bg-lavender blur-3xl opacity-40" />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative w-full max-w-lg bg-cream border border-charcoal/10 rounded-2xl p-8 shadow-card"
      >
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-terracotta to-peach-deep flex items-center justify-center">
            <Flame className="w-5 h-5 text-cream" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-charcoal">Welcome to PrepTrack</h1>
            <p className="text-sm text-charcoal-soft">
              Optional setup — you can skip all of this.
            </p>
          </div>
        </div>

        <label htmlFor="aspiration" className="block text-sm font-medium text-charcoal mb-2">
          <Sparkles className="w-4 h-4 inline-block mr-1.5 -mt-0.5 text-terracotta-deep" />
          What are you preparing for? (optional)
        </label>
        <input
          id="aspiration"
          type="text"
          value={aspiration}
          onChange={(e) => setAspiration(e.target.value)}
          placeholder="e.g. Software engineer, Data analyst, Designer..."
          className="w-full rounded-xl bg-ivory border border-charcoal/15 px-4 py-3 text-charcoal placeholder-charcoal-light focus:outline-none focus:ring-2 focus:ring-terracotta/50 focus:border-terracotta transition"
        />

        <label htmlFor="area-name" className="block text-sm font-medium text-charcoal mt-6 mb-2">
          Add your preparation areas (optional)
        </label>
        <div className="flex gap-2">
          <input
            id="area-name"
            type="text"
            value={newArea}
            onChange={(e) => setNewArea(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addArea())}
            placeholder="e.g. Python, Projects, Financial Analysis..."
            className="flex-1 rounded-xl bg-ivory border border-charcoal/15 px-4 py-2.5 text-charcoal placeholder-charcoal-light focus:outline-none focus:ring-2 focus:ring-terracotta/50 focus:border-terracotta transition"
          />
          <button
            type="button"
            onClick={addArea}
            className="rounded-xl bg-beige border border-charcoal/15 hover:border-charcoal/30 px-4 text-charcoal transition"
            aria-label="Add area"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {areas.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-3">
            {areas.map((name, i) => (
              <motion.span
                key={name}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium text-charcoal"
                style={{ backgroundColor: `${AREA_COLORS[i % AREA_COLORS.length]}33`, border: `1px solid ${AREA_COLORS[i % AREA_COLORS.length]}55` }}
              >
                {name}
                <button onClick={() => setAreas(areas.filter((a) => a !== name))} aria-label={`Remove ${name}`}>
                  <X className="w-3.5 h-3.5 opacity-60 hover:opacity-100" />
                </button>
              </motion.span>
            ))}
          </div>
        )}

        <button
          onClick={finish}
          disabled={busy}
          className="mt-8 w-full flex items-center justify-center gap-2 rounded-xl bg-terracotta px-4 py-3 font-semibold text-cream hover:bg-terracotta-deep active:scale-[0.98] transition disabled:opacity-50 shadow-sm"
        >
          Start writing reflections
          <ArrowRight className="w-4 h-4" />
        </button>

        <button
          onClick={onDone}
          className="mt-3 w-full text-sm text-charcoal-light hover:text-charcoal transition"
        >
          Skip setup
        </button>
      </motion.div>
    </div>
  );
}
