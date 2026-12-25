export function PixelLabel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={`pixel text-[10px] text-crimson-300 ${className}`} aria-hidden="true">
      {children}
    </span>
  );
}
