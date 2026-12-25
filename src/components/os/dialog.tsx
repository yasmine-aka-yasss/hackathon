import type { ReactNode } from "react";

export function Dialog({
  title,
  children,
  footer,
  tone = "error",
}: {
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  tone?: "error" | "info" | "success";
}) {
  const accent = tone === "success" ? "text-emerald-300" : tone === "info" ? "text-ash-200" : "text-crimson-300";
  return (
    <div
      role="alertdialog"
      aria-modal="false"
      className={`window-sunken overflow-hidden border-2 ${tone === "error" ? "border-crimson-500/60" : tone === "success" ? "border-emerald-600/60" : "border-ash-200/50"}`}
    >
      <div className="titlebar">
        <span className={`titlebar-text ${accent}`}>
          <span aria-hidden="true">{tone === "error" ? "✕" : tone === "success" ? "✓" : "i"}</span>
          {title}
        </span>
      </div>
      <div className="space-y-2 p-4 font-mono text-xs leading-relaxed text-ash-300">{children}</div>
      {footer && <div className="flex justify-end gap-2 border-t border-ink-700/60 bg-ink-950/60 px-3 py-2">{footer}</div>}
    </div>
  );
}
