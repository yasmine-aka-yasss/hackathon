"use client";

import { useState } from "react";
import { Check, Copy, Crown, Download, Ticket } from "lucide-react";
import type { TeamTicket } from "@/lib/types";

export function QrTicketCard({ ticket, className }: { ticket: TeamTicket; className?: string }) {
  const [copied, setCopied] = useState(false);
  const { team, members, registration_status, qr_data_url, ticket_url } = ticket;

  const copyLink = async () => {
    await navigator.clipboard.writeText(ticket_url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className={`surface overflow-hidden ${className ?? ""}`}>
      <div className="relative border-b border-ink-700/60 bg-gradient-to-r from-crimson-950/80 via-ink-900 to-ink-900 px-6 py-6 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.15em] text-crimson-400 uppercase">
              <Ticket className="h-4 w-4" /> Team ticket
            </span>
            <h2 className="mt-2 text-2xl font-black tracking-tight text-white sm:text-3xl">{team.name}</h2>
          </div>
          <span className={registration_status === "verified" ? "badge-success text-[10px]" : "badge-crimson text-[10px]"}>
            {registration_status === "verified" ? "Verified" : registration_status === "disqualified" ? "Disqualified" : "Registered"}
          </span>
        </div>
        <p className="mt-3 text-[11px] text-ash-400">
          Team ID: <span className="mono text-ash-300">{team.id}</span>
        </p>
      </div>

      <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[280px_1fr]">
        <div className="flex flex-col items-center">
          <div className="rounded-2xl bg-white p-3 shadow-xl shadow-black/50 ring-1 ring-crimson-800/40">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr_data_url} alt={`QR code for ${team.name}`} className="h-56 w-56" />
          </div>
          <p className="mt-3 text-center text-[10px] uppercase tracking-widest text-ash-400">
            Scan to open the virtual ticket
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button type="button" onClick={copyLink} className="btn-secondary !px-3 !py-1.5 text-xs">
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy link"}
            </button>
            <a href={qr_data_url} download={`ticket-${team.team_code}.png`} className="btn-secondary !px-3 !py-1.5 text-xs">
              <Download className="h-3.5 w-3.5" /> Save QR
            </a>
          </div>
        </div>

        <div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="surface-muted p-4">
              <p className="label">Team code</p>
              <p className="mono text-lg font-bold text-crimson-300">{team.team_code}</p>
            </div>
            <div className="surface-muted p-4">
              <p className="label">Registration status</p>
              <p className="text-lg font-bold capitalize text-white">{registration_status}</p>
            </div>
          </div>

          <h3 className="mt-6 text-[11px] font-bold tracking-[0.15em] text-white uppercase">Members ({members.length})</h3>
          <ul className="mt-3 divide-y divide-ink-700/60">
            {members.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <div className="min-w-0">
                  <span className="font-bold text-white">{m.full_name}</span>
                  {m.is_leader && (
                    <span className="badge-crimson text-[10px] ml-2 !py-0"><Crown className="h-3 w-3" /> Leader</span>
                  )}
                </div>
                <span className="truncate text-xs text-ash-400">{m.email}</span>
              </li>
            ))}
          </ul>

          <p className="mt-6 break-all rounded-lg border border-ink-700/60 bg-ink-950/70 px-3 py-2 mono text-[10px] text-ash-400">
            Ticket URL: {ticket_url}
          </p>
        </div>
      </div>
    </div>
  );
}
