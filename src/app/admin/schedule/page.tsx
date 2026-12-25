import { ScheduleManager } from "@/components/admin/schedule-manager";
import { SysWindow } from "@/components/os/window";
import { PixelLabel } from "@/components/os/pixel-label";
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
    <div className="space-y-8">
      <div>
        <PixelLabel>{"// admin_schedule"}</PixelLabel>
        <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Schedule <span className="text-crimson-400">management</span>
        </h1>
        <p className="mt-2 max-w-2xl font-mono text-[11px] leading-relaxed text-ash-400">
          Add, edit and remove activities, workshops, breaks and ceremonies.
        </p>
      </div>
      <SysWindow title="schedule.manage">
        <div className="p-5 sm:p-8">
          <ScheduleManager items={items} initialValues={initialValues} />
        </div>
      </SysWindow>
    </div>
  );
}
