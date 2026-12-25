"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { Plus, Trash2 } from "lucide-react";
import { updateEventSettingsAction } from "@/lib/actions/admin";
import { IDLE_STATE } from "@/lib/actions/types";
import type { AdminSettings, Criterion } from "@/lib/types";
import { Alert } from "@/components/state-cards";

function SaveButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary" disabled={pending}>
      {pending ? "Saving…" : "Save settings"}
    </button>
  );
}

export function EventSettingsForm({
  settings,
  dateValues,
}: {
  settings: AdminSettings;
  dateValues: Record<string, string>;
}) {
  const [state, formAction] = useActionState(updateEventSettingsAction, IDLE_STATE);
  const [criteria, setCriteria] = useState<Criterion[]>(settings.grading_criteria ?? []);
  const [topicPublished, setTopicPublished] = useState(settings.topic_published);
  const [registrationOpen, setRegistrationOpen] = useState(settings.registration_open);

  const updateCriterion = (index: number, patch: Partial<Criterion>) =>
    setCriteria((prev) => prev.map((c, i) => (i === index ? { ...c, ...patch } : c)));

  return (
    <form action={formAction} className="space-y-6">
      {state.error && <Alert title="Couldn't save settings" hint={state.hint}>{state.error}</Alert>}
      {state.ok && state.message && <Alert tone="success">{state.message}</Alert>}

      <div className="surface p-6 sm:p-8 slide-up">
        <h2 className="text-lg font-bold text-white">Visibility & timing</h2>
        <p className="mt-1 text-xs text-ash-400">
          All times are entered and displayed in Africa/Tunis. The topic is never sent to the browser while hidden or
          before the reveal time.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="surface-muted flex cursor-pointer items-center justify-between gap-3 p-4">
            <div>
              <span className="text-sm font-bold text-white">Publish topic</span>
              <p className="mt-0.5 text-xs text-ash-400">Must be on for the topic to appear after reveal_at.</p>
            </div>
            <input type="hidden" name="topicPublished" value={String(topicPublished)} />
            <input
              type="checkbox"
              checked={topicPublished}
              onChange={(e) => setTopicPublished(e.target.checked)}
              className="h-5 w-5 accent-crimson-600"
            />
          </label>

          <label className="surface-muted flex cursor-pointer items-center justify-between gap-3 p-4">
            <div>
              <span className="text-sm font-bold text-white">Registration open</span>
              <p className="mt-0.5 text-xs text-ash-400">Allow leaders to create teams.</p>
            </div>
            <input type="hidden" name="registrationOpen" value={String(registrationOpen)} />
            <input
              type="checkbox"
              checked={registrationOpen}
              onChange={(e) => setRegistrationOpen(e.target.checked)}
              className="h-5 w-5 accent-crimson-600"
            />
          </label>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {[
            { name: "revealAt", label: "Topic reveal date & time" },
            { name: "deadlineAt", label: "Submission deadline (server-enforced)" },
            { name: "countdownTargetAt", label: "Home countdown target" },
            { name: "eventStartAt", label: "Event start" },
            { name: "eventEndAt", label: "Event end" },
          ].map((f) => (
            <div key={f.name}>
              <label className="label">{f.label}</label>
              <input
                id={f.name}
                name={f.name}
                type="datetime-local"
                required={f.name === "revealAt" || f.name === "deadlineAt"}
                defaultValue={dateValues[f.name] ?? ""}
                className="field"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="surface p-6 sm:p-8 slide-up" style={{ animationDelay: "100ms" }}>
        <h2 className="text-lg font-bold text-white">Project brief (hidden until reveal)</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="eventName">Event name</label>
            <input id="eventName" name="eventName" required defaultValue={settings.event_name} className="field" />
          </div>
          <div>
            <label className="label" htmlFor="clubName">Club name</label>
            <input id="clubName" name="clubName" required defaultValue={settings.club_name} className="field" />
          </div>
        </div>
        <div className="mt-4">
          <label className="label" htmlFor="topicTitle">Topic title</label>
          <input id="topicTitle" name="topicTitle" defaultValue={settings.topic_title ?? ""} className="field" />
        </div>
        <div className="mt-4">
          <label className="label" htmlFor="topicOverview">Topic overview</label>
          <textarea id="topicOverview" name="topicOverview" rows={3} defaultValue={settings.topic_overview ?? ""} className="field" />
        </div>
        {[
          { name: "objectives", label: "Objectives (one per line)", items: settings.objectives },
          { name: "requirements", label: "Requirements (one per line)", items: settings.requirements },
          { name: "constraints", label: "Constraints (one per line)", items: settings.constraints },
        ].map((f) => (
          <div key={f.name} className="mt-4">
            <label className="label" htmlFor={f.name}>{f.label}</label>
            <textarea id={f.name} name={f.name} rows={4} defaultValue={(f.items ?? []).join("\n")} className="field" />
          </div>
        ))}
      </div>

      <div className="surface p-6 sm:p-8 slide-up" style={{ animationDelay: "200ms" }}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-white">Grading criteria</h2>
            <p className="mt-1 text-xs text-ash-400">Weights are displayed on the project page after reveal.</p>
          </div>
          <button
            type="button"
            className="btn-secondary !py-1.5 text-xs"
            onClick={() => setCriteria((prev) => [...prev, { name: "", weight: 10, description: "" }])}
          >
            <Plus className="h-3.5 w-3.5" /> Add criterion
          </button>
        </div>
        <input type="hidden" name="gradingCriteriaJson" value={JSON.stringify(criteria)} />
        <div className="mt-5 space-y-3">
          {criteria.length === 0 && <p className="text-sm text-ash-400">No criteria yet.</p>}
          {criteria.map((c, i) => (
            <div key={i} className="surface-muted grid gap-3 p-4 sm:grid-cols-[1fr_100px_1.5fr_auto] sm:items-end">
              <div>
                <label className="label">Name</label>
                <input
                  required
                  value={c.name}
                  onChange={(e) => updateCriterion(i, { name: e.target.value })}
                  className="field"
                  placeholder="Innovation"
                />
              </div>
              <div>
                <label className="label">Weight %</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  required
                  value={c.weight}
                  onChange={(e) => updateCriterion(i, { weight: Number(e.target.value) })}
                  className="field"
                />
              </div>
              <div>
                <label className="label">Description</label>
                <input
                  value={c.description}
                  onChange={(e) => updateCriterion(i, { description: e.target.value })}
                  className="field"
                  placeholder="What judges look for"
                />
              </div>
              <button
                type="button"
                onClick={() => setCriteria((prev) => prev.filter((_, idx) => idx !== i))}
                className="btn-danger !px-3 !py-2.5"
                aria-label={`Remove criterion ${i + 1}`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <SaveButton />
    </form>
  );
}
