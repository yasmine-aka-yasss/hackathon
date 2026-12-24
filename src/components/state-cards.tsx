import Link from "next/link";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, Inbox, Loader2, RefreshCw } from "lucide-react";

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
    error: "border-crimson-800/80 bg-crimson-950/60 text-crimson-300",
    success: "border-emerald-800/80 bg-emerald-950/50 text-emerald-300",
    info: "border-ink-600 bg-ink-850 text-ash-300",
  }[tone];
  const Icon = tone === "success" ? CheckCircle2 : tone === "info" ? Info : AlertCircle;
  return (
    <div role="alert" className={`flex gap-3 rounded-xl border px-4 py-3 text-sm ${styles}`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 space-y-1">
        {title && <p className="font-semibold">{title}</p>}
        <div>{children}</div>
        {hint && <p className="text-xs opacity-80">{hint}</p>}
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
    <div className="surface flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-ink-600 bg-ink-800 text-crimson-400">
        <Inbox className="h-6 w-6" />
      </div>
      <h3 className="text-lg font-semibold text-white">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-ash-400">{description}</p>
      {action && (
        <Link href={action.href} className="btn-primary mt-6">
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
    <div className="surface border-crimson-900/70 px-6 py-10 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-crimson-950 text-crimson-400">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h3 className="text-lg font-semibold text-white">{title}</h3>
      <p className="mx-auto mt-2 max-w-xl text-sm text-ash-400">{message}</p>
      {retryHref && (
        <Link href={retryHref} className="btn-secondary mt-6">
          <RefreshCw className="h-4 w-4" /> Try again
        </Link>
      )}
    </div>
  );
}

export function LoadingState({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="surface flex items-center justify-center gap-3 px-6 py-12 text-sm text-ash-400">
      <Loader2 className="h-5 w-5 animate-spin text-crimson-400" />
      {label}
    </div>
  );
}

export function SkeletonCards({ count = 3 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="surface h-36 animate-pulse bg-ink-850/70" />
      ))}
    </div>
  );
}
