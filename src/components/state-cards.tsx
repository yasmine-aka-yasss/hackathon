import Link from "next/link";
import { AlertCircle, AlertTriangle, CheckCircle2, Inbox, Loader2, RefreshCw } from "lucide-react";

export function Alert({
  tone = "error",
  title,
  hint,
  children,
}: {
  tone?: "error" | "success" | "info";
  title?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  const styles = {
    error: "border-crimson-500/60 bg-crimson-950/60 text-crimson-200",
    success: "border-emerald-600/60 bg-emerald-950/60 text-emerald-200",
    info: "border-ash-200/40 bg-ink-800 text-ash-200",
  }[tone];
  const Icon = tone === "success" ? CheckCircle2 : tone === "info" ? AlertCircle : AlertCircle;
  return (
    <div
      role="alert"
      className={`window-sunken flex gap-3 border-l-4 px-4 py-3 font-mono text-xs ${styles}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 space-y-1">
        {title && <p className="font-bold tracking-wide uppercase">{title}</p>}
        <div className="text-ash-300">{children}</div>
        {hint && <p className="text-[11px] text-ash-400">{hint}</p>}
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: { href: string; label: string };
}) {
  return (
    <div className="window-sunken flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center border-2 border-ink-600 bg-ink-950 text-crimson-400">
        <Inbox className="h-7 w-7" />
      </div>
      <h3 className="font-display text-lg font-extrabold text-white">{title}</h3>
      <p className="mt-2 max-w-md font-mono text-xs leading-relaxed text-ash-400">{description}</p>
      {action && (
        <Link href={action.href} className="btn-sys btn-sys-primary mt-6">
          {action.label}
        </Link>
      )}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  message,
  retryHref,
}: {
  title?: string;
  message: string;
  retryHref?: string;
}) {
  return (
    <div className="window-sunken overflow-hidden border-2 border-crimson-500/60">
      <div className="titlebar">
        <span className="titlebar-text text-crimson-300">
          <span aria-hidden="true">✕</span>
          ERROR
        </span>
      </div>
      <div className="space-y-3 p-6 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center border-2 border-crimson-800 bg-crimson-950 text-crimson-400">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h3 className="font-display text-lg font-extrabold text-white">{title}</h3>
        <p className="mx-auto max-w-xl font-mono text-xs leading-relaxed text-ash-400">{message}</p>
        {retryHref && (
          <Link href={retryHref} className="btn-sys btn-sys-primary">
            <RefreshCw className="h-4 w-4" /> TRY AGAIN
          </Link>
        )}
      </div>
    </div>
  );
}

export function LoadingState({ label = "LOADING…" }: { label?: string }) {
  return (
    <div className="window-sunken flex items-center justify-center gap-3 px-6 py-12 font-mono text-xs text-ash-300">
      <Loader2 className="h-4 w-4 animate-spin text-crimson-400" />
      <span>
        {label} <span className="blink text-crimson-400">▊</span>
      </span>
    </div>
  );
}

export function SkeletonCards({ count = 3 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="window-sunken h-44 animate-pulse bg-ink-850/70" />
      ))}
    </div>
  );
}
