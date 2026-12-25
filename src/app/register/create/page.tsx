import Link from "next/link";
import { redirect } from "next/navigation";
import { SignupForm } from "@/components/auth/signup-form";
import { Alert, ErrorState } from "@/components/state-cards";
import { SysWindow } from "@/components/os/window";
import { PixelLabel } from "@/components/os/pixel-label";
import { TerminalBlock } from "@/components/os/terminal-block";
import { getAuthContext } from "@/lib/data/auth";
import { getPublicSettings } from "@/lib/data/settings";

export const dynamic = "force-dynamic";
export const metadata = { title: "Create your team" };

export default async function RegisterCreatePage() {
  const ctx = await getAuthContext();
  if (ctx) {
    if (ctx.profile.role === "admin") redirect("/admin/dashboard");
    if (ctx.profile.team_id) redirect("/register");
    redirect("/register/create/team");
  }

  const { settings, error: settingsError } = await getPublicSettings();
  if (settingsError || !settings) {
    return <ErrorState title="Registration unavailable" message={settingsError ?? "Event settings could not be loaded."} />;
  }

  return (
    <div className="relative">
      <section className="relative overflow-hidden border-b-2 border-ink-700">
        <div className="pointer-events-none absolute -left-24 top-0 h-[340px] w-[340px] rounded-full bg-crimson-700/20 blur-[110px]" />
        <div className="relative mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-10 lg:py-16">
          <PixelLabel>{"// step_2_leader_signup"}</PixelLabel>
          <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Create your <span className="text-crimson-400">team</span>
          </h1>
          <p className="mt-4 max-w-2xl font-mono text-[11px] leading-relaxed text-ash-400 sm:text-sm">
            Sign up as the team leader. After your account is created, you&rsquo;ll pick a team name and invite your
            teammates by email.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
        <div className="grid gap-6 lg:grid-cols-[1fr_320px] lg:items-start">
          <SysWindow title="signup.leader" className="order-1">
            <div className="p-5 sm:p-8">
              {!settings.registration_open && (
                <div className="mb-6">
                  <Alert>Registration is currently closed.</Alert>
                </div>
              )}
              <SignupForm next="/register/create/team" />
              <div className="mt-6 border-t-2 border-ink-700 pt-4 font-mono text-[11px] text-ash-400">
                Already have an account?{" "}
                <Link href="/login" className="font-bold text-crimson-300 hover:text-crimson-400">
                  Sign in
                </Link>
                , then create your team.
              </div>
            </div>
          </SysWindow>

          <div className="order-2 lg:sticky lg:top-8">
            <TerminalBlock title="signup.flow" footer="next: /register/create/team">
              <span className="terminal-crimson">$</span> register --role leader
              {"\n"}
              <span className="terminal-ok">[ok]</span> account created
              {"\n"}
              <span className="terminal-crimson">›</span> pick team name
              {"\n"}
              <span className="terminal-crimson">›</span> invite teammates by email
              {"\n"}
              <span className="terminal-ok">[ok]</span> QR ticket generated
              {"\n"}
              <span className="text-ash-500">_</span>
            </TerminalBlock>
          </div>
        </div>
      </div>
    </div>
  );
}
