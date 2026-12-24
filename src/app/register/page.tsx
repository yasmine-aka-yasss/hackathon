import Link from "next/link";
import { SignupForm } from "@/components/auth/signup-form";
import { CreateTeamForm } from "@/components/register/create-team-form";
import { TeamManagement } from "@/components/register/team-management";
import { Alert, ErrorState } from "@/components/state-cards";
import { getAuthContext } from "@/lib/data/auth";
import { getTeamContext } from "@/lib/data/teams";
import { getPublicSettings } from "@/lib/data/settings";
import { EVENT } from "@/lib/config";

export const dynamic = "force-dynamic";
export const metadata = { title: "Registration" };

export default async function RegisterPage() {
  const [ctx, { settings, error: settingsError }] = await Promise.all([
    getAuthContext(),
    getPublicSettings(),
  ]);

  if (settingsError || !settings) {
    return <ErrorState title="Registration unavailable" message={settingsError ?? "Event settings could not be loaded."} />;
  }

  if (!ctx) {
    return (
      <div className="grid gap-10 lg:grid-cols-2 lg:items-start">
        <div>
          <span className="badge-crimson">Step 1 · Leader signup</span>
          <h1 className="page-title mt-4">Create your team</h1>
          <p className="page-subtitle">
            Sign up as a team leader, then create one team with {EVENT.minTeamSize}–{EVENT.maxTeamSize} members and
            receive your QR ticket instantly.
          </p>
          <div className="surface mt-8 p-6 sm:p-8">
            {!settings.registration_open && (
              <div className="mb-5"><Alert>Registration is currently closed.</Alert></div>
            )}
            <SignupForm />
          </div>
        </div>

        <div className="surface p-6 sm:p-8">
          <h2 className="text-lg font-semibold text-white">How registration works</h2>
          <ol className="mt-5 space-y-5 text-sm text-ash-400">
            {[
              "The leader signs up with an email and password.",
              "Create exactly one team and invite 1–4 teammates by email.",
              "Your team gets a unique ID and QR ticket automatically.",
              "Invited teammates sign in with the invited email — they cannot self-register into a team.",
              "Once the topic is revealed, the leader submits the presentation and GitHub repository before the deadline.",
            ].map((text, i) => (
              <li key={text} className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-crimson-950 text-xs font-bold text-crimson-300 ring-1 ring-crimson-800/60">
                  {i + 1}
                </span>
                <span>{text}</span>
              </li>
            ))}
          </ol>
          <div className="mt-8 border-t border-ink-700/70 pt-5">
            <h3 className="text-sm font-semibold text-white">Common registration issues</h3>
            <ul className="mt-3 space-y-3 text-xs text-ash-400">
              <li><strong className="text-ash-200">No confirmation email?</strong> Check your spam folder — you must confirm your email before signing in.</li>
              <li><strong className="text-ash-200">“Invalid login credentials”?</strong> Use the exact email you signed up or were invited with and a password of 8+ characters.</li>
              <li><strong className="text-ash-200">“Already belongs to a team”?</strong> Each participant can join only one team. Ask an organizer to remove you from your old team first.</li>
              <li><strong className="text-ash-200">Team member?</strong> You cannot create a team or self-register into one — your leader adds you by email, then you sign in here.</li>
            </ul>
          </div>
          <div className="mt-6 border-t border-ink-700/70 pt-5">
            <p className="text-xs text-ash-400">Already registered?</p>
            <Link href="/login" className="btn-secondary mt-3 !py-2 text-xs">Sign in</Link>
          </div>
        </div>
      </div>
    );
  }

  if (ctx.profile.role === "admin") {
    return (
      <div className="surface p-8">
        <span className="badge-crimson">Admin account</span>
        <h1 className="page-title mt-4">Administration</h1>
        <p className="page-subtitle">Admins do not belong to a team. Manage teams, submissions and event settings from the dashboard.</p>
        <Link href="/admin" className="btn-primary mt-6">Open Admin Dashboard</Link>
      </div>
    );
  }

  const { team, members, invitations } = await getTeamContext(ctx.profile);

  if (!team) {
    return (
      <div className="mx-auto max-w-2xl">
        <span className="badge-crimson">Step 2 · Team creation</span>
        <h1 className="page-title mt-4">Create your team</h1>
        <p className="page-subtitle">
          Signed in as <strong className="text-white">{ctx.profile.full_name}</strong> ({ctx.email}). You can create one
          team; after that you can only be added to another team by its leader.
        </p>
        <div className="surface mt-8 p-6 sm:p-8">
          {!settings.registration_open && (
            <div className="mb-5"><Alert>Registration is currently closed.</Alert></div>
          )}
          <CreateTeamForm leaderEmail={ctx.email} />
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <span className="badge-crimson">My team</span>
        <h1 className="page-title mt-4">Registration & team</h1>
        <p className="page-subtitle">Manage your roster and find your ticket and submission links.</p>
      </div>
      <TeamManagement
        team={team}
        members={members}
        invitations={invitations}
        isLeader={ctx.profile.role === "leader" && team.leader_id === ctx.userId}
      />
    </div>
  );
}
