import { redirect } from "next/navigation";
import { TeamManagement } from "@/components/register/team-management";
import { ErrorState } from "@/components/state-cards";
import { SysWindow } from "@/components/os/window";
import { PixelLabel } from "@/components/os/pixel-label";
import { getAuthContext } from "@/lib/data/auth";
import { getTeamContext } from "@/lib/data/teams";
import { getPublicSettings } from "@/lib/data/settings";

export const dynamic = "force-dynamic";
export const metadata = { title: "Registration & team" };

export default async function RegisterPage() {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect("/register/choice");
  }
  if (ctx.profile.role === "admin") {
    redirect("/admin/dashboard");
  }

  const { settings, error: settingsError } = await getPublicSettings();
  if (settingsError || !settings) {
    return <ErrorState title="Registration unavailable" message={settingsError ?? "Event settings could not be loaded."} />;
  }

  const { team, members, invitations } = await getTeamContext(ctx.profile);

  if (!team) {
    redirect("/register/create/team");
  }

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
