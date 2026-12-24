import Link from "next/link";
import { QrTicketCard } from "@/components/ticket/qr-ticket-card";
import { EmptyState, ErrorState } from "@/components/state-cards";
import { getAuthContext } from "@/lib/data/auth";
import { getTeamContext } from "@/lib/data/teams";
import { buildTeamTicket } from "@/lib/data/ticket";
import { SUPABASE_NOT_CONFIGURED_MESSAGE } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";
export const metadata = { title: "Team Ticket" };

export default async function TicketPage() {
  const ctx = await getAuthContext();
  if (!ctx) {
    return <ErrorState title="Sign in required" message="Sign in to view your team ticket." retryHref="/login" />;
  }
  if (ctx.profile.role === "admin") {
    return (
      <EmptyState
        title="Admins do not have a team ticket"
        description="Use the QR Verification section of the admin dashboard to generate and scan team tickets."
        action={{ href: "/admin/qr", label: "Open QR Verification" }}
      />
    );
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
    <div>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="badge-crimson">Auto-generated</span>
          <h1 className="page-title mt-4">Your team QR ticket</h1>
          <p className="page-subtitle">
            Present this QR code at check-in. Scanning it opens the virtual ticket with your team details.
          </p>
        </div>
        <Link href={ticket.ticket_url} className="btn-secondary !py-2 text-xs" target="_blank">
          Open virtual ticket
        </Link>
      </div>
      <QrTicketCard ticket={ticket} />
      <p className="mt-4 text-xs text-ash-400">
        Need to revoke a compromised QR code? Ask an admin to regenerate it in the admin dashboard.
      </p>
      {!process.env.NEXT_PUBLIC_SUPABASE_URL && <p className="mt-2 text-xs text-crimson-400">{SUPABASE_NOT_CONFIGURED_MESSAGE}</p>}
    </div>
  );
}
