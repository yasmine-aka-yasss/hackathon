import Link from "next/link";
import { Activity, Cpu, ExternalLink, ScanLine, ShieldCheck, Users } from "lucide-react";
import { QrTerminal, type QrCard } from "@/components/admin/qr-terminal";
import { SysWindow } from "@/components/os/window";
import { PixelLabel } from "@/components/os/pixel-label";
import { TerminalBlock } from "@/components/os/terminal-block";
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
        <PixelLabel>{"// admin_qr"}</PixelLabel>
        <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          QR generation &amp; <span className="text-crimson-400">verification</span>
        </h1>
        <p className="mt-2 max-w-2xl font-mono text-sm leading-relaxed text-ash-400">
          Scan team tickets to verify attendance, inspect already-scanned warnings, and regenerate unique QR codes.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <SysWindow title="qr.verify">
            <div className="p-5 sm:p-8">
              <QrTerminal cards={cards} />
            </div>
          </SysWindow>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <TerminalBlock title="qr.scan_status" footer="device: admin-console">
            <span className="terminal-crimson">$</span> qr status --verbose
            {"\n"}
            <span className="terminal-ok">[ok]</span> scanner ready
            {"\n"}
            <span className="terminal-crimson">[warn]</span> camera idle (press start camera)
            {"\n"}
            <span className="terminal-ok">[ok]</span> manual entry ready
            {"\n"}
            <span className="terminal-crimson">[info]</span> {cards.length} ticket(s) indexed
            {"\n"}
            <span className="text-ash-500">_</span>
          </TerminalBlock>

          <SysWindow title="qr.health">
            <div className="space-y-3 p-5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-crimson-400" />
                <h2 className="font-display text-base font-extrabold text-white">Ticket integrity</h2>
              </div>
              <dl className="space-y-2 font-mono text-xs">
                <div className="flex items-center justify-between gap-3 border-b border-ink-700/60 pb-2">
                  <dt className="text-ash-400">REGISTERED TEAMS</dt>
                  <dd className="font-bold text-white">{cards.length}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 border-b border-ink-700/60 pb-2">
                  <dt className="text-ash-400">TOKEN LENGTH</dt>
                  <dd className="font-bold text-white">64 hex</dd>
                </div>
                <div className="flex items-center justify-between gap-3 border-b border-ink-700/60 pb-2">
                  <dt className="text-ash-400">TOKEN SOURCE</dt>
                  <dd className="font-bold text-white">crypto random</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-ash-400">REGEN POLICY</dt>
                  <dd className="font-bold text-white">invalidate old</dd>
                </div>
              </dl>
              <div className="mt-4 flex items-start gap-2 border border-ink-700 bg-transparent/60 p-3 font-mono text-sm text-ash-300">
                <Activity className="mt-0.5 h-4 w-4 shrink-0 text-crimson-400" />
                <span>
                  Verification is server-side. Regenerating a token immediately invalidates the previous ticket link.
                </span>
              </div>
            </div>
          </SysWindow>

          <SysWindow title="qr.quick_links">
            <div className="space-y-2 p-4">
              {[
                { href: "/admin/teams", label: "teams.db / rosters & status", icon: Users },
                { href: "/admin/submissions", label: "submissions.files / review", icon: ScanLine },
                { href: "/admin/project", label: "project.config / reveal & deadline", icon: Cpu },
              ].map((link) => {
                const Icon = link.icon;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="group flex items-center justify-between gap-3 border-2 border-ink-700 bg-transparent/60 px-3 py-2.5 transition-colors hover:border-crimson-600 hover:bg-transparent"
                  >
                    <span className="flex min-w-0 items-center gap-2 font-mono text-ui text-ash-300 group-hover:text-white">
                      <Icon className="h-4 w-4 shrink-0 text-crimson-400" />
                      <span className="truncate">{link.label}</span>
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-ash-500 group-hover:text-crimson-300" />
                  </Link>
                );
              })}
            </div>
          </SysWindow>
        </div>
      </div>
    </div>
  );
}