export function PixelLabel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={`pixel text-[12px] sm:text-xs text-crimson-300 ${className}`} aria-hidden="true">
      {children}
    </span>
  );
}
