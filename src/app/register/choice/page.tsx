import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Mail, Users, UserPlus } from "lucide-react";
import { Alert, ErrorState } from "@/components/state-cards";
import { getAuthContext } from "@/lib/data/auth";
import { getPublicSettings } from "@/lib/data/settings";
import { EVENT } from "@/lib/config";

export const dynamic = "force-dynamic";
export const metadata = { title: "Registration" };

export default async function RegisterChoicePage() {
  const ctx = await getAuthContext();
  if (ctx) {
    if (ctx.profile.role === "admin") redirect("/admin/dashboard");
    redirect("/register");
  }

  const { settings, error: settingsError } = await getPublicSettings();
  if (settingsError || !settings) {
    return <ErrorState title="Registration unavailable" message={settingsError ?? "Event settings could not be loaded."} />;
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-10 text-center">
        <span className="badge-crimson">Step 1 · Choose your role</span>
        <h1 className="page-title mt-4">Join the hackathon</h1>
        <p className="page-subtitle mx-auto max-w-lg">
          Are you forming a team, or joining one you were invited to? Teams have {EVENT.minTeamSize}–{EVENT.maxTeamSize}
          members including the leader.
        </p>
      </div>

      {!settings.registration_open && (
        <div className="surface mb-10 p-6 sm:p-8 text-center">
          <Alert>Registration is currently closed.</Alert>
          <p className="mt-4 text-xs text-ash-400">
            Contact the CyberTrace organizers if you think this is a mistake.
          </p>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="surface p-8 sm:p-12 hover:border-crimson-700 transition border border-ink-700/60">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-crimson-950 text-crimson-400 mb-5">
            <Users className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-bold text-white mb-3">Create a new team</h2>
          <p className="text-sm text-ash-400 mb-6">
            You become the team leader. Pick a name, declare your teammate emails, and invite them. Each participant
            belongs to exactly one team.
          </p>
          <ul className="space-y-2 text-xs text-ash-400 mb-8">
            <li>• Sign up with your email and password</li>
            <li>• Choose a unique team name</li>
            <li>• Declare 1–4 teammate emails to invite</li>
            <li>• Your QR ticket is generated automatically</li>
          </ul>
          {!settings.registration_open ? (
            <button className="btn-secondary !py-2.5 text-xs" disabled>
              Registration closed
            </button>
          ) : (
            <Link href="/register/create" className="btn-primary !py-2.5 text-xs flex items-center gap-2">
              Create team <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </section>

        <section className="surface p-8 sm:p-12 hover:border-crimson-700 transition border border-ink-700/60">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-crimson-950 text-crimson-400 mb-5">
            <UserPlus className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-bold text-white mb-3">Join an existing team</h2>
          <p className="text-sm text-ash-400 mb-6">
            Your team leader must have registered your email address first. Enter that email to verify your invitation,
            then complete your sign-up to join the team automatically.
          </p>
          <ul className="space-y-2 text-xs text-ash-400 mb-8">
            <li>• Enter the email your leader declared</li>
            <li>• We verify it against pending invitations</li>
            <li>• Sign up and join the team automatically</li>
            <li>• Cannot join a team you were not invited to</li>
          </ul>
          <Link href="/register/join" className="btn-primary !py-2.5 text-xs flex items-center gap-2">
            Join team <Mail className="h-4 w-4" />
          </Link>
        </section>
      </div>

      <div className="mt-10 border-t border-ink-700/70 pt-8 text-center">
        <p className="text-xs text-ash-400 mb-4">Already registered?</p>
        <Link href="/login" className="btn-secondary !py-2 text-xs">
          Sign in
        </Link>
      </div>
    </div>
  );
}
