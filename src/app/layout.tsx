import type { Metadata } from "next";
import "./globals.css";
import { fontVariables } from "@/lib/fonts";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ScanOverlay } from "@/components/os/scan-overlay";
import { CursorReticle } from "@/components/os/cursor-reticle";
import { HauntedBackground } from "@/components/os/haunted-background";
import { EVENT } from "@/lib/config";
import { getAuthContext } from "@/lib/data/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: `${EVENT.club} ${EVENT.name}`, template: `%s | ${EVENT.club} ${EVENT.name}` },
  description: EVENT.description,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getAuthContext();
  const user = ctx ? { fullName: ctx.profile.full_name, role: ctx.profile.role } : null;

  return (
    <html
      lang="en"
      className={`${fontVariables.display} ${fontVariables.body} ${fontVariables.mono} ${fontVariables.pixel} ${fontVariables.jp}`}
    >
      <body className="flex min-h-screen flex-col">
        <HauntedBackground />
        <ScanOverlay />
        <CursorReticle />
        <SiteHeader user={user} />
        <main className="relative z-10 flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
