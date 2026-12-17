# Project memory

## Product intent & audience

- PrepTrack is a reflection-first personal preparation tracker, not a task manager or productivity app. Audience: individuals independently tracking a personal preparation journey and looking back at progress.
- Core principle: minimal user effort — a user should write one sentence and leave within seconds. Simplicity is the primary feature.
- Daily check-in is a single free-text question ("What did you learn or accomplish today?") with optional area association, auto-assigned date, one Save button. No hours, question counts, percentages, difficulty ratings, or multi-question forms.
- Preparation areas are fully user-defined (add/rename/delete); no preset topics (no DSA/aptitude/HR assumptions). Deleting an area preserves its reflections.
- Onboarding is short and skippable: optional career aspiration + initial areas; users can start reflecting immediately.
- Central chronological timeline: view/edit/delete entries, filter by area, day-grouped with "Today"/"Yesterday" labels.
- Analytics: total reflections, active days, current streak, daily/weekly trends with week-over-week comparison, 4-week activity grid, per-area activity bars, recent accomplishments, user-created milestones only. Never invent mastery percentages; estimated completion dates only with user-defined measurable goals + sufficient data.

## Brand personality & voice

- Welcoming, personal, motivating — not demanding or clinical.

## Visual design & UX direction

- Dark premium theme with warm amber accents, soft ambient gradients, smooth entrance/hover transitions.
- Dashboard opens directly on the check-in card (one-click access).
- Responsive: mobile bottom tab bar.
- Beautiful charts and delightful micro-interactions, per `.bolt/prompt` global design instructions.

## Decisions, constraints & rationale

- Built with Vite + React (JSX, Tailwind, lucide-react icons, `@/` path alias) per `.bolt/prompt`; no extra UI/icon packages installed.
- Project was a blank starter — no prior PrepTrack code or data existed, so the app and schema were built fresh despite the "preserve existing data" requirement.
- Fresh schema with user-scoped tables: preparation areas, daily reflections, milestones, profile (career aspiration). Row-level security enforces per-user data isolation; authentication (email/password) preserved/required.
- Optional metrics excluded from check-in flow to avoid clutter.
- Build passes; two non-standard Tailwind classes were fixed during the build check.

## Open questions & assumptions

- Streak calculation and timeline edit flow are unverified against real entries — needs user testing.
- Definition of "measurable goals" for estimated completion dates is not yet implemented/detailed.
- Weekly trend comparison granularity (vs. last week) may need tuning based on user feedback.