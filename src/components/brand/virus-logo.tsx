import Image from "next/image";

/** Cropped copy of public/images/virus-logo.png with transparent padding removed. */
export const VIRUS_LOGO = {
  src: "/images/virus-logo-cropped.png",
  width: 1194,
  height: 714,
} as const;

export function VirusLogo({
  className = "",
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src={VIRUS_LOGO.src}
      alt="CyberTrace virus logo"
      width={VIRUS_LOGO.width}
      height={VIRUS_LOGO.height}
      unoptimized
      priority={priority}
      className={`object-contain ${className}`}
    />
  );
}
