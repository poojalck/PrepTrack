/*
# PrepTrack reflection-first schema

1. New Tables
- `profiles`: one row per user. Optional career aspiration, and a flag telling the app
  whether onboarding was completed (so users can skip setup entirely).
  - `id` (uuid, primary key, matches auth.users id)
  - `career_aspiration` (text, nullable, optional free text)
  - `onboarded` (boolean, default false)
  - `created_at` (timestamptz)

- `prep_areas`: user-defined preparation areas (e.g. "Operating Systems", "Python").
  No defaults for DSA/aptitude/HR — every area is created by the user.
  - `id` (uuid, primary key)
  - `user_id` (uuid, not null, defaults to the authenticated user)
  - `name` (text, not null)
  - `color` (text, not null, a hex color used across the UI)
  - `created_at` (timestamptz)

- `reflections`: the core daily check-in. One free-text sentence/paragraph per entry,
  an optional link to a preparation area, date auto-assigned.
  - `id` (uuid, primary key)
  - `user_id` (uuid, not null, defaults to the authenticated user)
  - `content` (text, not null) — what the user learned or accomplished
  - `area_id` (uuid, nullable, references prep_areas) — optional association
  - `entry_date` (date, not null, defaults to today) — auto-assigned client-side
  - `created_at`, `updated_at` (timestamptz)

- `milestones`: personal milestones the user creates voluntarily.
  - `id` (uuid, primary key)
  - `user_id` (uuid, not null, defaults to the authenticated user)
  - `title` (text, not null)
  - `achieved` (boolean, default false)
  - `achieved_at` (timestamptz, nullable)
  - `created_at` (timestamptz)

2. Security
- Enable RLS on all four tables.
- All policies are owner-scoped: `auth.uid() = user_id`, scoped `TO authenticated`
  (the app requires sign-in).
- `user_id` defaults to `auth.uid()` so client inserts can omit the owner.
- Grants: authenticated role gets full CRUD on all tables (matching the policies).
  `milestones_id_seq` not needed (uuid primary keys).
- No `anon` policies: unauthenticated visitors can read or write nothing.

3. Indexes
- `reflections(user_id, entry_date desc)` for the timeline query.
- `prep_areas(user_id)` and `milestones(user_id)` for per-user reads.

4. Notes
- A trigger keeps `reflections.updated_at` fresh on edit.
- No hours, question counts, difficulty ratings, or completion percentages anywhere
  in the schema — the product philosophy is reflection-first with minimal effort.
- Deleting a preparation area keeps the user's reflections: `area_id` is set to
  null instead of cascading a delete of user content.
*/

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  career_aspiration text,
  onboarded boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS prep_areas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  color text NOT NULL DEFAULT '#0ea5e9',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS reflections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  content text NOT NULL,
  area_id uuid REFERENCES prep_areas(id) ON DELETE SET NULL,
  entry_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS milestones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  achieved boolean NOT NULL DEFAULT false,
  achieved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS reflections_user_date_idx ON reflections (user_id, entry_date DESC);
CREATE INDEX IF NOT EXISTS prep_areas_user_idx ON prep_areas (user_id);
CREATE INDEX IF NOT EXISTS milestones_user_idx ON milestones (user_id);

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS reflections_set_updated_at ON reflections;
CREATE TRIGGER reflections_set_updated_at
BEFORE UPDATE ON reflections
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE prep_areas ENABLE ROW LEVEL SECURITY;
ALTER TABLE reflections ENABLE ROW LEVEL SECURITY;
ALTER TABLE milestones ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON prep_areas TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON reflections TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON milestones TO authenticated;

DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
CREATE POLICY "Users can view own profile" ON profiles
FOR SELECT TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
CREATE POLICY "Users can insert own profile" ON profiles
FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile" ON profiles
FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can view own areas" ON prep_areas;
CREATE POLICY "Users can view own areas" ON prep_areas
FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own areas" ON prep_areas;
CREATE POLICY "Users can insert own areas" ON prep_areas
FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own areas" ON prep_areas;
CREATE POLICY "Users can update own areas" ON prep_areas
FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own areas" ON prep_areas;
CREATE POLICY "Users can delete own areas" ON prep_areas
FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view own reflections" ON reflections;
CREATE POLICY "Users can view own reflections" ON reflections
FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own reflections" ON reflections;
CREATE POLICY "Users can insert own reflections" ON reflections
FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own reflections" ON reflections;
CREATE POLICY "Users can update own reflections" ON reflections
FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own reflections" ON reflections;
CREATE POLICY "Users can delete own reflections" ON reflections
FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view own milestones" ON milestones;
CREATE POLICY "Users can view own milestones" ON milestones
FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own milestones" ON milestones;
CREATE POLICY "Users can insert own milestones" ON milestones
FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own milestones" ON milestones;
CREATE POLICY "Users can update own milestones" ON milestones
FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own milestones" ON milestones;
CREATE POLICY "Users can delete own milestones" ON milestones
FOR DELETE TO authenticated USING (auth.uid() = user_id);
