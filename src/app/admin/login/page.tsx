import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { Alert, ErrorState } from "@/components/state-cards";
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
    <div className="mx-auto max-w-md py-6">
      <div className="mb-8 text-center">
        <span className="badge-crimson">CyberTrace Hackathon &middot; Admin</span>
        <h1 className="page-title mt-4">Administrator sign in</h1>
        <p className="page-subtitle mx-auto">
          This page is for event administrators only.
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
        </div>
      )}
    </div>
  );
}
