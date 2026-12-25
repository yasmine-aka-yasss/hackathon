import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { Alert, ErrorState } from "@/components/state-cards";
import { getAuthContext } from "@/lib/data/auth";
import { getSupabaseConfig, SUPABASE_NOT_CONFIGURED_MESSAGE } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export const metadata = { title: "Admin Sign in" };

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const ctx = await getAuthContext();
  if (ctx) {
    if (ctx.profile.role === "admin") redirect("/admin/dashboard");
    redirect("/login?error=admin_only");
  }

  const { error, next } = await searchParams;
  const configured = getSupabaseConfig().configured;

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="mb-8 text-center">
        <span className="badge-crimson">CyberTrace Hackathon &middot; Admin</span>
        <h1 className="page-title mt-4">Administrator sign in</h1>
        <p className="page-subtitle mx-auto">
          This page is for event administrators only. Team leaders and members should use the participant sign-in.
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
              <Alert title="Participant account">
                This account is not an administrator. Use the participant sign-in page instead.
              </Alert>
            </div>
          )}
          {error === "member_not_admin" && (
            <div className="mb-4">
              <Alert title="Admin access required">
                You are signed in as a participant. Sign in with an administrator account to access the dashboard.
              </Alert>
            </div>
          )}
          <LoginForm next={next} adminOnly />
          <p className="text-center text-xs text-ash-400 mt-6">
            Not an administrator?{" "}
            <a href="/login" className="font-semibold text-crimson-300 hover:text-crimson-400">
              Participant sign in
            </a>
          </p>
        </div>
      )}
    </div>
  );
}
