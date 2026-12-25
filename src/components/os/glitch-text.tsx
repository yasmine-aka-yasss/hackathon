"use client";

import { useEffect, useState } from "react";

export function GlitchText({
  children,
  className = "",
  text,
}: {
  children: React.ReactNode;
  className?: string;
  text?: string;
}) {
  const [, force] = useState(0);
  useEffect(() => {
    const id = setInterval(() => force((v) => v + 1), 2600);
    return () => clearInterval(id);
  }, []);
  const dataText = text ?? String(children);

  return (
    <span className={`glitch ${className}`} data-text={dataText} aria-label={String(children)}>
      {children}
    </span>
  );
}
