import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Mail, Users, UserPlus } from "lucide-react";
import { Alert, ErrorState } from "@/components/state-cards";
import { SysWindow } from "@/components/os/window";
import { PixelLabel } from "@/components/os/pixel-label";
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
    <div className="relative">
      <section className="relative overflow-hidden border-b-2 border-ink-700">
        <div className="pointer-events-none absolute -right-32 -top-24 h-[400px] w-[400px] rounded-full bg-crimson-700/20 blur-[110px]" />
        <div className="relative mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-10 lg:py-16">
          <PixelLabel>{"// step_1_choose_role"}</PixelLabel>
          <h1 className="mt-3 max-w-3xl font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Join the <span className="text-crimson-400">hackathon</span>
          </h1>
          <p className="mt-4 max-w-2xl font-mono text-[11px] leading-relaxed text-ash-400 sm:text-sm">
            Are you forming a team, or joining one you were invited to? Teams have {EVENT.minTeamSize}–{EVENT.maxTeamSize}{" "}
            members including the leader. Each participant belongs to exactly one team.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
        {!settings.registration_open && (
          <SysWindow title="registration.closed" className="mb-8">
            <div className="p-6 text-center sm:p-8">
              <Alert>Registration is currently closed.</Alert>
              <p className="mt-4 font-mono text-[11px] text-ash-400">
                Contact the CyberTrace organizers if you think this is a mistake.
              </p>
            </div>
          </SysWindow>
        )}

        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-start">
          <SysWindow title="register.create_team" className="order-1 lg:-translate-y-2">
            <div className="p-6 sm:p-8">
              <div className="mb-5 flex h-12 w-12 items-center justify-center border-2 border-crimson-800 bg-crimson-950 text-crimson-400">
                <Users className="h-6 w-6" />
              </div>
              <h2 className="font-display text-2xl font-extrabold text-white">Create a new team</h2>
              <p className="mt-2 font-mono text-[11px] leading-relaxed text-ash-400">
                You become the team leader. Pick a name, declare your teammate emails, and invite them. Each participant
                belongs to exactly one team.
              </p>
              <ul className="mt-4 space-y-2 font-mono text-[11px] text-ash-400">
                <li><span className="text-crimson-400">›</span> Sign up with your email and password</li>
                <li><span className="text-crimson-400">›</span> Choose a unique team name</li>
                <li><span className="text-crimson-400">›</span> Declare 1–4 teammate emails to invite</li>
                <li><span className="text-crimson-400">›</span> Your QR ticket is generated automatically</li>
              </ul>
              {!settings.registration_open ? (
                <button className="btn-secondary mt-6 !py-2.5 text-xs" disabled>Registration closed</button>
              ) : (
                <Link href="/register/create" className="btn-primary mt-6 !py-2.5 text-xs">
                  Create team <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          </SysWindow>

          <SysWindow title="register.join_team" className="order-2 lg:translate-y-4">
            <div className="p-6 sm:p-8">
              <div className="mb-5 flex h-12 w-12 items-center justify-center border-2 border-ink-600 bg-ink-800 text-crimson-400">
                <UserPlus className="h-6 w-6" />
              </div>
              <h2 className="font-display text-2xl font-extrabold text-white">Join an existing team</h2>
              <p className="mt-2 font-mono text-[11px] leading-relaxed text-ash-400">
                Your team leader must have registered your email address first. Enter that email to verify your
                invitation, then complete your sign-up to join the team automatically.
              </p>
              <ul className="mt-4 space-y-2 font-mono text-[11px] text-ash-400">
                <li><span className="text-crimson-400">›</span> Enter the email your leader declared</li>
                <li><span className="text-crimson-400">›</span> We verify it against pending invitations</li>
                <li><span className="text-crimson-400">›</span> Sign up and join the team automatically</li>
                <li><span className="text-crimson-400">›</span> Cannot join a team you were not invited to</li>
              </ul>
              <Link href="/register/join" className="btn-secondary mt-6 !py-2.5 text-xs">
                Join team <Mail className="h-4 w-4" />
              </Link>
            </div>
          </SysWindow>
        </div>

        <div className="mt-10 border-t-2 border-ink-700 pt-6 text-center">
          <p className="mb-4 font-mono text-[10px] font-bold tracking-[0.2em] text-ash-500 uppercase">Already registered?</p>
          <Link href="/login" className="btn-secondary !py-2 text-xs">Sign in</Link>
        </div>
      </div>
    </div>
  );
}
