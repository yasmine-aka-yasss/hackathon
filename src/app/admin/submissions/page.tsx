import { SubmissionsList } from "@/components/admin/submissions-list";
import { SysWindow } from "@/components/os/window";
import { PixelLabel } from "@/components/os/pixel-label";
import { getAllSubmissions } from "@/lib/data/submissions";
import { getAllTeams } from "@/lib/data/teams";

export const dynamic = "force-dynamic";
export const metadata = { title: "Submissions" };

export default async function AdminSubmissionsPage() {
  const [rows, teams] = await Promise.all([getAllSubmissions(), getAllTeams()]);
  const submittedIds = new Set(rows.map((r) => r.submission.team_id));
  const missingTeams = teams.filter((t) => !submittedIds.has(t.team.id));

  return (
    <div className="space-y-8">
      <div>
        <PixelLabel>{"// admin_submissions"}</PixelLabel>
        <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Submissions
        </h1>
        <p className="mt-2 max-w-2xl font-mono text-[11px] leading-relaxed text-ash-400">
          View presentation links, download PowerPoint files, and track which teams have not submitted.
        </p>
      </div>
      <SysWindow title="submissions.review">
        <div className="p-5 sm:p-8">
          <SubmissionsList rows={rows} missingTeams={missingTeams} />
        </div>
      </SysWindow>
    </div>
  );
}
