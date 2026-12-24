import Link from "next/link";
import { EVENT } from "@/lib/config";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-ink-700/70 bg-ink-950/80">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 text-xs text-ash-400 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <p>
          <span className="font-semibold text-white">{EVENT.club}</span> presents {EVENT.fullName}.
          All times shown in Africa/Tunis.
        </p>
        <div className="flex flex-wrap gap-4">
          <Link href="/schedule" className="hover:text-crimson-300">Schedule</Link>
          <Link href="/about" className="hover:text-crimson-300">About {EVENT.club}</Link>
          <Link href="/login" className="hover:text-crimson-300">Sign in</Link>
        </div>
      </div>
    </footer>
  );
}
