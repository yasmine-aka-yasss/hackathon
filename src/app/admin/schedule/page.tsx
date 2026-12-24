import { ScheduleManager } from "@/components/admin/schedule-manager";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { toTunisInputValue } from "@/lib/time";
import type { ScheduleItem } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata = { title: "Schedule" };

export default async function AdminSchedulePage() {
  const admin = getSupabaseAdmin();
  const { data } = await admin.from("schedule_items").select("*").order("starts_at", { ascending: true });
  const items = (data ?? []) as ScheduleItem[];
  const initialValues = Object.fromEntries(
    items.map((i) => [i.id, { startsAt: toTunisInputValue(i.starts_at), endsAt: toTunisInputValue(i.ends_at) }]),
  );

  return (
    <div className="space-y-6">
      <div>
        <span className="badge-crimson">Timeline</span>
        <h1 className="page-title mt-4">Schedule management</h1>
        <p className="page-subtitle">Add, edit and remove activities, workshops, breaks and ceremonies.</p>
      </div>
      <ScheduleManager items={items} initialValues={initialValues} />
    </div>
  );
}
