import { redirect } from "next/navigation";
import { CreateTeamForm } from "@/components/register/create-team-form";
import { Alert, ErrorState } from "@/components/state-cards";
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
    <div className="mx-auto max-w-2xl py-6">
      <div className="mb-8">
        <span className="badge-crimson">Step 3 · Team details</span>
        <h1 className="page-title mt-4">Create your team</h1>
        <p className="page-subtitle">
          Signed in as <strong className="text-white">{ctx.profile.full_name}</strong> ({ctx.email}). You can create one
          team; after that you can only be added to another team by its leader.
        </p>
      </div>

      {!settings.registration_open && (
        <div className="surface mb-8 p-6 sm:p-8">
          <Alert>Registration is currently closed.</Alert>
        </div>
      )}

      <div className="surface p-6 sm:p-8">
        <CreateTeamForm leaderEmail={ctx.email} />
      </div>
    </div>
  );
}
