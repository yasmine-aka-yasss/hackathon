"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LogOut, Menu, Shield, X } from "lucide-react";
import { EVENT } from "@/lib/config";
import { logoutAction } from "@/lib/actions/auth";
import type { Role } from "@/lib/types";

const MEMBER_NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/ticket", label: "Ticket" },
  { href: "/project", label: "Project" },
  { href: "/submission", label: "Submission" },
] as const;

interface SiteHeaderProps {
  user: { fullName: string; role: Role } | null;
}

export function SiteHeader({ user }: SiteHeaderProps) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const isMember = Boolean(user && user.role !== "admin");

  return (
    <header className="sticky top-0 z-40 border-b border-ink-700/80 bg-ink-950/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3" onClick={() => setMenuOpen(false)}>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-crimson-700 to-crimson-950 font-black text-white shadow-lg shadow-crimson-950/70 ring-1 ring-crimson-600/40">
            CT
          </span>
          <span className="leading-tight">
            <span className="block text-sm font-bold tracking-widest text-white uppercase">
              {EVENT.club}
            </span>
            <span className="block text-[11px] font-semibold tracking-[0.2em] text-crimson-400 uppercase">
              {EVENT.name}
            </span>
          </span>
        </Link>

        {isMember && (
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
            {MEMBER_NAV_LINKS.map((link) => {
              const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                    active
                      ? "bg-crimson-950/70 text-crimson-300 ring-1 ring-crimson-800/60"
                      : "text-ash-300 hover:bg-ink-800 hover:text-white"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        )}

        <div className="hidden items-center gap-3 lg:flex">
          {user ? (
            <>
              <span className="max-w-[150px] truncate text-xs text-ash-300">{user.fullName}</span>
              <form action={logoutAction}>
                <button type="submit" className="btn-secondary !px-3 !py-1.5 text-xs" title="Sign out">
                  <LogOut className="h-3.5 w-3.5" /> Sign out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="btn-primary !px-4 !py-2 text-xs">
                Member sign in
              </Link>
              <Link href="/register" className="btn-secondary !px-4 !py-2 text-xs border border-ink-700 hover:bg-ink-800">
                Register
              </Link>
              <Link
                href="/admin/login"
                className="inline-flex items-center gap-1.5 rounded-lg border border-crimson-800 bg-crimson-950/60 px-3 py-1.5 text-xs font-semibold text-crimson-300 hover:bg-crimson-900/50"
              >
                <Shield className="h-3.5 w-3.5" /> Admin
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="btn-secondary !p-2 lg:hidden"
          onClick={() => setMenuOpen((v) => !v)}
          aria-label="Toggle navigation"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-ink-700/80 bg-ink-900 px-4 py-4 lg:hidden">
          <nav className="grid gap-1" aria-label="Mobile navigation">
            {isMember &&
              MEMBER_NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm text-ash-300 hover:bg-ink-800 hover:text-white"
                >
                  {link.label}
                </Link>
              ))}
            <div className="mt-2 border-t border-ink-700 pt-3">
              {user ? (
                <form action={logoutAction}>
                  <button type="submit" className="btn-secondary w-full text-xs">
                    <LogOut className="h-3.5 w-3.5" /> Sign out ({user.fullName})
                  </button>
                </form>
              ) : (
                <>
                  <Link href="/login" className="btn-primary w-full text-xs" onClick={() => setMenuOpen(false)}>
                    Member sign in
                  </Link>
                  <Link
                    href="/register"
                    className="btn-secondary w-full text-xs border border-ink-700 hover:bg-ink-800" onClick={() => setMenuOpen(false)}
                  >
                    Register
                  </Link>
                  <Link
                    href="/admin/login"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-crimson-800 bg-crimson-950/60 px-3 py-1.5 text-xs font-semibold text-crimson-300 hover:bg-crimson-900/50 w-full" onClick={() => setMenuOpen(false)}
                  >
                    <Shield className="h-3.5 w-3.5" /> Admin sign in
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
