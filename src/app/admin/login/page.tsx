import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { Alert, ErrorState } from "@/components/state-cards";
import { SysWindow } from "@/components/os/window";
import { PixelLabel } from "@/components/os/pixel-label";
import { TerminalBlock } from "@/components/os/terminal-block";
import { getAuthContext } from "@/lib/data/auth";
import { getSupabaseConfig, SUPABASE_NOT_CONFIGURED_MESSAGE } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export const metadata = { title: "Admin sign in" };

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const ctx = await getAuthContext();
  if (ctx) {
    if (ctx.profile.role === "admin") redirect("/admin/dashboard");
    redirect("/login");
  }

  const { error, next } = await searchParams;
  const configured = getSupabaseConfig().configured;

  return (
    <div className="relative">
      <section className="relative overflow-hidden border-b-2 border-ink-700">
        <div className="pointer-events-none absolute -right-24 top-0 h-[360px] w-[360px] rounded-full bg-crimson-700/20 blur-[110px]" />
        <div className="relative mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-10 lg:py-16">
          <PixelLabel>{"// admin_access"}</PixelLabel>
          <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Administrator <span className="text-crimson-400">sign in</span>
          </h1>
          <p className="mt-4 max-w-2xl font-mono text-[11px] leading-relaxed text-ash-400 sm:text-sm">
            This page is for event administrators only. Session and role are verified server-side on every admin request.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
        <div className="grid gap-6 lg:grid-cols-[1fr_320px] lg:items-start">
          <SysWindow title="admin.auth" className="order-1">
            <div className="p-5 sm:p-8">
              {!configured ? (
                <ErrorState title="Setup required" message={SUPABASE_NOT_CONFIGURED_MESSAGE} />
              ) : (
                <>
                  {error === "setup" && (
                    <div className="mb-4">
                      <Alert>{SUPABASE_NOT_CONFIGURED_MESSAGE}</Alert>
                    </div>
                  )}
                  {error === "member_not_admin" && (
                    <div className="mb-4">
                      <Alert title="Admin access required">
                        This account is not an administrator. Use the member sign-in page instead.
                      </Alert>
                    </div>
                  )}
                  {error === "admin_login_required" && (
                    <div className="mb-4">
                      <Alert title="Administrator sign in required">
                        Please sign in with an administrator account to access the admin dashboard.
                      </Alert>
                    </div>
                  )}
                  <LoginForm next={next} adminOnly />
                  <div className="mt-5 border-t-2 border-ink-700 pt-4 font-mono text-[11px] text-ash-400">
                    Signed in as a member?{" "}
                    <Link href="/login" className="font-bold text-crimson-300 hover:text-crimson-400">
                      Member sign in
                    </Link>
                  </div>
                </>
              )}
            </div>
          </SysWindow>

          <div className="order-2 lg:sticky lg:top-8">
            <TerminalBlock title="admin.audit" footer="role: root">
              <span className="terminal-crimson">$</span> login --admin
              {"\n"}
              <span className="terminal-crimson">[warn]</span> non-admin accounts are rejected
              {"\n"}
              <span className="terminal-ok">[ok]</span> role check enforced server-side
              {"\n"}
              <span className="text-ash-500">_</span>
            </TerminalBlock>
          </div>
        </div>
      </div>
    </div>
  );
}
