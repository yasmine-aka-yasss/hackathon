import type { ReactNode } from "react";

export function TerminalBlock({
  title,
  children,
  className = "",
  footer,
}: {
  title?: string;
  children: ReactNode;
  className?: string;
  footer?: ReactNode;
}) {
  return (
    <div className={`window ${className}`}>
      {title && (
        <div className="titlebar">
          <span className="titlebar-text">
            <span aria-hidden="true" className="text-crimson-300">▚</span>
            {title}
          </span>
        </div>
      )}
      <pre className="terminal m-0 overflow-x-auto font-mono text-[11px] leading-relaxed sm:text-xs">
        {children}
      </pre>
      {footer && <div className="border-t border-ink-700/60 px-3 py-1.5 font-mono text-[10px] text-ash-400">{footer}</div>}
    </div>
  );
}
