import { redirect } from "next/navigation";
import { SignupForm } from "@/components/auth/signup-form";
import { Alert, ErrorState } from "@/components/state-cards";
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
    <div className="mx-auto max-w-md py-6">
      <div className="mb-8 text-center">
        <span className="badge-crimson">Step 2 · Leader sign-up</span>
        <h1 className="page-title mt-4">Create your team</h1>
        <p className="page-subtitle mx-auto">
          Sign up as the team leader. After your account is created, you&rsquo;ll pick a team name and invite your
          teammates by email.
        </p>
      </div>

      {!settings.registration_open && (
        <div className="surface mb-8 p-6 sm:p-8">
          <Alert>Registration is currently closed.</Alert>
        </div>
      )}

      <div className="surface p-6 sm:p-8">
        <SignupForm next="/register/create/team" />
        <p className="text-center text-xs text-ash-400 mt-6">
          Already have an account? <a href="/login" className="font-semibold text-crimson-300 hover:text-crimson-400">Sign in</a>
          , then create your team.
        </p>
      </div>
    </div>
  );
}
