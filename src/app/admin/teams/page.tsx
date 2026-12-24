import { TeamsManager } from "@/components/admin/teams-manager";
import { getAllTeams } from "@/lib/data/teams";

export const dynamic = "force-dynamic";
export const metadata = { title: "Teams & Members" };

export default async function AdminTeamsPage() {
  const rows = await getAllTeams();
  return (
    <div className="space-y-6">
      <div>
        <span className="badge-crimson">Teams</span>
        <h1 className="page-title mt-4">Teams & members</h1>
        <p className="page-subtitle">
          Inspect rosters, add or remove members, update verification status and regenerate QR codes.
        </p>
      </div>
      <TeamsManager rows={rows} />
    </div>
  );
}
