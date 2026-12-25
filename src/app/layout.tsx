import type { Metadata } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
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
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <SiteHeader user={user} />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
