import { QrTerminal, type QrCard } from "@/components/admin/qr-terminal";
import { getAllTeams } from "@/lib/data/teams";
import { generateQrDataUrl, getTicketUrl } from "@/lib/qr";

export const dynamic = "force-dynamic";
export const metadata = { title: "QR Verification" };

export default async function AdminQrPage() {
  const rows = await getAllTeams();
  const cards: QrCard[] = await Promise.all(
    rows.map(async ({ team }) => ({
      id: team.id,
      name: team.name,
      teamCode: team.team_code,
      token: team.qr_token,
      ticketUrl: getTicketUrl(team.qr_token),
      qrDataUrl: await generateQrDataUrl(getTicketUrl(team.qr_token)),
    })),
  );

  return (
    <div className="space-y-6">
      <div>
        <span className="badge-crimson">Check-in</span>
        <h1 className="page-title mt-4">QR generation & verification</h1>
        <p className="page-subtitle">
          Scan team tickets to verify attendance, inspect already-scanned warnings, and regenerate unique QR codes.
        </p>
      </div>
      <QrTerminal cards={cards} />
    </div>
  );
}
