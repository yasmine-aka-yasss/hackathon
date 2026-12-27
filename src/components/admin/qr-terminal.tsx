"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import jsQR from "jsqr";
import { Camera, CheckCircle2, Copy, ExternalLink, QrCode, RefreshCw, Search, Square, Upload } from "lucide-react";
import { regenerateQrTokenAction, verifyTicketAction } from "@/lib/actions/qr";
import { recordAttendanceAction, scanAttendanceAction, type AttendanceScanRow } from "@/lib/actions/attendance";
import type { TicketVerificationResult } from "@/lib/types";
import { Alert } from "@/components/state-cards";

export interface QrCard {
  id: string;
  name: string;
  teamCode: string;
  ticketUrl: string;
  qrDataUrl: string;
  token: string;
}

export function QrTerminal({ cards }: { cards: QrCard[] }) {
  const [manual, setManual] = useState("");
  const [result, setResult] = useState<TicketVerificationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [pending, startTransition] = useTransition();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const [attendance, setAttendance] = useState<AttendanceScanRow[] | null>(null);
  const [attendanceError, setAttendanceError] = useState<string | null>(null);
  const [attendanceLoading, setAttendanceLoading] = useState(false);

  const loadAttendance = (input: string) => {
    setAttendanceError(null);
    setAttendanceLoading(true);
    startTransition(async () => {
      try {
        const res = await scanAttendanceAction(input);
        if (res.ok) {
          setAttendance(res.data ?? []);
        } else {
          setAttendance([]);
          setAttendanceError(res.message ?? "Could not load attendance.");
        }
      } finally {
        setAttendanceLoading(false);
      }
    });
  };

  const retryAttendance = () => loadAttendance(manual);

  const mark = async (eventId: string) => {
    startTransition(async () => {
      const res = await recordAttendanceAction(manual, eventId);
      if (res.ok) loadAttendance(manual);
      else setAttendanceError(res.message ?? "Could not record attendance.");
    });
  };

  const verify = (input: string) => {
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const res = await verifyTicketAction(input);
      if (!res.ok) {
        setResult(null);
        setAttendance(null);
        setError(res.error);
        return;
      }
      setResult(res.data);
      if (res.data.found && res.data.team) loadAttendance(input);
    });
  };

  const decodeImage = async (file: File) => {
    setError(null);
    try {
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable");
      ctx.drawImage(bitmap, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height);
      bitmap.close();
      if (!code) {
        setError("No QR code found in this image.");
        return;
      }
      verify(code.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read QR image.");
    }
  };

  const stopCamera = () => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOn(false);
  };

  useEffect(() => stopCamera, []);

  const startCamera = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      streamRef.current = stream;
      setCameraOn(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => undefined);
        }
        const scanFrame = () => {
          const video = videoRef.current;
          const canvas = canvasRef.current;
          if (!video || !canvas || video.readyState < 2) {
            rafRef.current = requestAnimationFrame(scanFrame);
            return;
          }
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(data.data, data.width, data.height);
            if (code) {
              stopCamera();
              verify(code.data);
              return;
            }
          }
          rafRef.current = requestAnimationFrame(scanFrame);
        };
        rafRef.current = requestAnimationFrame(scanFrame);
      });
    } catch {
      setError("Camera access failed. Upload a QR image or paste a token instead.");
    }
  };

  return (
    <div className="space-y-6">
      {error && <Alert>{error}</Alert>}
      {notice && <Alert tone="success">{notice}</Alert>}

      <div className="surface p-6 sm:p-8 slide-up">
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <QrCode className="h-5 w-5 text-crimson-400" /> Verify a ticket
          </h2>
          <p className="mt-1 text-sm text-ash-400">
            Scan with the camera, upload a screenshot of the QR code, or paste a token / ticket URL.
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            {cameraOn ? (
              <button type="button" onClick={stopCamera} className="btn-danger !py-2 text-ui">
                <Square className="h-3.5 w-3.5" /> Stop camera
              </button>
            ) : (
              <button type="button" onClick={startCamera} className="btn-primary !py-2 text-ui">
                <Camera className="h-3.5 w-3.5" /> Start camera
              </button>
            )}
            <label className="btn-secondary cursor-pointer !py-2 text-ui">
              <Upload className="h-3.5 w-3.5" /> Upload QR image
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) decodeImage(f);
                }}
              />
            </label>
          </div>

          {cameraOn && (
            <div className="mt-4 overflow-hidden rounded-xl border border-ink-700 bg-black">
              <video ref={videoRef} playsInline muted className="mx-auto max-h-64 w-full object-contain" />
            </div>
          )}
          <canvas ref={canvasRef} className="hidden" />

          <form
            className="mt-5"
            onSubmit={(e) => {
              e.preventDefault();
              verify(manual);
            }}
          >
            <label className="label" htmlFor="token-input">Token or ticket URL</label>
            <div className="flex gap-2">
              <input
                id="token-input"
                value={manual}
                onChange={(e) => setManual(e.target.value)}
                className="field flex-1 mono text-xs"
                placeholder="Paste 64-character token or /ticket/... link"
              />
              <button type="submit" disabled={pending || !manual.trim()} className="btn-secondary !py-2 text-ui">
                <Search className="h-3.5 w-3.5" /> Verify
              </button>
            </div>
          </form>

          {result && (
            <div className="mt-6 border-t border-ink-700/60 pt-5">
              {result.found && result.team ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-crimson-300">
                    <CheckCircle2 className="h-5 w-5" />
                    <span className="font-bold">Valid ticket — {result.team.name}</span>
                  </div>
                  {result.already_verified && (
                    <Alert tone="info">
                      This ticket was already scanned previously (first scan:{" "}
                      {result.first_verified_at ? new Date(result.first_verified_at).toLocaleString() : "unknown"}).
                    </Alert>
                  )}
                  <dl className="surface-muted grid gap-3 p-4 text-sm sm:grid-cols-2">
                    <div><dt className="label">Team ID</dt><dd className="mono text-white">{result.team.id}</dd></div>
                    <div><dt className="label">Team code</dt><dd className="mono text-crimson-300">{result.team.team_code}</dd></div>
                    <div><dt className="label">Status</dt><dd className="capitalize text-white">{result.team.status}</dd></div>
                    <div><dt className="label">Members</dt><dd className="text-white">{result.team.member_count} / 5</dd></div>
                  </dl>
                  <ul className="text-sm text-ash-300">
                    {result.team.members.map((m) => (
                      <li key={m.id} className="py-1">
                        {m.full_name} {m.is_leader && <span className="badge-crimson text-xs ml-1 !py-0">Leader</span>}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 border-t border-ink-700/60 pt-4">
                    <h3 className="font-mono text-xs font-bold text-ash-300">ATTENDANCE</h3>
                    {attendanceError && <Alert>{attendanceError}</Alert>}
                    {attendanceLoading ? (
                      <p className="mt-2 text-sm text-ash-400">Loading attendance…</p>
                    ) : attendance === null ? (
                      <div className="mt-2 space-y-2 text-sm text-ash-400">
                        <p>No attendance loaded.</p>
                        <button type="button" className="btn-secondary !py-1 text-xs" onClick={retryAttendance}>Retry</button>
                      </div>
                    ) : attendance.length === 0 ? (
                      <p className="mt-2 text-sm text-ash-400">No dinner or coffee-break events scheduled.</p>
                    ) : (
                      <ul className="mt-2 space-y-2">
                        {attendance.map((row) => (
                          <li key={row.scheduleItemId} className="flex items-center justify-between gap-3 text-sm">
                            <span>
                              <span className="font-bold text-white">{row.eventTitle}</span>
                              <span className="ml-2 text-xs text-ash-400">{row.category}</span>
                            </span>
                            {row.attended ? (
                              <span className="badge-crimson text-xs">Attended</span>
                            ) : (
                              <button
                                type="button"
                                disabled={pending}
                                onClick={() => mark(row.scheduleItemId)}
                                className="btn-secondary !py-1 text-xs"
                              >
                                Mark attended
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              ) : (
                <Alert>Invalid ticket: no team matches this QR code.</Alert>
          )}
        </div>
          )}

      </div>

      <div className="surface p-6 sm:p-8 slide-up" style={{ animationDelay: "100ms" }}>
          <h2 className="text-lg font-bold text-white">Generated team QR codes</h2>
          <p className="mt-1 text-sm text-ash-400">
            Each team has a unique 64-character random token. Regenerating invalidates the old ticket immediately.
          </p>
          {cards.length === 0 ? (
            <p className="mt-5 text-sm text-ash-400">No teams registered yet.</p>
          ) : (
            <ul className="mt-5 max-h-[620px] space-y-3 overflow-y-auto pr-1">
              {cards.map((card) => (
                <li key={card.id} className="surface-muted flex items-center gap-4 p-4 slide-up">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={card.qrDataUrl} alt={`QR for ${card.name}`} className="h-20 w-20 shrink-0 rounded-lg bg-white p-1" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-white">{card.name}</p>
                    <p className="mono text-xs text-crimson-300">{card.teamCode}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <a href={`/ticket/${card.token}`} target="_blank" rel="noreferrer" className="text-xs text-crimson-300 hover:underline inline-flex items-center gap-1">
                        <ExternalLink className="h-3 w-3" /> Virtual ticket
                      </a>
                      <button
                        type="button"
                        onClick={() => navigator.clipboard.writeText(card.ticketUrl)}
                        className="text-xs text-ash-400 hover:text-white inline-flex items-center gap-1"
                      >
                        <Copy className="h-3 w-3" /> Copy link
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!confirm(`Regenerate QR for "${card.name}"? The current ticket link will stop working.`)) return;
                          setError(null);
                          startTransition(async () => {
                            const res = await regenerateQrTokenAction(card.id);
                            setNotice(res.ok ? `New QR generated for ${card.name}.` : res.error);
                          });
                        }}
                        className="text-xs text-ash-400 hover:text-crimson-300 inline-flex items-center gap-1"
                      >
                        <RefreshCw className="h-3 w-3" /> Regenerate
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
  );
}
