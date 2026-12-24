import { SubmissionsList } from "@/components/admin/submissions-list";
import { getAllSubmissions } from "@/lib/data/submissions";
import { getAllTeams } from "@/lib/data/teams";

export const dynamic = "force-dynamic";
export const metadata = { title: "Submissions" };

export default async function AdminSubmissionsPage() {
  const [rows, teams] = await Promise.all([getAllSubmissions(), getAllTeams()]);
  const submittedIds = new Set(rows.map((r) => r.submission.team_id));
  const missingTeams = teams.filter((t) => !submittedIds.has(t.team.id));

  return (
    <div className="space-y-6">
      <div>
        <span className="badge-crimson">Review</span>
        <h1 className="page-title mt-4">Submissions</h1>
        <p className="page-subtitle">
          View presentation links, download PowerPoint files, and track which teams have not submitted.
        </p>
      </div>
      <SubmissionsList rows={rows} missingTeams={missingTeams} />
    </div>
  );
}
