import { redirect } from "next/navigation";
import { SignupForm } from "@/components/auth/signup-form";
import { Alert, ErrorState } from "@/components/state-cards";
import { SysWindow } from "@/components/os/window";
import { PixelLabel } from "@/components/os/pixel-label";
import { TeamManagement } from "@/components/register/team-management";
import { VirusLogo } from "@/components/brand/virus-logo";
import { getAuthContext } from "@/lib/data/auth";
import { getTeamContext } from "@/lib/data/teams";
import { getPublicSettings } from "@/lib/data/settings";
import { EVENT } from "@/lib/config";

export const dynamic = "force-dynamic";
export const metadata = { title: "Registration" };

export default async function RegisterPage() {
  const ctx = await getAuthContext();
  if (ctx) {
    if (ctx.profile.role === "admin") redirect("/admin");
    if (!ctx.profile.team_id) redirect("/register/create/team");
  }

  const { settings, error: settingsError } = await getPublicSettings();
  if (settingsError || !settings) {
    return <ErrorState title="Registration unavailable" message={settingsError ?? "Event settings could not be loaded."} />;
  }

  if (ctx) {
    const { team, members, invitations } = await getTeamContext(ctx.profile);
    if (team) {
      return (
        <div className="relative">
          <section className="relative overflow-hidden border-b-2 border-ink-700">
            <div className="pointer-events-none absolute -left-24 top-0 h-[340px] w-[340px] rounded-full bg-crimson-700/20 blur-[110px]" />
            <div className="page-container relative py-12 lg:py-16">
              <PixelLabel>{"// my_team"}</PixelLabel>
              <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                Registration <span className="text-crimson-400">&amp; team</span>
              </h1>
              <p className="mt-4 max-w-2xl font-mono text-sm leading-relaxed text-ash-400">
                Manage your roster and find your ticket and submission links.
              </p>
            </div>
          </section>

          <div className="space-y-8 page-container py-10 lg:py-14">
            <SysWindow title="team.management">
              <div className="p-5 sm:p-8">
                <TeamManagement
                  team={team}
                  members={members}
                  invitations={invitations}
                  isLeader={ctx.profile.role === "leader" && team.leader_id === ctx.userId}
                />
              </div>
            </SysWindow>
          </div>
        </div>
      );
    }
  }

  return (
    <div className="relative min-h-[calc(100vh-8rem)]">
      <section className="relative overflow-hidden border-b-2 border-ink-700">
        <div className="pointer-events-none absolute -left-24 top-0 h-[360px] w-[360px] rounded-full bg-crimson-700/20 blur-[110px]" />
        <div className="page-container relative py-12 lg:py-16">
          <div className="grid items-center gap-8 lg:grid-cols-[1.2fr_1fr]">
            <div className="order-1">
              <VirusLogo className="h-10 w-auto mb-2" priority />
              <PixelLabel>{"// create_account"}</PixelLabel>
              <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
                Create your <span className="text-crimson-400">account</span>
              </h1>
              <p className="mt-4 max-w-lg font-mono text-sm leading-relaxed text-ash-400">
                Pick a username, choose whether you are forming a team or joining one you were invited to, and get your
                QR ticket. Teams have {EVENT.minTeamSize}–{EVENT.maxTeamSize} members including the leader. Each participant
                belongs to exactly one team.
              </p>
              <div className="mt-6 hidden font-mono text-xs text-ash-500 sm:block">
                <p>$ whoami</p>
                <p className="text-crimson-300">{"// username + role + team"}</p>
              </div>
            </div>
            <div className="order-2">
              <SysWindow title="auth.session" className="relative z-10 -rotate-[0.5deg]">
                <div className="p-5 sm:p-6">
                  {!settings.registration_open && (
                    <div className="mb-4">
                      <Alert>Registration is currently closed.</Alert>
                      <p className="mt-2 font-mono text-sm text-ash-400">
                        Contact the CyberTrace organizers if you think this is a mistake.
                      </p>
                    </div>
                  )}
                  <SignupForm next="/register/create/team" />
                </div>
              </SysWindow>
            </div>
          </div>
        </div>
      </section>

      <div className="page-container pt-4 text-center">
        <p className="mb-2 font-mono text-xs font-bold tracking-[0.2em] text-ash-500 uppercase">
          Already registered?
        </p>
        <a href="/login" className="btn-primary !py-2 text-ui block mx-auto w-fit mt-2">
          Sign in
        </a>
      </div>
    </div>
  );
}
