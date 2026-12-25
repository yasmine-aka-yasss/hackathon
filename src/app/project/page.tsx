import { Countdown } from "@/components/countdown";
import { EmptyState, ErrorState } from "@/components/state-cards";
import { SysWindow } from "@/components/os/window";
import { PixelLabel } from "@/components/os/pixel-label";
import { getAuthContext } from "@/lib/data/auth";
import { getProjectBrief } from "@/lib/data/settings";
import { formatTunis, serverNow } from "@/lib/time";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";
export const metadata = { title: "Project" };

function BulletList({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="window p-5 sm:p-6">
      <h3 className="font-mono text-[10px] font-bold tracking-[0.2em] text-crimson-400 uppercase">{title}</h3>
      {items.length === 0 ? (
        <p className="mt-3 font-mono text-[11px] text-ash-400">None specified.</p>
      ) : (
        <ul className="mt-4 space-y-2.5 font-mono text-[11px] leading-relaxed text-ash-300">
          {items.map((item, i) => (
            <li key={i} className="flex gap-3">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-crimson-600" />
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
      <div className="relative">
        <section className="relative overflow-hidden border-b-2 border-ink-700">
          <div className="pointer-events-none absolute left-1/2 top-0 h-[360px] w-[360px] -translate-x-1/2 rounded-full bg-crimson-700/20 blur-[110px]" />
          <div className="relative mx-auto max-w-[1400px] px-4 py-12 text-center sm:px-6 lg:px-10 lg:py-16">
            <PixelLabel>{"// locked_until_reveal"}</PixelLabel>
            <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
              Topic is <span className="text-crimson-400">not yet revealed</span>
            </h1>
            <p className="mx-auto mt-4 max-w-2xl font-mono text-[11px] leading-relaxed text-ash-400 sm:text-sm">
              The challenge topic, objectives, requirements and grading criteria will appear here automatically at the
              reveal time. For fairness, this content is never sent to your browser before the reveal.
            </p>
            <div className="mt-8 flex justify-center">
              <Countdown target={brief.reveal_at} initialNow={now} label="Topic reveals in" />
            </div>
            <p className="mt-5 font-mono text-[10px] font-semibold tracking-[0.15em] text-ash-400 uppercase">
              Reveal time: {formatTunis(brief.reveal_at)}
            </p>
          </div>
        </section>
        <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="window p-5">
              <p className="label-sys">Reveal</p>
              <p className="mt-1 font-mono text-sm font-bold text-white">{formatTunis(brief.reveal_at)}</p>
            </div>
            <div className="window p-5">
              <p className="label-sys">Submission deadline</p>
              <p className="mt-1 font-mono text-sm font-bold text-white">{formatTunis(brief.deadline_at)}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const criteria = brief.grading_criteria ?? [];

  return (
    <div className="relative">
      <section className="relative overflow-hidden border-b-2 border-ink-700">
        <div className="pointer-events-none absolute -right-24 top-0 h-[360px] w-[360px] rounded-full bg-crimson-700/20 blur-[110px]" />
        <div className="relative mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-10 lg:py-16">
          <PixelLabel>{"// topic_revealed"}</PixelLabel>
          <h1 className="mt-3 max-w-4xl font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            {brief.topic_title || "Challenge brief"}
          </h1>
          <p className="mt-4 max-w-3xl font-mono text-[11px] leading-relaxed text-ash-400 sm:text-sm">
            {brief.topic_overview || "Build your solution according to the brief below."}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
        <SysWindow title="brief.deadline">
          <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
            <div>
              <p className="label-sys">Submission deadline</p>
              <p className="mt-1 font-mono text-sm font-bold text-white">{formatTunis(brief.deadline_at)}</p>
            </div>
            <div>
              <Countdown target={brief.deadline_at} initialNow={now} label="Time left to submit" compact />
            </div>
          </div>
        </SysWindow>

        <div className="grid gap-6 lg:grid-cols-2">
          <BulletList title="Objectives" items={brief.objectives ?? []} />
          <BulletList title="Requirements" items={brief.requirements ?? []} />
          <BulletList title="Constraints" items={brief.constraints ?? []} />
          <div className="window p-5 sm:p-6 lg:col-span-2">
            <h3 className="font-mono text-[10px] font-bold tracking-[0.2em] text-crimson-400 uppercase">
              Grading criteria
            </h3>
            {criteria.length === 0 ? (
              <p className="mt-3 font-mono text-[11px] text-ash-400">No criteria published yet.</p>
            ) : (
              <ul className="mt-4 space-y-4">
                {criteria.map((c, i) => (
                  <li key={i}>
                    <div className="flex items-center justify-between gap-3 font-mono text-[11px]">
                      <span className="font-bold text-white">{c.name}</span>
                      <span className="font-bold text-crimson-300">{c.weight}%</span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden bg-ink-700">
                      <div
                        className="h-full bg-crimson-600"
                        style={{ width: `${Math.min(100, Math.max(0, c.weight))}%` }}
                      />
                    </div>
                    {c.description && <p className="mt-1.5 font-mono text-[10px] text-ash-400">{c.description}</p>}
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
    </div>
  );
}
