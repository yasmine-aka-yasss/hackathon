"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LogOut, Menu, X } from "lucide-react";
import { ADMIN_LINKS, EVENT } from "@/lib/config";
import { adminLogoutAction } from "@/lib/actions/auth";
import { VirusLogo } from "@/components/brand/virus-logo";

export function AdminSidebar({ adminName }: { adminName: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-[100dvh] w-72 flex-col border-r-2 border-ash-200/70 bg-ink-900/95 transition-transform duration-300 ${
          open ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0 lg:shrink-0`}
      >
        <div className="titlebar">
          <span className="titlebar-text">
            <span aria-hidden="true" className="text-crimson-300">✕</span>
            admin_console
          </span>
          <div className="titlebar-controls">
            <button type="button" className="titlebar-btn lg:hidden" onClick={() => setOpen(false)} aria-label="Close sidebar">
              <X className="h-3 w-3" />
            </button>
          </div>
        </div>

        <div className="border-b-2 border-ink-700 px-5 py-4">
          <VirusLogo className="h-9 w-auto block mx-auto mb-2" />
          <p className="font-mono text-xs font-bold tracking-[0.15em] text-crimson-400 uppercase">
            {EVENT.club} {EVENT.name}
          </p>
          <p className="mt-1 truncate font-mono text-sm text-ash-400">Signed in as {adminName}</p>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Admin navigation">
          {ADMIN_LINKS.map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className={`block border-2 px-3.5 py-2.5 font-mono text-ui font-bold tracking-wide uppercase transition-all duration-200 ${
                  active
                    ? "border-ash-200/70 bg-crimson-700 text-white"
                    : "border-ink-700 bg-ink-800/60 text-ash-400 hover:border-ink-600 hover:bg-ink-800 hover:text-white"
                }`}
                style={{ boxShadow: active ? "inset 1px 1px 0 rgba(252,165,165,0.4), inset -1px -1px 0 rgba(0,0,0,0.9)" : "inset 1px 1px 0 rgba(201,186,190,0.25), inset -1px -1px 0 rgba(0,0,0,0.8)" }}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-2 border-t-2 border-ink-700 p-4">
          <Link href="/admin" className="btn-secondary w-full !py-2 text-ui">
            Dashboard
          </Link>
          <form action={adminLogoutAction}>
            <button type="submit" className="btn-danger w-full !py-2 text-ui">
              <LogOut className="h-3.5 w-3.5" /> Sign out
            </button>
          </form>
        </div>
      </aside>

      {open && <div className="fixed inset-0 z-40 bg-black/70 lg:hidden" onClick={() => setOpen(false)} />}
      <button
        type="button"
        className="fixed right-4 bottom-4 z-50 border-2 border-ash-200/70 bg-crimson-700 p-3 text-white shadow-lg lg:hidden"
        onClick={() => setOpen(true)}
        aria-label="Open admin menu"
      >
        <Menu className="h-5 w-5" />
      </button>
    </>
  );
}
