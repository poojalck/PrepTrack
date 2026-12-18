import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/lib/supabase';
import {
  daysUntil,
  goalProgressPct,
  todayISO,
  type Goal,
  type GoalMilestone,
  type GoalUpdate,
  type Milestone,
  type PrepArea,
  type Profile,
  type Reflection,
} from '@/lib/types';
import Auth from '@/components/Auth';
import Onboarding from '@/components/Onboarding';
import CheckInCard from '@/components/CheckInCard';
import Timeline from '@/components/Timeline';
import Analytics from '@/components/Analytics';
import AreasManager from '@/components/AreasManager';
import GoalsList from '@/components/GoalsList';
import GoalDetail from '@/components/GoalDetail';
import GoalForm from '@/components/GoalForm';
import GoalCard from '@/components/GoalCard';
import { Card, ProgressBar, SectionTitle } from '@/components/ui';
import {
  Flame,
  LayoutDashboard,
  History,
  BarChart3,
  Settings,
  Loader2,
  Target,
  Trophy,
  CalendarDays,
  CheckCircle2,
  Zap,
  Compass,
} from 'lucide-react';

type View = 'dashboard' | 'goals' | 'timeline' | 'analytics';

function App() {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [areas, setAreas] = useState<PrepArea[]>([]);
  const [reflections, setReflections] = useState<Reflection[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [goalUpdates, setGoalUpdates] = useState<GoalUpdate[]>([]);
  const [goalMilestones, setGoalMilestones] = useState<GoalMilestone[]>([]);
  const [view, setView] = useState<View>('dashboard');
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
  const [showAreas, setShowAreas] = useState(false);
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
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
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const [profileRes, areasRes, reflectionsRes, milestonesRes, goalsRes, updatesRes, gmRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
      supabase.from('prep_areas').select('*').order('created_at'),
      supabase
        .from('reflections')
        .select('*')
        .order('entry_date', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(1000),
      supabase.from('milestones').select('*').order('created_at', { ascending: false }),
      supabase.from('goals').select('*').order('updated_at', { ascending: false }),
      supabase.from('goal_updates').select('*').order('created_at', { ascending: false }).limit(1000),
      supabase.from('goal_milestones').select('*').order('position'),
    ]);

    if (profileRes.data) setProfile(profileRes.data);
    if (areasRes.data) setAreas(areasRes.data);
    if (reflectionsRes.data) setReflections(reflectionsRes.data);
    if (milestonesRes.data) setMilestones(milestonesRes.data);
    if (goalsRes.data) setGoals(goalsRes.data);
    if (updatesRes.data) setGoalUpdates(updatesRes.data);
    if (gmRes.data) setGoalMilestones(gmRes.data);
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
    setGoals([]);
    setGoalUpdates([]);
    setGoalMilestones([]);
    setView('dashboard');
    setSelectedGoalId(null);
  };

  const openNewGoal = () => {
    setEditingGoal(null);
    setShowGoalForm(true);
  };

  const openEditGoal = (goal: Goal) => {
    setEditingGoal(goal);
    setShowGoalForm(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 text-terracotta animate-spin" />
      </div>
    );
  }

  if (!session) return <Auth onSignedIn={() => setSession(true)} />;

  if (!profile?.onboarded) {
    return <Onboarding onDone={() => loadAll()} />;
  }

  const selectedGoal = selectedGoalId ? goals.find((g) => g.id === selectedGoalId) ?? null : null;
  const aspiration = profile?.career_aspiration;

  return (
    <div className="min-h-screen pb-24 sm:pb-12">
      <header className="sticky top-0 z-40 bg-ivory/85 backdrop-blur-xl border-b border-charcoal/10">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <button className="flex items-center gap-2.5" onClick={() => setView('dashboard')}>
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-terracotta to-peach-deep flex items-center justify-center shadow-sm">
              <Flame className="w-5 h-5 text-cream" />
            </div>
            <span className="font-bold text-charcoal tracking-tight">PrepTrack</span>
          </button>

          <nav className="hidden sm:flex items-center gap-1 bg-cream rounded-full p-1 border border-charcoal/10 shadow-sm">
            <NavButton icon={LayoutDashboard} label="Dashboard" active={view === 'dashboard' && !selectedGoal} onClick={() => { setView('dashboard'); setSelectedGoalId(null); }} />
            <NavButton icon={Target} label="Goals" active={view === 'goals'} onClick={() => { setView('goals'); setSelectedGoalId(null); }} />
            <NavButton icon={History} label="Timeline" active={view === 'timeline'} onClick={() => { setView('timeline'); setSelectedGoalId(null); }} />
            <NavButton icon={BarChart3} label="Progress" active={view === 'analytics'} onClick={() => { setView('analytics'); setSelectedGoalId(null); }} />
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowAreas(true)}
              className="flex items-center gap-1.5 rounded-full border border-charcoal/15 bg-cream px-3 py-1.5 text-xs font-medium text-charcoal-soft hover:text-charcoal hover:border-charcoal/30 transition"
            >
              <Settings className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Areas</span>
            </button>
            <button
              onClick={signOut}
              className="rounded-full border border-charcoal/15 bg-cream px-3 py-1.5 text-xs font-medium text-charcoal-soft hover:text-charcoal hover:border-charcoal/30 transition"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        <AnimatePresence mode="wait">
          {view === 'dashboard' && !selectedGoal && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
              className="space-y-8"
            >
              <Dashboard
                profile={profile}
                areas={areas}
                reflections={reflections}
                goals={goals}
                goalUpdates={goalUpdates}
                goalMilestones={goalMilestones}
                onQuickAdd={openNewGoal}
                onOpenGoal={(id) => {
                  setSelectedGoalId(id);
                  setView('goals');
                }}
                onSeeAllGoals={() => { setView('goals'); setSelectedGoalId(null); }}
                onSeeTimeline={() => { setView('timeline'); setSelectedGoalId(null); }}
                refocusCheckIn={refocusCheckIn}
                onSaved={loadAll}
                onOpenAreas={() => setShowAreas(true)}
              />
            </motion.div>
          )}

          {view === 'goals' && !selectedGoal && (
            <motion.div
              key="goals"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
            >
              <GoalsList goals={goals} areas={areas} onOpenGoal={setSelectedGoalId} onNewGoal={openNewGoal} />
            </motion.div>
          )}

          {view === 'goals' && selectedGoal && (
            <motion.div
              key={`goal-${selectedGoal.id}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
            >
              <GoalDetail
                goal={selectedGoal}
                areas={areas}
                updates={goalUpdates.filter((u) => u.goal_id === selectedGoal.id)}
                reflections={reflections}
                milestones={goalMilestones.filter((m) => m.goal_id === selectedGoal.id)}
                onBack={() => setSelectedGoalId(null)}
                onEdit={() => openEditGoal(selectedGoal)}
                onDataChanged={loadAll}
              />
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
              <h2 className="text-xl font-bold text-charcoal mb-6">Your journey</h2>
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
              <h2 className="text-xl font-bold text-charcoal">Progress</h2>
              <Analytics
                reflections={reflections}
                areas={areas}
                milestones={milestones}
                goals={goals}
                goalUpdates={goalUpdates}
                onDataChanged={loadAll}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <nav className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-cream/95 backdrop-blur-xl border-t border-charcoal/10">
        <div className="grid grid-cols-4">
          <MobileTab icon={LayoutDashboard} label="Today" active={view === 'dashboard' && !selectedGoal} onClick={() => { setView('dashboard'); setSelectedGoalId(null); }} />
          <MobileTab icon={Target} label="Goals" active={view === 'goals'} onClick={() => { setView('goals'); setSelectedGoalId(null); }} />
          <MobileTab icon={History} label="Timeline" active={view === 'timeline'} onClick={() => { setView('timeline'); setSelectedGoalId(null); }} />
          <MobileTab icon={BarChart3} label="Progress" active={view === 'analytics'} onClick={() => { setView('analytics'); setSelectedGoalId(null); }} />
        </div>
      </nav>

      <AnimatePresence>
        {showAreas && <AreasManager areas={areas} onAreasChanged={loadAll} onClose={() => setShowAreas(false)} />}
      </AnimatePresence>

      <GoalForm
        open={showGoalForm}
        onClose={() => setShowGoalForm(false)}
        areas={areas}
        existing={editingGoal}
        onSaved={loadAll}
      />
    </div>
  );
}

function Dashboard({
  profile,
  areas,
  reflections,
  goals,
  goalUpdates,
  goalMilestones,
  onQuickAdd,
  onOpenGoal,
  onSeeAllGoals,
  onSeeTimeline,
  refocusCheckIn,
  onSaved,
  onOpenAreas,
}: {
  profile: Profile;
  areas: PrepArea[];
  reflections: Reflection[];
  goals: Goal[];
  goalUpdates: GoalUpdate[];
  goalMilestones: GoalMilestone[];
  onQuickAdd: () => void;
  onOpenGoal: (id: string) => void;
  onSeeAllGoals: () => void;
  onSeeTimeline: () => void;
  refocusCheckIn: number;
  onSaved: () => void;
  onOpenAreas: () => void;
}) {
  const todayCount = reflections.filter((r) => r.entry_date === todayISO()).length;
  const aspiration = profile.career_aspiration;

  const active = goals.filter((g) => g.status !== 'completed');
  const inProgress = goals.filter((g) => g.status === 'in_progress');
  const completed = goals.filter((g) => g.status === 'completed');

  const upcoming = useMemo(
    () =>
      active
        .filter((g) => g.deadline)
        .map((g) => ({ goal: g, days: daysUntil(g.deadline as string) }))
        .sort((a, b) => a.days - b.days)
        .slice(0, 4),
    [active]
  );

  const recentlyUpdated = useMemo(
    () => [...goals].sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, 4),
    [goals]
  );

  const accomplishments = useMemo(() => {
    const notes = goalUpdates
      .filter((u) => u.note)
      .slice(0, 8)
      .map((u) => ({ id: u.id, text: u.note as string, at: u.created_at, kind: 'update' as const }));
    const refs = reflections.slice(0, 8).map((r) => ({ id: r.id, text: r.content, at: r.created_at, kind: 'reflection' as const }));
    return [...notes, ...refs].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5);
  }, [goalUpdates, reflections]);

  const firstName = 'there';

  return (
    <>
      {/* Welcome */}
      <div className="mb-2">
        <h1 className="text-2xl sm:text-3xl font-bold text-charcoal">
          Welcome back, {firstName}.
        </h1>
        <p className="text-charcoal-soft mt-1">
          {aspiration ? (
            <>
              Preparing for <span className="font-semibold text-charcoal">{aspiration}</span> — every step counts.
            </>
          ) : (
            'Every step counts.'
          )}
        </p>
      </div>

      {/* Check-in + quick add */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <CheckInCard
            key={refocusCheckIn}
            areas={areas}
            goals={goals}
            alreadyLoggedToday={todayCount > 0}
            onSaved={onSaved}
          />
        </div>
        <div className="space-y-4">
          <button
            onClick={onQuickAdd}
            className="w-full rounded-2xl border border-dashed border-terracotta/50 bg-terracotta-light/30 p-5 text-left hover:bg-terracotta-light/60 transition group"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-terracotta flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                <Zap className="w-5 h-5 text-cream" />
              </div>
              <div>
                <p className="font-semibold text-charcoal text-sm">Quick add goal</p>
                <p className="text-xs text-charcoal-soft">Anything — measurable or ongoing</p>
              </div>
            </div>
          </button>

          {/* Goal stats */}
          <Card className="p-5">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <p className="text-2xl font-extrabold text-charcoal">{active.length}</p>
                <p className="text-[11px] text-charcoal-soft mt-0.5">Active goals</p>
              </div>
              <div className="border-x border-charcoal/10">
                <p className="text-2xl font-extrabold text-sage-deep">{inProgress.length}</p>
                <p className="text-[11px] text-charcoal-soft mt-0.5">In progress</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-terracotta-deep">{completed.length}</p>
                <p className="text-[11px] text-charcoal-soft mt-0.5">Completed</p>
              </div>
            </div>
          </Card>

          {areas.length === 0 && (
            <button
              onClick={onOpenAreas}
              className="w-full flex items-center gap-3 rounded-2xl border border-dashed border-charcoal/20 bg-cream/60 p-4 text-left hover:border-charcoal/40 transition"
            >
              <Compass className="w-4 h-4 text-charcoal-light shrink-0" />
              <span className="text-xs text-charcoal-soft">
                Optional: group goals and check-ins into your own areas.
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Upcoming deadlines + goal-wise progress */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-6">
          <SectionTitle
            icon={CalendarDays}
            title="Upcoming deadlines"
            action={
              active.length > 0 ? (
                <button onClick={onSeeAllGoals} className="text-xs text-terracotta-deep hover:text-terracotta font-medium transition">
                  All goals
                </button>
              ) : undefined
            }
          />
          {upcoming.length === 0 ? (
            <p className="text-sm text-charcoal-soft">
              No deadlines coming up. Add one to a goal to see it here.
            </p>
          ) : (
            <div className="space-y-3">
              {upcoming.map(({ goal, days }) => (
                <button key={goal.id} onClick={() => onOpenGoal(goal.id)} className="w-full flex items-center justify-between gap-3 text-left group">
                  <span className="text-sm text-charcoal truncate group-hover:text-terracotta-deep transition">{goal.title}</span>
                  <span
                    className={`shrink-0 text-xs font-semibold rounded-full px-2 py-0.5 ${
                      days < 0 ? 'bg-red-50 text-red-600' : days <= 7 ? 'bg-terracotta-light text-terracotta-deep' : 'bg-sage-light text-sage-deep'
                    }`}
                  >
                    {days < 0 ? `${Math.abs(days)}d overdue` : days === 0 ? 'today' : `${days}d`}
                  </span>
                </button>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-6">
          <SectionTitle
            icon={Target}
            title="Goal progress"
            action={
              goals.length > 0 ? (
                <button onClick={onSeeAllGoals} className="text-xs text-terracotta-deep hover:text-terracotta font-medium transition">
                  All goals
                </button>
              ) : undefined
            }
          />
          {goals.length === 0 ? (
            <p className="text-sm text-charcoal-soft">No goals yet — add your first one above.</p>
          ) : (
            <div className="space-y-3.5">
              {goals.slice(0, 5).map((g) => {
                const pct = goalProgressPct(g);
                const area = areas.find((a) => a.id === g.area_id);
                return (
                  <button key={g.id} onClick={() => onOpenGoal(g.id)} className="w-full text-left group">
                    <div className="flex items-center justify-between gap-3 mb-1">
                      <span className="text-sm text-charcoal truncate group-hover:text-terracotta-deep transition">
                        {area && <span className="inline-block w-2 h-2 rounded-full mr-1.5" style={{ backgroundColor: area.color }} />}
                        {g.title}
                      </span>
                      <span className="text-xs font-semibold text-charcoal-soft shrink-0">
                        {pct !== null ? `${Math.round(pct)}%` : g.status === 'completed' ? 'Done' : '—'}
                      </span>
                    </div>
                    {pct !== null && <ProgressBar pct={pct} color={g.status === 'completed' ? '#6F8467' : '#D99A7C'} />}
                  </button>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Recent accomplishments + recently updated */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-6">
          <SectionTitle
            icon={Trophy}
            title="Recent accomplishments"
            action={
              reflections.length > 0 ? (
                <button onClick={onSeeTimeline} className="text-xs text-terracotta-deep hover:text-terracotta font-medium transition">
                  Timeline
                </button>
              ) : undefined
            }
          />
          {accomplishments.length === 0 ? (
            <p className="text-sm text-charcoal-soft">
              Your check-ins and goal updates will show up here.
            </p>
          ) : (
            <div className="space-y-3">
              {accomplishments.map((a) => (
                <div key={a.id} className="flex gap-3 items-start">
                  <span className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${a.kind === 'update' ? 'bg-terracotta' : 'bg-lavender-deep'}`} />
                  <div className="min-w-0">
                    <p className="text-sm text-charcoal line-clamp-2">{a.text}</p>
                    <p className="text-xs text-charcoal-light mt-0.5">
                      {new Date(a.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-6">
          <SectionTitle icon={CheckCircle2} title="Recently updated goals" />
          {recentlyUpdated.length === 0 ? (
            <p className="text-sm text-charcoal-soft">Create a goal to start tracking it here.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {recentlyUpdated.slice(0, 2).map((g) => (
                <GoalCard key={g.id} goal={g} area={areas.find((a) => a.id === g.area_id)} onOpen={() => onOpenGoal(g.id)} />
              ))}
            </div>
          )}
        </Card>
      </div>
    </>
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
      className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
        active ? 'bg-terracotta text-cream shadow-sm' : 'text-charcoal-soft hover:text-charcoal'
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
      className={`flex flex-col items-center gap-0.5 py-3 text-[10px] font-semibold transition ${
        active ? 'text-terracotta-deep' : 'text-charcoal-light'
      }`}
    >
      <Icon className="w-5 h-5" />
      {label}
    </button>
  );
}

export default App;
