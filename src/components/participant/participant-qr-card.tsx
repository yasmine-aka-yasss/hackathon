"use client";

import { useState, useTransition } from "react";
import { Download, QrCode, RefreshCw, ShieldCheck } from "lucide-react";
import { regenerateMyParticipantQrAction } from "@/lib/actions/participant-qr";
import type { ParticipantQr } from "@/lib/data/participant-qr";
import { Alert } from "@/components/state-cards";

export function ParticipantQrCard({ qr }: { qr: ParticipantQr }) {
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [regenerated, setRegenerated] = useState<{ qrDataUrl: string; updatedAt: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const qrDataUrl = regenerated?.qrDataUrl ?? qr.qrDataUrl;
  const updatedAt = regenerated?.updatedAt ?? qr.updatedAt;

  const handleRegenerate = () => {
    setError(null);
    setRegenerated(null);
    setConfirming(false);
    startTransition(async () => {
      const res = await regenerateMyParticipantQrAction();
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setRegenerated({ qrDataUrl: res.data.qrDataUrl, updatedAt: res.data.updatedAt });
    });
  };

  return (
    <div className="surface overflow-hidden">
      <div className="border-b border-ink-700/60 bg-gradient-to-r from-crimson-950/80 via-ink-900 to-ink-900 px-6 py-6 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.15em] text-crimson-400 uppercase">
              <QrCode className="h-4 w-4" /> Personal identity QR
            </span>
            <h2 className="mt-2 text-2xl font-black tracking-tight text-white sm:text-3xl">{qr.fullName}</h2>
          </div>
          <span className="badge-crimson text-xs">Active credential</span>
        </div>
        <p className="mt-3 text-sm text-ash-400">
          This code identifies you personally for event check-in. It is separate from your team QR code.
        </p>
      </div>

      <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[280px_1fr]">
        <div className="flex flex-col items-center">
          <div className="rounded-2xl bg-white p-3 shadow-xl shadow-black/50 ring-1 ring-crimson-800/40">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qrDataUrl} alt={`Personal QR code for ${qr.fullName}`} className="h-56 w-56" />
          </div>
          <p className="mt-3 text-center text-sm uppercase tracking-widest text-ash-400">Scan to identify yourself</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <a href={qrDataUrl} download={`participant-${qr.teamCode}.png`} className="btn-secondary !px-3 !py-1.5 text-ui">
              <Download className="h-3.5 w-3.5" /> Save QR
            </a>
            <button
              type="button"
              onClick={() => setConfirming((value) => !value)}
              disabled={pending}
              className="btn-secondary !px-3 !py-1.5 text-ui"
            >
              <RefreshCw className="h-3.5 w-3.5" /> {pending ? "Regenerating…" : "Regenerate"}
            </button>
          </div>
        </div>

        <div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="surface-muted p-4">
              <p className="label">Team</p>
              <p className="text-lg font-bold text-white">{qr.teamName}</p>
              <p className="mono text-xs text-ash-400">{qr.teamCode}</p>
            </div>
            <div className="surface-muted p-4">
              <p className="label">Team status</p>
              <p className="text-lg font-bold capitalize text-white">{qr.teamStatus}</p>
              <p className="mono text-xs text-ash-400">Updated {updatedAt.slice(0, 19).replace("T", " ")} UTC</p>
            </div>
          </div>

          <div className="mt-6 flex items-start gap-3 rounded-lg border border-ash-200/20 bg-ink-950/60 p-4">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-crimson-400" />
            <div className="text-sm leading-relaxed text-ash-300">
              <p className="font-bold text-white">What this code is</p>
              <p className="mt-1">
                It is bound to your participant profile and works only while your team registration is active. Team
                check-in uses a separate team QR code; this personal code is never treated as a team credential.
              </p>
            </div>
          </div>

          {confirming && (
            <div className="mt-4 border border-crimson-500/50 bg-crimson-950/40 p-4">
              <p className="font-bold text-white">Regenerate your personal QR?</p>
              <p className="mt-1 text-sm text-ash-300">
                The current code will stop working immediately. Any scanner holding the old code will fail.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={handleRegenerate} disabled={pending} className="btn-primary !px-3 !py-1.5 text-ui">
                  {pending ? "Regenerating…" : "Yes, regenerate"}
                </button>
                <button type="button" onClick={() => setConfirming(false)} disabled={pending} className="btn-secondary !px-3 !py-1.5 text-ui">
                  Cancel
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="mt-4">
              <Alert title="Could not regenerate QR">{error}</Alert>
            </div>
          )}

          {regenerated && !error && (
            <div className="mt-4">
              <Alert tone="success" title="QR regenerated">
                Your new code is displayed above. The previous code no longer works.
              </Alert>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}