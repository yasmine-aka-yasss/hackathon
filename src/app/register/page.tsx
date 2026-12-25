import { redirect } from "next/navigation";
import { TeamManagement } from "@/components/register/team-management";
import { ErrorState } from "@/components/state-cards";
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
