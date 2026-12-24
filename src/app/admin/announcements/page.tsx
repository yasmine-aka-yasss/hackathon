import { AnnouncementsManager } from "@/components/admin/announcements-manager";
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
    <div className="space-y-6">
      <div>
        <span className="badge-crimson">Communications</span>
        <h1 className="page-title mt-4">Announcements</h1>
        <p className="page-subtitle">Publish event updates shown on the home page.</p>
      </div>
      <AnnouncementsManager items={(data ?? []) as Announcement[]} />
    </div>
  );
}
