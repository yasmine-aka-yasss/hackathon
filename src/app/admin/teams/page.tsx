import { TeamsManager } from "@/components/admin/teams-manager";
import { SysWindow } from "@/components/os/window";
import { PixelLabel } from "@/components/os/pixel-label";
import { getAllTeams } from "@/lib/data/teams";

export const dynamic = "force-dynamic";
export const metadata = { title: "Teams & Members" };

export default async function AdminTeamsPage() {
  const rows = await getAllTeams();
  return (
    <div className="space-y-8">
      <div>
        <PixelLabel>{"// admin_teams"}</PixelLabel>
        <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Teams &amp; <span className="text-crimson-400">members</span>
        </h1>
        <p className="mt-2 max-w-2xl font-mono text-[11px] leading-relaxed text-ash-400">
          Inspect rosters, add or remove members, update verification status and regenerate QR codes.
        </p>
      </div>
      <SysWindow title="teams.manage">
        <div className="p-5 sm:p-8">
          <TeamsManager rows={rows} />
        </div>
      </SysWindow>
    </div>
  );
}
