import { EventSettingsForm } from "@/components/admin/event-settings-form";
import { ErrorState } from "@/components/state-cards";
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
    <div className="space-y-6">
      <div>
        <span className="badge-crimson">Configuration</span>
        <h1 className="page-title mt-4">Project & event settings</h1>
        <p className="page-subtitle">
          Publish or hide the topic, set the reveal time and server-enforced deadline, and edit requirements and
          grading criteria.
        </p>
      </div>
      <EventSettingsForm settings={settings} dateValues={dateValues} />
    </div>
  );
}
