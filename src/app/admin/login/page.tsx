import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { AdminLoginForm } from "@/components/admin/admin-login-form";
import { Alert, ErrorState } from "@/components/state-cards";
import { SysWindow } from "@/components/os/window";
import { PixelLabel } from "@/components/os/pixel-label";
import { TerminalBlock } from "@/components/os/terminal-block";
import { StatusLED } from "@/components/os/status-bar";
import { getAuthContext } from "@/lib/data/auth";
import { getSupabaseConfig, SUPABASE_NOT_CONFIGURED_MESSAGE } from "@/lib/supabase/config";
import { EVENT } from "@/lib/config";
import { VirusLogo } from "@/components/brand/virus-logo";

export const dynamic = "force-dynamic";

export const metadata = { title: "Administrator sign in" };

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const ctx = await getAuthContext();
  if (ctx?.profile.role === "admin") redirect("/admin");

  const { error } = await searchParams;
  const configured = getSupabaseConfig().configured;

  return (
    <div className="admin-console min-h-[calc(100vh-8rem)]">
      <div className="statusbar no-select border-b-2 border-ink-700">
        <div className="page-container flex flex-wrap items-center justify-between gap-2 py-1">
          <div className="flex items-center gap-3">
            <StatusLED on label="ADMIN GATEWAY" />
            <span className="hidden text-ash-400 sm:inline">|</span>
            <span>ROLE:ROOT</span>
          </div>
          <span className="hidden text-ash-400 sm:inline">TZ:AFRICA/TUNIS</span>
        </div>
      </div>

      <div className="mx-auto w-full max-w-[1120px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="mb-8 flex items-center gap-3">
          <VirusLogo className="h-10 w-auto shrink-0" priority />
          <span className="leading-tight">
            <span className="block font-display text-sm font-extrabold tracking-tight text-white">{EVENT.club}</span>
            <span className="block font-mono text-xs font-bold tracking-widest text-crimson-400">
              {EVENT.name} / administration console
            </span>
          </span>
        </div>

        <div className="mb-8">
          <PixelLabel>{"// admin_access"}</PixelLabel>
          <h1 className="mt-3 font-display font-extrabold tracking-tight text-white">
            Administrator <span className="text-crimson-400">sign in</span>
          </h1>
          <p className="mt-4 max-w-2xl font-mono text-sm leading-relaxed text-ash-400">
            Dedicated authentication gateway for event administrators. Role and permissions are verified server-side on every console request.
          </p>
        </div>

        {ctx && (
          <div className="mb-6">
            <Alert title="Admin access required" hint="Your account belongs to a participant or team, not the administration console.">
              <ShieldAlert className="mr-2 inline h-4 w-4" />
              This session does not have administrator privileges.{" "}
              <Link href="/member/dashboard" className="font-bold text-crimson-300 underline">
                Return to your dashboard
              </Link>
            </Alert>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
          <SysWindow title="admin.auth" padding="p-5 sm:p-8">
            {!configured ? (
              <ErrorState title="Setup required" message={SUPABASE_NOT_CONFIGURED_MESSAGE} />
            ) : (
              <>
                {error === "admin_login_required" && (
                  <div className="mb-5">
                    <Alert title="Administrator sign in required">
                      Sign in with an administrator account to access the console.
                    </Alert>
                  </div>
                )}
                {error === "member_not_admin" && (
                  <div className="mb-5">
                    <Alert title="Admin access required">
                      That account is not an administrator. Participant sign-in stays at /login.
                    </Alert>
                  </div>
                )}
                {!ctx && <AdminLoginForm />}
                {ctx && (
                  <p className="font-mono text-sm text-ash-400">
                    You are already signed in as {ctx.profile.email}. Administrator credentials are required to continue.
                  </p>
                )}
              </>
            )}
          </SysWindow>

          <TerminalBlock title="admin.audit" footer="role: root / server-verified">
            <span className="terminal-crimson">$</span> gateway --admin --strict
            {"\n"}
            <span className="terminal-ok">[ok]</span> session role checked against profiles
            {"\n"}
            <span className="terminal-crimson">[warn]</span> non-admin accounts are rejected
            {"\n"}
            <span className="terminal-ok">[ok]</span> all /admin/* routes protected
            {"\n"}
            <span className="text-ash-500">_</span>
          </TerminalBlock>
        </div>
      </div>
    </div>
  );
}
