"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LogOut, Menu, X } from "lucide-react";
import { EVENT } from "@/lib/config";
import { logoutAction } from "@/lib/actions/auth";
import type { Role } from "@/lib/types";
import { StatusLED } from "@/components/os/status-bar";

const MEMBER_NAV_LINKS = [
  { href: "/", label: "HOME" },
  { href: "/ticket", label: "TICKET" },
  { href: "/project", label: "PROJECT" },
  { href: "/submission", label: "SUBMIT" },
] as const;

interface SiteHeaderProps {
  user: { fullName: string; role: Role } | null;
}

export function SiteHeader({ user }: SiteHeaderProps) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const isMember = Boolean(user && user.role !== "admin");

  const linkClass = (active: boolean) =>
    `no-select border-2 px-2.5 py-1.5 font-mono text-[11px] font-bold tracking-wider transition-colors ${
      active
        ? "border-crimson-500 bg-crimson-950 text-crimson-200"
        : "border-ink-600 bg-ink-800 text-ash-300 hover:bg-ink-700 hover:text-white"
    }`;

  return (
    <header className="sticky top-0 z-50 border-b-2 border-ink-700 bg-ink-900/95 backdrop-blur">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-5">
        <Link href="/" className="flex items-center gap-2.5 no-select" onClick={() => setMenuOpen(false)}>
          <span className="flex h-8 w-8 items-center justify-center border-2 border-ash-200/70 bg-crimson-800 font-pixel text-[11px] text-white shadow-[inset_1px_1px_0_rgba(201,186,190,0.4),inset_-1px_-1px_0_rgba(0,0,0,0.9)]">
            CT
          </span>
          <span className="leading-tight">
            <span className="block font-display text-sm font-extrabold tracking-tight text-white">{EVENT.club}</span>
            <span className="block font-mono text-[10px] font-bold tracking-widest text-crimson-400">{EVENT.name}</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1.5 lg:flex" aria-label="Main navigation">
          {isMember &&
            MEMBER_NAV_LINKS.map((link) => {
              const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <Link key={link.href} href={link.href} className={linkClass(active)}>
                  {link.label}
                </Link>
              );
            })}
          {!isMember && (
            <>
              <Link href="/schedule" className={linkClass(pathname === "/schedule")}>SCHEDULE</Link>
              <Link href="/about" className={linkClass(pathname === "/about")}>ABOUT</Link>
            </>
          )}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <StatusLED on label="ONLINE" />
          {user ? (
            <>
              <span className="max-w-[160px] truncate font-mono text-[11px] text-ash-300">{user.fullName}</span>
              <form action={logoutAction}>
                <button type="submit" className="btn-sys btn-sys-ghost !px-2.5 !py-1.5 text-[11px]">
                  <LogOut className="h-3.5 w-3.5" /> LOGOUT
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="btn-sys btn-sys-primary !px-3 !py-1.5 text-[11px]">SIGN IN</Link>
              <Link href="/register/choice" className="btn-sys !px-3 !py-1.5 text-[11px]">REGISTER</Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="btn-sys !p-2 lg:hidden"
          onClick={() => setMenuOpen((v) => !v)}
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {menuOpen && (
        <nav className="flex flex-col gap-1.5 border-t-2 border-ink-700 bg-ink-950/95 px-3 py-3 lg:hidden" aria-label="Mobile navigation">
          {(isMember ? MEMBER_NAV_LINKS : [
            { href: "/", label: "HOME" },
            { href: "/schedule", label: "SCHEDULE" },
            { href: "/about", label: "ABOUT" },
            { href: "/ticket", label: "TICKET" },
            { href: "/project", label: "PROJECT" },
            { href: "/submission", label: "SUBMIT" },
          ] as const).map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMenuOpen(false)}
              className={`${linkClass(pathname === link.href || pathname.startsWith(`${link.href}/`))} justify-start`}
            >
              {link.label}
            </Link>
          ))}
          <div className="mt-2 flex flex-col gap-1.5 border-t border-ink-700 pt-3">
            {user ? (
              <form action={logoutAction}>
                <button type="submit" className="btn-sys btn-sys-ghost w-full !py-2 text-[11px]">
                  <LogOut className="h-3.5 w-3.5" /> LOGOUT ({user.fullName})
                </button>
              </form>
            ) : (
              <>
                <Link href="/login" className="btn-sys btn-sys-primary w-full !py-2 text-[11px]" onClick={() => setMenuOpen(false)}>
                  SIGN IN
                </Link>
                <Link href="/register/choice" className="btn-sys w-full !py-2 text-[11px]" onClick={() => setMenuOpen(false)}>
                  REGISTER
                </Link>
              </>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
