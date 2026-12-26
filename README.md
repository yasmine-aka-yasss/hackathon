# CyberTrace Hackathon

A desktop-first web app for **Hackathon**, a team-based project competition organized by **CyberTrace**. Built with Next.js (App Router), TypeScript, Tailwind CSS and Supabase (Auth, Postgres + RLS, private Storage).

## Features

- **Home** — event introduction, live countdown (Africa/Tunis), pinned announcements.
- **Registration** — leader signup, one team per leader, 2–5 members, invitations by email, member management.
- **Ticket** — automatically generated unique team QR code; scanning opens a public virtual ticket with team name, team ID, members, registration status and the QR code.
- **Project** — hidden until reveal (topic never sent to the browser before reveal), then topic, objectives, requirements, constraints, grading criteria and deadline.
- **Submission** — Canva / Google Slides link or PowerPoint upload + GitHub repository; status and timestamps; editable until the deadline.
- **Schedule** — activities, workshops, breaks, times and locations in Africa/Tunis.
- **About** — club mission, activities, past events, gallery, achievements, social links and contact.
- **Admin Dashboard** — sidebar navigation for teams & members, submissions & downloads, missing-submission report, topic publish/hide, reveal time & deadline, requirements & criteria, schedule, announcements, QR generation and ticket scanning/verification.

## Tech stack

| Layer | Technology |
| --- | --- |
| UI | Next.js 16 App Router, React 19, TypeScript (strict), Tailwind CSS v4, lucide-react |
| Database | Supabase Postgres with Row Level Security, triggers and SECURITY DEFINER RPCs |
| Auth | Supabase Auth (email + password, cookie sessions via `@supabase/ssr`) |
| Storage | Supabase private bucket `presentations` for PowerPoint uploads |
| QR | `qrcode` (generation), `jsqr` (camera & image decoding) |
| Tests | Vitest |

## Setup

### 1. Install dependencies

Requires Node.js 20+ (developed on Node 26).

```bash
npm install
```

### 2. Create a Supabase project

1. Create a project at [supabase.com](https://supabase.com).
2. In **Project Settings → API**, copy the Project URL, anon/publishable key and service-role key.
3. Apply the migrations in order (via `supabase db push` with the Supabase CLI linked to your project, or by pasting each file into the SQL Editor):

```bash
supabase/migrations/20260101000000_initial_schema.sql
supabase/migrations/20260101000001_rls_and_storage.sql
supabase/migrations/20260101000002_seed_event.sql
supabase/migrations/20260101000003_admin_rpcs.sql
supabase/migrations/20260101000004_service_role_grants.sql
supabase/migrations/20260101000005_add_username.sql
```

> If you already applied migrations 0000–0003 and get "permission denied for table …" errors, run only `20260101000004_service_role_grants.sql` in the SQL Editor. Newer Supabase projects do not always grant `service_role` access to tables created in the SQL Editor.

4. In **Authentication → Providers → Email**, enable email/password. For local development you can disable "Confirm email" so invited members can sign in immediately; in production keep email confirmation on.

### 3. Configure secrets

Copy `.env.example` to `.env.local` and fill in real values:

```bash
cp .env.example .env.local
```

| Variable | Where to find it | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Project Settings → API | Public |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase Project Settings → API | Public |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase Project Settings → API | **Server only** — never commit or expose |
| `NEXT_PUBLIC_SITE_URL` | Your deployment origin | Used for QR ticket URLs, e.g. `https://hackathon.example.com` |
| `EVENT_TIMEZONE` | `Africa/Tunis` | Event display and deadline configuration |

`.env.local` is git-ignored; never put secrets in source code.

### 4. Create the first admin

Run the bootstrap script with real Supabase credentials in `.env.local`:

```bash
npm run admin:create -- \
  --email admin@cybertrace.club \
  --password "ChooseAStrongPassword123" \
  --name "CyberTrace Admin"
```

This creates (or reuses) the Supabase Auth user and sets `profiles.role = 'admin'`, `team_id = NULL`. Admins do not belong to a team. Then sign in at `/admin/login` and open `/admin`.

### 5. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Quality checks

```bash
npm run lint        # ESLint (Next.js core-web-vitals + TypeScript)
npm run typecheck   # tsc --noEmit
npm test            # Vitest: rules, server actions, QR tokens, migrations
npm run build       # Production build
```

## How the rules are enforced

| Rule | Enforcement |
| --- | --- |
| Exactly one leader per team; unique team ID, code, QR token | `teams.leader_id UNIQUE`, `team_code UNIQUE`, `qr_token UNIQUE`, `profiles.role` check constraints, `create_team` RPC |
| One team per participant (admins excepted) | `team_members.profile_id UNIQUE`, `profiles.team_id`, `CHECK (role <> 'admin' OR team_id IS NULL)`, auto-link trigger on signup |
| Team size 2–5 | Required at creation (1–4 invited emails), `trg_enforce_team_size_cap` (max 5), RPC checks (min 2), submission check |
| Only registered teams submit; one presentation + one repository | `submissions.team_id UNIQUE`, `submit_project` RPC + `trg_enforce_submission_rules` |
| Reject submissions after the deadline (Africa/Tunis server time) | `now() >= deadline_at` in `trg_enforce_submission_rules` + `Date.now()` check in `submitProjectAction`; client clock never trusted |
| Never send the topic before reveal | `event_settings` SELECT revoked from `anon`/`authenticated`; clients read sanitized `public_project_settings` view; `getProjectBrief()` returns a redacted object unless `topic_published AND now() >= reveal_at` |
| Only admins can change topic, schedule, criteria, requirements, announcements | RLS `is_admin()` policies + server action role guards |
| Unguessable QR tokens | 32 cryptographically random bytes (`gen_random_bytes(32)`, 64 hex chars) generated in Postgres; URLs use `/ticket/[token]` |
| Members cannot self-register into a team | Members sign up only with an invited, unexpired email (checked server-side); `on_auth_user_created` trigger links only matching pending invitations |

## Roles

- **Admin** — full control from `/admin`.
- **Team Leader** — signs up, creates one team, invites/removes members by email, submits and edits the project until the deadline, views the QR ticket.
- **Team Member** — added by the leader's email invitation; signs up with the invited email and is linked to the team automatically; views team, ticket, project, schedule and submission; cannot self-register without an invitation.

## Deployment (Vercel + Supabase)

1. Push migrations to your production Supabase project (`supabase db push`) and run the seed migration.
2. Import this repository into Vercel.
3. Set the environment variables above in Vercel Project Settings (with `NEXT_PUBLIC_SITE_URL` set to your production domain).
4. Deploy, then run `npm run admin:create` locally against the production Supabase project (or set the same env vars in your shell) to create the first admin.
5. Verify: `/` loads, `/admin` rejects non-admins, `/project` shows "not yet revealed" until the reveal time, QR ticket `/ticket/[token]` opens with a valid 64-char token.

> Note: `SUPABASE_SERVICE_ROLE_KEY` is used only in `src/lib/supabase/admin.ts` and other server-only modules. Never import it in a `"use client"` component.

## Customizing branding

Event name, club name, team size, timezone and About copy are centralized in `src/lib/config.ts`. Gallery artwork lives in `public/gallery/` — replace those SVGs with club photos. Theme colors are defined in `src/app/globals.css` under `@theme`.
