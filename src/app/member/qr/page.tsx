import Link from "next/link";
import { redirect } from "next/navigation";
import { ParticipantQrCard } from "@/components/participant/participant-qr-card";
import { EmptyState, ErrorState } from "@/components/state-cards";
import { SysWindow } from "@/components/os/window";
import { PixelLabel } from "@/components/os/pixel-label";
import { TerminalBlock } from "@/components/os/terminal-block";
import { getAuthContext } from "@/lib/data/auth";
import { fetchMyParticipantQr } from "@/lib/data/participant-qr";

export const dynamic = "force-dynamic";
export const metadata = { title: "My Personal QR" };

export default async function ParticipantQrPage() {
  const ctx = await getAuthContext();
  if (!ctx) {
    return <ErrorState title="Sign in required" message="Sign in to view your personal QR code." retryHref="/login" />;
  }
  if (ctx.profile.role === "admin") redirect("/admin");

  const result = await fetchMyParticipantQr(false);
  if (!result.ok) {
    if (result.reason === "no_team") {
      return (
        <div className="page-container py-16">
          <EmptyState
            title="No personal QR yet"
            description="Join or create a team to receive a QR code that identifies you personally."
            action={{ href: "/register", label: "Create or join a team" }}
          />
        </div>
      );
    }
    if (result.reason === "disqualified") {
      return <ErrorState title="Team disqualified" message={result.message} />;
    }
    return <ErrorState title="QR unavailable" message={result.message} retryHref="/member/qr" />;
  }

  const qr = result.qr;
  if (!qr) {
    return <ErrorState title="QR unavailable" message="No active participant QR is available." retryHref="/member/qr" />;
  }

  return (
    <div className="wallpaper relative min-h-[calc(100vh-8rem)]">
      <section className="relative overflow-hidden border-b-2 border-ink-700">
        <div className="pointer-events-none absolute -right-24 top-0 h-[340px] w-[340px] rounded-full bg-crimson-700/20 blur-[110px]" />
        <div className="page-container relative py-12 lg:py-16">
          <PixelLabel>{"// participant_qr"}</PixelLabel>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                Your personal <span className="text-crimson-400">QR</span>
              </h1>
              <p className="mt-4 max-w-2xl font-mono text-sm leading-relaxed text-ash-400">
                This code identifies you personally, not your team. Present it at check-in if asked for a participant
                pass. Your team QR remains separate for team verification.
              </p>
            </div>
            <Link href="/ticket" className="btn-secondary !py-2 text-ui">
              View team QR
            </Link>
          </div>
        </div>
      </section>

      <div className="space-y-6 page-container py-10 lg:py-14">
        <SysWindow title="participant.qr">
          <div className="p-5 sm:p-8">
            <ParticipantQrCard qr={qr} />
          </div>
        </SysWindow>
        <div className="grid gap-4 md:grid-cols-2">
          <TerminalBlock title="qr.identity" footer="owner-only">
            <span className="terminal-crimson">!</span> This credential is bound to your participant profile. It is
            never exposed on public team tickets or shared with other participants.
          </TerminalBlock>
          <TerminalBlock title="qr.rotation" footer="revoke: admin">
            <span className="terminal-crimson">?</span> Regenerating a personal QR invalidates the current code
            immediately. Administrators can revoke or regenerate credentials from the admin console.
          </TerminalBlock>
        </div>
      </div>
    </div>
  );
}