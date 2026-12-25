import Link from "next/link";
import { EVENT } from "@/lib/config";
import { StatusLED, StatusBar } from "@/components/os/status-bar";

export function SiteFooter() {
  return (
    <footer className="border-t-2 border-ink-700 bg-ink-900">
      <StatusBar
        left={
          <>
            <StatusLED on label="ONLINE" />
            <span className="hidden text-ash-400 sm:inline">|</span>
            <span>TZ:AFRICA/TUNIS</span>
          </>
        }
        center={<span className="hidden text-ash-400 md:inline">{EVENT.club} {EVENT.name} — system online</span>}
        right={
          <nav className="flex items-center gap-3">
            <Link href="/schedule" className="hover:text-crimson-300">SCHEDULE</Link>
            <Link href="/about" className="hover:text-crimson-300">ABOUT</Link>
            <Link href="/login" className="hover:text-crimson-300">SIGN IN</Link>
          </nav>
        }
      />
    </footer>
  );
}
