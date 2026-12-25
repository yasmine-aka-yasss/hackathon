import type { ReactNode } from "react";

export function TitleBar({
  title,
  controls = true,
  children,
}: {
  title: string;
  controls?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="titlebar no-select">
      <span className="titlebar-text">
        <span aria-hidden="true" className="text-crimson-300">▚</span>
        {title}
      </span>
      {controls && (
        <div className="titlebar-controls" aria-hidden="true">
          <button type="button" className="titlebar-btn" tabIndex={-1}>_</button>
          <button type="button" className="titlebar-btn" tabIndex={-1}>□</button>
          <button type="button" className="titlebar-btn" tabIndex={-1}>×</button>
        </div>
      )}
      {children}
    </div>
  );
}

export function SysWindow({
  title,
  children,
  className = "",
  controls = true,
  contentClassName = "",
  padding = "p-3 sm:p-4",
}: {
  title: string;
  children: ReactNode;
  className?: string;
  controls?: boolean;
  contentClassName?: string;
  padding?: string;
}) {
  return (
    <section className={`window ${className}`} aria-label={title}>
      <TitleBar title={title} controls={controls} />
      <div className={`${padding} ${contentClassName}`}>{children}</div>
    </section>
  );
}
