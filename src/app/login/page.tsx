import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { Alert, ErrorState } from "@/components/state-cards";
import { getAuthContext } from "@/lib/data/auth";
import { getSupabaseConfig, SUPABASE_NOT_CONFIGURED_MESSAGE } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export const metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const ctx = await getAuthContext();
  if (ctx) {
    if (ctx.profile.role === "admin") redirect("/admin/dashboard");
    redirect("/member/dashboard");
  }

  const { error, next } = await searchParams;
  const configured = getSupabaseConfig().configured;

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="mb-8 text-center">
        <span className="badge-crimson">CyberTrace Hackathon</span>
        <h1 className="page-title mt-4">Welcome back</h1>
        <p className="page-subtitle mx-auto">
          Sign in to manage your team, ticket, project and submission. Team leaders and members sign in here.
        </p>
      </div>

      {!configured ? (
        <ErrorState title="Setup required" message={SUPABASE_NOT_CONFIGURED_MESSAGE} />
      ) : (
        <div className="surface p-6 sm:p-8">
          {error === "setup" && (
            <div className="mb-4">
              <Alert>{SUPABASE_NOT_CONFIGURED_MESSAGE}</Alert>
            </div>
          )}
          {error === "admin_only" && (
            <div className="mb-4">
              <Alert title="Administrator account">
                This account is an administrator. Use the administrator sign-in page instead.
              </Alert>
            </div>
          )}
          <LoginForm next={next} />
          <p className="text-center text-xs text-ash-400">
            New team leader?{" "}
            <a href="/register" className="font-semibold text-crimson-300 hover:text-crimson-400">
              Create your account &amp; team
            </a>
          </p>
          <p className="text-center text-[11px] text-ash-400/80">
            Team members: you cannot self-register — your leader adds you by email, then you can sign in here.
          </p>
          <p className="text-center text-xs text-ash-400 mt-4">
            Event administrator?{" "}
            <a href="/admin/login" className="font-semibold text-crimson-300 hover:text-crimson-400">
              Administrator sign in
            </a>
          </p>
        </div>
      )}
    </div>
  );
}
