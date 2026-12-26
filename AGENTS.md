# AGENTS.md — CyberTrace Hackathon Web App

## Stack
- **Framework:** Next.js (App Router), React 19, TypeScript (strict)
- **Styling:** Tailwind CSS v4, dark red & black theme (`#0a0708` / `#12090b` surfaces, `#b91c1c` / `#dc2626` crimson accents)
- **Backend:** Supabase (Postgres + RLS, Auth email/password, private file Storage)
- **Validation / Tests:** Zod, Vitest
- **QR:** `qrcode` (generation), `jsqr` (image/camera decoding in admin scanner)

## Branding & constants
- Event name: **Hackathon** (CyberTrace Hackathon)
- Club name: **CyberTrace**
- Team size: **2–5 members** (includes the leader)
- Timezone: **Africa/Tunis** (all event times displayed in Africa/Tunis; deadline enforced by server/DB clock)

## Roles
| Role | Capabilities |
| --- | --- |
| Admin | Full control: teams, members, submissions, topic publish/hide, reveal date, deadline, requirements, criteria, schedule, announcements, QR generation & verification |
| Team Leader | Signs up, creates **one** team, invites/removes members by email, submits/updates the project until deadline, views ticket |
| Team Member | Added by leader invitation by email; **signs up with the invited email** and joins that team automatically; views team, ticket, project, schedule, submission |

## Non-negotiable rules (enforced in DB + server)
1. Each team has exactly one leader (`teams.leader_id UNIQUE` + `profiles.role = 'leader'`), a unique ID, unique human code and unique cryptographically random QR token (32 random bytes).
2. Each non-admin participant belongs to exactly one team (`team_members.profile_id UNIQUE`, `profiles.team_id`); admins have `team_id IS NULL`.
3. Only registered teams with 2–5 members can submit; exactly one submission row per team (`submissions.team_id UNIQUE`), containing one presentation (Canva link, Google Slides link, or PowerPoint upload) and one GitHub repository URL.
4. Submissions after the deadline are rejected using **server time** (`now()` in Postgres / server UTC comparison against the Africa/Tunis-configured deadline). Client clocks are never trusted.
5. The topic is **never sent to the browser before reveal**: `event_settings` SELECT is admin-only via RLS; clients read the sanitized `public_project_settings` view; server-side `getProjectBrief()` returns a redacted payload unless `topic_published AND now() >= reveal_at`.
6. Only admins can change topic, schedule, grading criteria, requirements, announcements and event settings (RLS + server role checks).
7. QR links contain random, hard-to-guess tokens (`gen_random_bytes(32)` hex, 64 chars).
8. Team size 2–5: enforced at team creation, invitations, member removal and submission; DB trigger caps at 5.
9. Members may sign up ONLY if their email has a pending, unexpired invitation (checked server-side before account creation). A leader-to-be with a pending invitation is told to choose "Team member" instead. Email confirmation works both ON and OFF; `emailRedirectTo` points to `/auth/confirm` which completes verification server-side.

## Build plan (in order)
1. **Phase 1 — Authentication & teams:** schema/migrations, Supabase clients, auth flows, leader signup, team creation, invitations, member management, role guards.
2. **Phase 2 — QR tickets:** per-team QR generation, `/ticket`, public `/ticket/[token]` virtual ticket, admin scanner verification.
3. **Phase 3 — Project & submissions:** reveal gate, countdown, project brief, submission form with PPT upload, GitHub link, server-time deadline check.
4. **Phase 4 — Admin dashboard:** sidebar shell, teams/members management, submissions list + download + missing report, settings (topic, reveal, deadline, criteria, requirements), schedule & announcements CRUD, QR generate/scan/verify.
5. **Phase 5 — Public & remaining pages:** Home (intro, countdown, announcements), Schedule, About, shared UI (loading/empty/error states), README.

After **each phase**: run `npm run lint`, `npm run build`, `npm test`; fix all errors; report status and how to check.

## Security notes
- Secrets live only in `.env.local` (git-ignored); `.env.example` documents required variables.
- Service-role key is used **only** in server-side code (`lib/supabase/admin.ts`) and never imported into client components.
- All mutations go through server actions/routes that re-check authentication, role and rules; RLS and DB triggers provide a second layer of enforcement.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
