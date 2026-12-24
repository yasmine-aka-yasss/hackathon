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
  if (ctx) redirect(ctx.profile.role === "admin" ? "/admin" : "/register");

  const { error, next } = await searchParams;
  const configured = getSupabaseConfig().configured;

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="mb-8 text-center">
        <span className="badge-crimson">CyberTrace Hackathon</span>
        <h1 className="page-title mt-4">Welcome back</h1>
        <p className="page-subtitle mx-auto">Sign in to manage your team, ticket, project and submission.</p>
      </div>

      {!configured ? (
        <ErrorState title="Setup required" message={SUPABASE_NOT_CONFIGURED_MESSAGE} />
      ) : (
        <div className="surface p-6 sm:p-8">
          {error === "setup" && <div className="mb-4"><Alert>{SUPABASE_NOT_CONFIGURED_MESSAGE}</Alert></div>}
          <LoginForm next={next} />
        </div>
      )}
    </div>
  );
}
