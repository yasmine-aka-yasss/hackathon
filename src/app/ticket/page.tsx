import Link from "next/link";
import { QrTicketCard } from "@/components/ticket/qr-ticket-card";
import { EmptyState, ErrorState } from "@/components/state-cards";
import { SysWindow } from "@/components/os/window";
import { PixelLabel } from "@/components/os/pixel-label";
import { TerminalBlock } from "@/components/os/terminal-block";
import { getAuthContext } from "@/lib/data/auth";
import { getTeamContext } from "@/lib/data/teams";
import { buildTeamTicket } from "@/lib/data/ticket";
import { SUPABASE_NOT_CONFIGURED_MESSAGE } from "@/lib/supabase/config";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";
export const metadata = { title: "Team Ticket" };

export default async function TicketPage() {
  const ctx = await getAuthContext();
  if (!ctx) {
    return <ErrorState title="Sign in required" message="Sign in to view your team ticket." retryHref="/login" />;
  }
  if (ctx.profile.role === "admin") {
    redirect("/admin");
  }

  const { team, members } = await getTeamContext(ctx.profile);
  if (!team) {
    return (
      <EmptyState
        title="No ticket yet"
        description="Create your team during registration and your QR ticket will be generated automatically."
        action={{ href: "/register", label: "Create your team" }}
      />
    );
  }

  const ticket = await buildTeamTicket(team, members);

  return (
    <div className="wallpaper relative min-h-[calc(100vh-8rem)]">
      <section className="relative overflow-hidden border-b-2 border-ink-700">
        <div className="pointer-events-none absolute -right-24 top-0 h-[340px] w-[340px] rounded-full bg-crimson-700/20 blur-[110px]" />
        <div className="page-container relative py-12 lg:py-16">
          <PixelLabel>{"// team_ticket"}</PixelLabel>
          <div className="mt-3 grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <h1 className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                Your team <span className="text-crimson-400">QR ticket</span>
              </h1>
              <p className="mt-4 max-w-2xl font-mono text-sm leading-relaxed text-ash-400">
                Present this QR code at check-in. Scanning it opens the virtual ticket with your team details. The token
                is cryptographically random and cannot be guessed.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href={ticket.ticket_url} className="btn-secondary !py-2 text-ui" target="_blank">
                Open virtual ticket
              </Link>
              <Link href="/member/qr" className="btn-secondary !py-2 text-ui">
                My personal QR
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="space-y-6 page-container py-10 lg:py-14">
        <SysWindow title="ticket.qr">
          <div className="p-5 sm:p-8">
            <QrTicketCard ticket={ticket} />
          </div>
        </SysWindow>
        <div className="grid gap-4 md:grid-cols-2">
          <TerminalBlock title="ticket.notes" footer="revoke: admin">
            <span className="terminal-crimson">?</span> Need to revoke a compromised QR code? Ask an admin to regenerate it in the admin dashboard.
          </TerminalBlock>
          {!process.env.NEXT_PUBLIC_SUPABASE_URL && (
            <TerminalBlock title="supabase" footer="misconfigured">
              <span className="terminal-crimson">!</span> {SUPABASE_NOT_CONFIGURED_MESSAGE}
            </TerminalBlock>
          )}
        </div>
      </div>
    </div>
  );
}
