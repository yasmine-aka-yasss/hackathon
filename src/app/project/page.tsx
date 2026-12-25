import { Countdown } from "@/components/countdown";
import { EmptyState, ErrorState } from "@/components/state-cards";
import { getAuthContext } from "@/lib/data/auth";
import { getProjectBrief } from "@/lib/data/settings";
import { formatTunis, serverNow } from "@/lib/time";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";
export const metadata = { title: "Project" };

function BulletList({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="surface p-6">
      <h3 className="text-sm font-semibold uppercase tracking-wider text-crimson-400">{title}</h3>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-ash-400">None specified.</p>
      ) : (
        <ul className="mt-4 space-y-2.5 text-sm text-ash-300">
          {items.map((item, i) => (
            <li key={i} className="flex gap-3">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-crimson-600" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default async function ProjectPage() {
  const now = serverNow();
  const { brief, error } = await getProjectBrief(now);
  const ctx = await getAuthContext();

  if (ctx?.profile.role === "admin") {
    redirect("/admin/dashboard");
  }

  if (!brief) {
    return <ErrorState title="Project unavailable" message={error ?? "Event settings could not be loaded."} />;
  }

  if (!brief.revealed) {
    return (
      <div className="mx-auto max-w-3xl py-8">
        <div className="surface overflow-hidden">
          <div className="border-b border-ink-700/70 bg-gradient-to-br from-crimson-950/70 to-ink-900 px-8 py-10 text-center">
            <span className="badge-crimson">Locked until reveal</span>
            <h1 className="page-title mt-5">The project topic is not yet revealed</h1>
            <p className="page-subtitle mx-auto">
              The challenge topic, objectives, requirements and grading criteria will appear here automatically at the
              reveal time. For fairness, this content is never sent to your browser before the reveal.
            </p>
            <div className="mt-8 flex justify-center">
              <Countdown target={brief.reveal_at} initialNow={now} label="Topic reveals in" />
            </div>
            <p className="mt-6 text-xs text-ash-400">Reveal time: {formatTunis(brief.reveal_at)}</p>
          </div>
          <div className="grid gap-4 p-6 sm:grid-cols-2">
            <div className="surface-muted p-5">
              <p className="label">Reveal</p>
              <p className="text-sm font-medium text-white">{formatTunis(brief.reveal_at)}</p>
            </div>
            <div className="surface-muted p-5">
              <p className="label">Submission deadline</p>
              <p className="text-sm font-medium text-white">{formatTunis(brief.deadline_at)}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const criteria = brief.grading_criteria ?? [];
  const totalWeight = criteria.reduce((sum, c) => sum + (Number(c.weight) || 0), 0);

  return (
    <div className="space-y-8">
      <div className="surface overflow-hidden">
        <div className="border-b border-ink-700/70 bg-gradient-to-r from-crimson-950/70 via-ink-900 to-ink-900 px-6 py-8 sm:px-10">
          <span className="badge-crimson">Topic revealed</span>
          <h1 className="page-title mt-4">{brief.topic_title || "Challenge brief"}</h1>
          <p className="page-subtitle max-w-3xl">{brief.topic_overview || "Build your solution according to the brief below."}</p>
        </div>
        <div className="grid gap-6 p-6 sm:grid-cols-2 sm:p-8">
          <div>
            <p className="label">Submission deadline</p>
            <p className="text-sm font-semibold text-white">{formatTunis(brief.deadline_at)}</p>
          </div>
          <div>
            <Countdown target={brief.deadline_at} initialNow={now} label="Time left to submit" compact />
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <BulletList title="Objectives" items={brief.objectives ?? []} />
        <BulletList title="Requirements" items={brief.requirements ?? []} />
        <BulletList title="Constraints" items={brief.constraints ?? []} />
        <div className="surface p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-crimson-400">Grading criteria</h3>
            {totalWeight > 0 && <span className="badge">Total {totalWeight}%</span>}
          </div>
          {criteria.length === 0 ? (
            <p className="mt-3 text-sm text-ash-400">No criteria published yet.</p>
          ) : (
            <ul className="mt-4 space-y-4">
              {criteria.map((c, i) => (
                <li key={i}>
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="font-semibold text-white">{c.name}</span>
                    <span className="font-mono text-crimson-300">{c.weight}%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink-700">
                    <div className="h-full rounded-full bg-crimson-600" style={{ width: `${Math.min(100, Math.max(0, c.weight))}%` }} />
                  </div>
                  {c.description && <p className="mt-1.5 text-xs text-ash-400">{c.description}</p>}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <EmptyState
        title="Ready to submit?"
        description="Submit one presentation and one GitHub repository before the deadline. Your leader can edit the submission at any time until it closes."
        action={{ href: "/submission", label: "Go to submission" }}
      />
    </div>
  );
}
