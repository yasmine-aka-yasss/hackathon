"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, LogOut, Menu, ShieldAlert, X } from "lucide-react";
import { ADMIN_LINKS, EVENT } from "@/lib/config";
import { logoutAction } from "@/lib/actions/auth";

export function AdminSidebar({ adminName }: { adminName: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-ink-700/80 bg-ink-900/95 backdrop-blur-xl transition-transform lg:static lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-ink-700/80 px-5">
          <Link href="/admin" className="flex items-center gap-2.5" onClick={() => setOpen(false)}>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-crimson-800 text-white">
              <ShieldAlert className="h-4 w-4" />
            </span>
            <span className="text-sm font-bold tracking-wider text-white uppercase">Admin Console</span>
          </Link>
          <button type="button" className="lg:hidden" onClick={() => setOpen(false)} aria-label="Close sidebar">
            <X className="h-5 w-5 text-ash-300" />
          </button>
        </div>

        <div className="px-5 py-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-crimson-400">{EVENT.club} {EVENT.name}</p>
          <p className="mt-1 truncate text-xs text-ash-400">Signed in as {adminName}</p>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3" aria-label="Admin navigation">
          {ADMIN_LINKS.map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className={`block rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-crimson-950/80 text-crimson-300 ring-1 ring-crimson-800/60"
                    : "text-ash-400 hover:bg-ink-800 hover:text-white"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-ink-700/80 p-4">
          <Link href="/" className="btn-secondary w-full !py-2 text-xs">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to site
          </Link>
          <form action={logoutAction}>
            <button type="submit" className="btn-danger w-full !py-2 text-xs">
              <LogOut className="h-3.5 w-3.5" /> Sign out
            </button>
          </form>
        </div>
      </aside>

      {open && <div className="fixed inset-0 z-40 bg-black/70 lg:hidden" onClick={() => setOpen(false)} />}
      <button
        type="button"
        className="fixed bottom-4 right-4 z-50 rounded-xl bg-crimson-700 p-3 text-white shadow-lg lg:hidden"
        onClick={() => setOpen(true)}
        aria-label="Open admin menu"
      >
        <Menu className="h-5 w-5" />
      </button>
    </>
  );
}
