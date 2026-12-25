import { EventSettingsForm } from "@/components/admin/event-settings-form";
import { ErrorState } from "@/components/state-cards";
import { SysWindow } from "@/components/os/window";
import { PixelLabel } from "@/components/os/pixel-label";
import { getAdminSettings } from "@/lib/data/settings";
import { toTunisInputValue } from "@/lib/time";

export const dynamic = "force-dynamic";
export const metadata = { title: "Project & Settings" };

export default async function AdminProjectPage() {
  const settings = await getAdminSettings();
  if (!settings) return <ErrorState title="Settings unavailable" message="Event settings could not be loaded." />;

  const dateValues = {
    revealAt: toTunisInputValue(settings.reveal_at),
    deadlineAt: toTunisInputValue(settings.deadline_at),
    countdownTargetAt: toTunisInputValue(settings.countdown_target_at),
    eventStartAt: toTunisInputValue(settings.event_start_at),
    eventEndAt: toTunisInputValue(settings.event_end_at),
  };

  return (
    <div className="space-y-8">
      <div>
        <PixelLabel>{"// admin_settings"}</PixelLabel>
        <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Project &amp; <span className="text-crimson-400">event settings</span>
        </h1>
        <p className="mt-2 max-w-2xl font-mono text-[11px] leading-relaxed text-ash-400">
          Publish or hide the topic, set the reveal time and server-enforced deadline, and edit requirements and
          grading criteria.
        </p>
      </div>
      <SysWindow title="settings.config">
        <div className="p-5 sm:p-8">
          <EventSettingsForm settings={settings} dateValues={dateValues} />
        </div>
      </SysWindow>
    </div>
  );
}
