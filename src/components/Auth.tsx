import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Flame, Loader2 } from 'lucide-react';

interface AuthProps {
  onSignedIn: () => void;
}

export default function Auth({ onSignedIn }: AuthProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const { error: err } =
      mode === 'signup'
        ? await supabase.auth.signUp({ email, password })
        : await supabase.auth.signInWithPassword({ email, password });
    if (err) {
      setError(err.message);
      setBusy(false);
      return;
    }
    // signUp returns a session immediately (email confirmation is off)
    const { data } = await supabase.auth.getSession();
    if (data.session) onSignedIn();
    else setBusy(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden">
      <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-peach blur-3xl opacity-60" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-lavender blur-3xl opacity-50" />

      <div className="relative w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-terracotta to-peach-deep shadow-pop mb-4">
            <Flame className="w-8 h-8 text-cream" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-charcoal">PrepTrack</h1>
          <p className="mt-2 text-charcoal-soft text-sm">
            Every step counts. One sentence a day, goals that grow with you.
          </p>
        </div>

        <div className="bg-cream border border-charcoal/10 rounded-2xl p-8 shadow-card">
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label htmlFor="email" className="sr-only">
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl bg-ivory border border-charcoal/15 px-4 py-3 text-charcoal placeholder-charcoal-light focus:outline-none focus:ring-2 focus:ring-terracotta/50 focus:border-terracotta transition"
              />
            </div>
            <div>
              <label htmlFor="password" className="sr-only">
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min. 6 characters)"
                className="w-full rounded-xl bg-ivory border border-charcoal/15 px-4 py-3 text-charcoal placeholder-charcoal-light focus:outline-none focus:ring-2 focus:ring-terracotta/50 focus:border-terracotta transition"
              />
            </div>

            {error && (
              <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-terracotta px-4 py-3 font-semibold text-cream hover:bg-terracotta-deep active:scale-[0.98] transition disabled:opacity-50 shadow-sm"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              {mode === 'signup' ? 'Create account' : 'Sign in'}
            </button>
          </form>

          <button
            onClick={() => {
              setMode(mode === 'signin' ? 'signup' : 'signin');
              setError(null);
            }}
            className="mt-4 w-full text-sm text-charcoal-soft hover:text-charcoal transition"
          >
            {mode === 'signin'
              ? "New here? Create an account"
              : 'Already have an account? Sign in'}
          </button>
        </div>
      </div>
    </div>
  );
}
