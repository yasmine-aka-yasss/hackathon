import { AnnouncementsManager } from "@/components/admin/announcements-manager";
import { SysWindow } from "@/components/os/window";
import { PixelLabel } from "@/components/os/pixel-label";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { Announcement } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata = { title: "Announcements" };

export default async function AdminAnnouncementsPage() {
  const admin = getSupabaseAdmin();
  const { data } = await admin
    .from("announcements")
    .select("*")
    .order("pinned", { ascending: false })
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-8">
      <div>
        <PixelLabel>{"// admin_announcements"}</PixelLabel>
        <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Announce<span className="text-crimson-400">ments</span>
        </h1>
        <p className="mt-2 max-w-2xl font-mono text-[11px] leading-relaxed text-ash-400">
          Publish event updates shown on the home page.
        </p>
      </div>
      <SysWindow title="announcements.manage">
        <div className="p-5 sm:p-8">
          <AnnouncementsManager items={(data ?? []) as Announcement[]} />
        </div>
      </SysWindow>
    </div>
  );
}
