import { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/lib/supabase';
import type { Milestone, PrepArea, Profile, Reflection } from '@/lib/types';
import { todayISO } from '@/lib/types';
import Auth from '@/components/Auth';
import Onboarding from '@/components/Onboarding';
import CheckInCard from '@/components/CheckInCard';
import Timeline from '@/components/Timeline';
import Analytics from '@/components/Analytics';
import AreasManager from '@/components/AreasManager';
import { Flame, LayoutDashboard, History, BarChart3, Settings, Loader2, FolderPlus, Quote } from 'lucide-react';

type View = 'dashboard' | 'timeline' | 'analytics';

function App() {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<boolean>(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [areas, setAreas] = useState<PrepArea[]>([]);
  const [reflections, setReflections] = useState<Reflection[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [view, setView] = useState<View>('dashboard');
  const [showAreas, setShowAreas] = useState(false);
  const [refocusCheckIn, setRefocusCheckIn] = useState(0);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(!!data.session);
      setLoading(false);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(!!s);
    });
    return () => subscription.unsubscribe();
  }, []);

  const loadAll = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const [profileRes, areasRes, reflectionsRes, milestonesRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
      supabase.from('prep_areas').select('*').order('created_at'),
      supabase.from('reflections').select('*').order('entry_date', { ascending: false }).order('created_at', { ascending: false }).limit(1000),
      supabase.from('milestones').select('*').order('created_at', { ascending: false }),
    ]);

    if (profileRes.data) setProfile(profileRes.data);
    if (areasRes.data) setAreas(areasRes.data);
    if (reflectionsRes.data) setReflections(reflectionsRes.data);
    if (milestonesRes.data) setMilestones(milestonesRes.data);
  }, []);

  useEffect(() => {
    if (session) loadAll();
  }, [session, loadAll]);

  const signOut = async () => {
    await supabase.auth.signOut();
    setSession(false);
    setProfile(null);
    setAreas([]);
    setReflections([]);
    setMilestones([]);
    setView('dashboard');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 text-amber-400 animate-spin" />
      </div>
    );
  }

  if (!session) return <Auth onSignedIn={() => setSession(true)} />;

  if (!profile?.onboarded) {
    return <Onboarding onDone={() => loadAll()} />;
  }

  const todayCount = reflections.filter((r) => r.entry_date === todayISO()).length;
  const aspiration = profile?.career_aspiration;

  return (
    <div className="min-h-screen pb-24 sm:pb-12">
      <header className="sticky top-0 z-40 bg-slate-950/80 backdrop-blur-xl border-b border-white/5">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center">
              <Flame className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-white tracking-tight">PrepTrack</span>
          </div>

          <nav className="hidden sm:flex items-center gap-1 bg-white/5 rounded-full p-1 border border-white/10">
            <NavButton icon={LayoutDashboard} label="Dashboard" active={view === 'dashboard'} onClick={() => setView('dashboard')} />
            <NavButton icon={History} label="Timeline" active={view === 'timeline'} onClick={() => setView('timeline')} />
            <NavButton icon={BarChart3} label="Progress" active={view === 'analytics'} onClick={() => setView('analytics')} />
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowAreas(true)}
              className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300 hover:text-white hover:border-white/20 transition"
            >
              <Settings className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Areas</span>
            </button>
            <button
              onClick={signOut}
              className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-400 hover:text-white hover:border-white/20 transition"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8">
        <AnimatePresence mode="wait">
          {view === 'dashboard' && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              {aspiration && (
                <p className="text-sm text-slate-400 flex items-center gap-2">
                  <Quote className="w-3.5 h-3.5 text-amber-400/70" />
                  Preparing for <span className="text-slate-200 font-medium">{aspiration}</span>
                </p>
              )}

              <CheckInCard
                key={refocusCheckIn}
                areas={areas}
                alreadyLoggedToday={todayCount > 0}
                onSaved={loadAll}
              />

              <QuickStatsCard
                total={reflections.length}
                todayCount={todayCount}
                onSeeAll={() => setView('timeline')}
                recent={reflections.slice(0, 3)}
                areas={areas}
              />

              {areas.length === 0 && (
                <button
                  onClick={() => setShowAreas(true)}
                  className="w-full flex items-center gap-3 rounded-2xl border border-dashed border-white/15 p-5 text-left hover:border-amber-400/40 transition group"
                >
                  <FolderPlus className="w-5 h-5 text-slate-500 group-hover:text-amber-400 transition" />
                  <span className="text-sm text-slate-400 group-hover:text-slate-200">
                    Want to organize reflections by topic? Create your own areas — optional.
                  </span>
                </button>
              )}
            </motion.div>
          )}

          {view === 'timeline' && (
            <motion.div
              key="timeline"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
            >
              <h2 className="text-xl font-bold text-white mb-6">Your journey</h2>
              <Timeline reflections={reflections} areas={areas} onDataChanged={loadAll} />
            </motion.div>
          )}

          {view === 'analytics' && (
            <motion.div
              key="analytics"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              <h2 className="text-xl font-bold text-white">Progress</h2>
              <Analytics
                reflections={reflections}
                areas={areas}
                milestones={milestones}
                onDataChanged={loadAll}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <nav className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-slate-950/90 backdrop-blur-xl border-t border-white/5">
        <div className="grid grid-cols-3">
          <MobileTab icon={LayoutDashboard} label="Today" active={view === 'dashboard'} onClick={() => setView('dashboard')} />
          <MobileTab icon={History} label="Timeline" active={view === 'timeline'} onClick={() => setView('timeline')} />
          <MobileTab icon={BarChart3} label="Progress" active={view === 'analytics'} onClick={() => setView('analytics')} />
        </div>
      </nav>

      <AnimatePresence>
        {showAreas && (
          <AreasManager
            areas={areas}
            onAreasChanged={setAreas}
            onClose={() => setShowAreas(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function QuickStatsCard({
  total,
  todayCount,
  recent,
  areas,
  onSeeAll,
}: {
  total: number;
  todayCount: number;
  recent: Reflection[];
  areas: PrepArea[];
  onSeeAll: () => void;
}) {
  const areaName = (id: string | null) => areas.find((a) => a.id === id)?.name;
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="rounded-3xl border border-white/10 bg-white/5 p-6"
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-white">
          {total === 0
            ? 'Your story starts today'
            : todayCount > 0
              ? "You've shown up today"
              : `${total} reflection${total === 1 ? '' : 's'} and counting`}
        </h3>
        {total > 0 && (
          <button onClick={onSeeAll} className="text-xs text-amber-400 hover:text-amber-300 transition">
            See all
          </button>
        )}
      </div>
      {recent.length > 0 ? (
        <div className="space-y-3">
          {recent.map((r) => (
            <div key={r.id} className="flex gap-3 items-start">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400/60 mt-2 shrink-0" />
              <div>
                <p className="text-sm text-slate-300 line-clamp-2">{r.content}</p>
                <p className="text-xs text-slate-600 mt-0.5">
                  {areaName(r.area_id) ?? 'General'} · {r.entry_date === todayISO() ? 'Today' : r.entry_date}
                </p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-slate-500">
          Write one sentence above — that's all it takes.
        </p>
      )}
    </motion.div>
  );
}

function NavButton({
  icon: Icon,
  label,
  active,
  onClick,
}: {
  icon: typeof LayoutDashboard;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
        active ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950' : 'text-slate-400 hover:text-white'
      }`}
    >
      <Icon className="w-3.5 h-3.5" />
      {label}
    </button>
  );
}

function MobileTab({
  icon: Icon,
  label,
  active,
  onClick,
}: {
  icon: typeof LayoutDashboard;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center gap-0.5 py-3 text-[10px] font-medium transition ${
        active ? 'text-amber-400' : 'text-slate-500'
      }`}
    >
      <Icon className="w-5 h-5" />
      {label}
    </button>
  );
}

export default App;
