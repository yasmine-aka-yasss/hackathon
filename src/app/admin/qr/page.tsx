import { QrTerminal, type QrCard } from "@/components/admin/qr-terminal";
import { SysWindow } from "@/components/os/window";
import { PixelLabel } from "@/components/os/pixel-label";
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
    <div className="space-y-8">
      <div>
        <PixelLabel>{"// admin_qr"}</PixelLabel>
        <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          QR generation &amp; <span className="text-crimson-400">verification</span>
        </h1>
        <p className="mt-2 max-w-2xl font-mono text-[11px] leading-relaxed text-ash-400">
          Scan team tickets to verify attendance, inspect already-scanned warnings, and regenerate unique QR codes.
        </p>
      </div>
      <SysWindow title="qr.verify">
        <div className="p-5 sm:p-8">
          <QrTerminal cards={cards} />
        </div>
      </SysWindow>
    </div>
  );
}
