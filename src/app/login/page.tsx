import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { Alert, ErrorState } from "@/components/state-cards";
import { SysWindow } from "@/components/os/window";
import { PixelLabel } from "@/components/os/pixel-label";
import { TerminalBlock } from "@/components/os/terminal-block";
import { getAuthContext } from "@/lib/data/auth";
import { getSupabaseConfig, SUPABASE_NOT_CONFIGURED_MESSAGE } from "@/lib/supabase/config";
import { VirusLogo } from "@/components/brand/virus-logo";

export const dynamic = "force-dynamic";

export const metadata = { title: "Member sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const ctx = await getAuthContext();
  if (ctx) {
    if (ctx.profile.role === "admin") redirect("/admin");
    redirect("/register");
  }

  const { error, next } = await searchParams;
  const configured = getSupabaseConfig().configured;

  return (
    <div className="relative min-h-[calc(100vh-8rem)]">
      <section className="relative overflow-hidden border-b-2 border-ink-700">
        <div className="pointer-events-none absolute -left-24 top-0 h-[360px] w-[360px] rounded-full bg-crimson-700/20 blur-[110px]" />
        <div className="page-container relative py-12 lg:py-16">
          <div className="grid items-center gap-8 lg:grid-cols-[1.2fr_1fr]">
            <div className="order-1">
              <VirusLogo className="h-10 w-auto mb-2" priority />
              <PixelLabel>{"// member_access"}</PixelLabel>
              <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
                Member <span className="text-crimson-400">sign in</span>
              </h1>
              <p className="mt-4 max-w-lg font-mono text-sm leading-relaxed text-ash-400">
                Team leaders and members sign in here to manage your team, ticket, project and submission. Session state
                is verified server-side on every request.
              </p>
              <div className="mt-6 hidden font-mono text-xs text-ash-500 sm:block">
                <p>$ whoami</p>
                <p className="text-crimson-300">{"// your profile + role"}</p>
              </div>
            </div>
            <div className="order-2">
              <SysWindow title="auth.session" className="relative z-10 -rotate-[0.5deg]">
                <div className="p-5 sm:p-6">
                  {!configured ? (
                    <ErrorState title="Setup required" message={SUPABASE_NOT_CONFIGURED_MESSAGE} />
                  ) : (
                    <>
                      {error === "setup" && (
                        <div className="mb-4">
                          <Alert>{SUPABASE_NOT_CONFIGURED_MESSAGE}</Alert>
                        </div>
                      )}
                      <LoginForm next={next} />
                      <div className="mt-5 space-y-2 border-t-2 border-ink-700 pt-4 font-mono text-xs">
                        <p className="text-ash-400">
                          New team leader?{" "}
                          <Link href="/register" className="font-bold text-crimson-300 hover:text-crimson-400">
                            Create your account &amp; team
                          </Link>
                        </p>
                        <p className="text-ash-500">
                          Team members: your leader must invite your email first, then you can sign up and join the team
                          automatically.
                        </p>
                      </div>
                    </>
                  )}
                </div>
              </SysWindow>
            </div>
          </div>
        </div>
      </section>

      {!configured && (
        <div className="page-container py-6">
          <TerminalBlock title="setup_error" footer="exit: 1">
            <span className="terminal-crimson">!</span> {SUPABASE_NOT_CONFIGURED_MESSAGE}
          </TerminalBlock>
        </div>
      )}
    </div>
  );
}
