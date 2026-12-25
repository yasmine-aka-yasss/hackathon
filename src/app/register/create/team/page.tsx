import { redirect } from "next/navigation";
import { CreateTeamForm } from "@/components/register/create-team-form";
import { Alert, ErrorState } from "@/components/state-cards";
import { SysWindow } from "@/components/os/window";
import { PixelLabel } from "@/components/os/pixel-label";
import { TerminalBlock } from "@/components/os/terminal-block";
import { getAuthContext } from "@/lib/data/auth";
import { getPublicSettings } from "@/lib/data/settings";

export const dynamic = "force-dynamic";
export const metadata = { title: "Create your team" };

export default async function RegisterCreateTeamPage() {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect("/register/choice");
  }
  if (ctx.profile.role === "admin") {
    redirect("/admin/dashboard");
  }
  if (ctx.profile.team_id) {
    redirect("/register");
  }

  const { settings, error: settingsError } = await getPublicSettings();
  if (settingsError || !settings) {
    return <ErrorState title="Team creation unavailable" message={settingsError ?? "Event settings could not be loaded."} />;
  }

  return (
    <div className="relative">
      <section className="relative overflow-hidden border-b-2 border-ink-700">
        <div className="pointer-events-none absolute -right-24 top-0 h-[340px] w-[340px] rounded-full bg-crimson-700/20 blur-[110px]" />
        <div className="relative mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-10 lg:py-16">
          <PixelLabel>{"// step_3_team_details"}</PixelLabel>
          <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Create your <span className="text-crimson-400">team</span>
          </h1>
          <p className="mt-4 max-w-2xl font-mono text-[11px] leading-relaxed text-ash-400 sm:text-sm">
            Signed in as <strong className="text-white">{ctx.profile.full_name}</strong> ({ctx.email}). You can create one
            team; after that you can only be added to another team by its leader.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
        <div className="grid gap-6 lg:grid-cols-[1fr_320px] lg:items-start">
          <SysWindow title="team.create" className="order-1">
            <div className="p-5 sm:p-8">
              {!settings.registration_open && (
                <div className="mb-6">
                  <Alert>Registration is currently closed.</Alert>
                </div>
              )}
              <CreateTeamForm leaderEmail={ctx.email} />
            </div>
          </SysWindow>

          <div className="order-2 lg:sticky lg:top-8">
            <TerminalBlock title="team.limits" footer={`size ${2}–5`}>
              <span className="terminal-crimson">$</span> teams.create --size {2}–5
              {"\n"}
              <span className="terminal-crimson">[warn]</span> each profile → one team
              {"\n"}
              <span className="terminal-crimson">[warn]</span> each team → one leader
              {"\n"}
              <span className="terminal-ok">[ok]</span> QR ticket auto-generated
              {"\n"}
              <span className="text-ash-500">_</span>
            </TerminalBlock>
          </div>
        </div>
      </div>
    </div>
  );
}
