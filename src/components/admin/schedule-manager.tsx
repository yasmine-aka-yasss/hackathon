"use client";

import { useActionState, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
  createScheduleItemAction,
  deleteScheduleItemAction,
  updateScheduleItemAction,
} from "@/lib/actions/admin";
import { IDLE_STATE } from "@/lib/actions/types";
import { SCHEDULE_CATEGORY_LABELS, SCHEDULE_CATEGORIES } from "@/lib/schedule-categories";
import { formatTunis, toTunisInputValue } from "@/lib/time";
import type { ScheduleItem } from "@/lib/types";
import { Alert, EmptyState } from "@/components/state-cards";

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary !py-2 text-ui" disabled={pending}>
      {pending ? "Saving…" : label}
    </button>
  );
}

export function ScheduleManager({
  items,
  initialValues,
}: {
  items: ScheduleItem[];
  initialValues: Record<string, { startsAt: string; endsAt: string }>;
}) {
  const [createState, createAction] = useActionState(createScheduleItemAction, IDLE_STATE);
  const [updateState, updateAction] = useActionState(updateScheduleItemAction, IDLE_STATE);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleDelete = (id: string) => {
    setFeedback(null);
    const fd = new FormData();
    fd.set("id", id);
    startTransition(async () => {
      const res = await deleteScheduleItemAction(fd);
      setFeedback(res.ok ? "Schedule item deleted." : res.error);
    });
  };

  return (
    <div className="space-y-6">
      {(createState.error || updateState.error) && (
        <Alert hint={createState.error ? createState.hint : updateState.hint}>
          {createState.error || updateState.error}
        </Alert>
      )}
      {(createState.ok || updateState.ok) && <Alert tone="success">{createState.message || updateState.message}</Alert>}
      {feedback && <Alert tone="info">{feedback}</Alert>}

      <div className="surface p-6 sm:p-8 slide-up">
        <h2 className="flex items-center gap-2 text-lg font-bold text-white">
          <Plus className="h-4 w-4 text-crimson-400" /> Add schedule item
        </h2>
        <form action={createAction} className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Title</label>
            <input name="title" required className="field" placeholder="Opening ceremony" />
          </div>
          <div>
            <label className="label">Category</label>
            <select name="category" className="field">
              {SCHEDULE_CATEGORIES.map((c) => (
                <option key={c} value={c}>{SCHEDULE_CATEGORY_LABELS[c]}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Starts (Africa/Tunis)</label>
            <input name="startsAt" type="datetime-local" required min={toTunisInputValue(new Date())} className="field" />
          </div>
          <div>
            <label className="label">Ends (Africa/Tunis)</label>
            <input name="endsAt" type="datetime-local" required min={toTunisInputValue(new Date())} className="field" />
          </div>
          <div>
            <label className="label">Location</label>
            <input name="location" className="field" placeholder="Main Auditorium" />
          </div>
          <div>
            <label className="label">Description</label>
            <input name="description" className="field" placeholder="Optional details" />
          </div>
          <div className="sm:col-span-2">
            <SubmitButton label="Add to schedule" />
          </div>
        </form>
      </div>

      <div className="surface p-6 sm:p-8 slide-up" style={{ animationDelay: "100ms" }}>
        <h2 className="text-lg font-bold text-white">Scheduled items ({items.length})</h2>
        {items.length === 0 ? (
          <div className="mt-4"><EmptyState title="Empty schedule" description="Add activities, workshops, meals and breaks above." /></div>
        ) : (
          <ul className="mt-4 divide-y divide-ink-700/60">
            {items.map((item) => {
              const isEditing = editingId === item.id;
              const vals = initialValues[item.id];
              return (
                <li key={item.id} className="py-4 slide-up">
                  {isEditing ? (
                    <form action={updateAction} className="grid gap-3 sm:grid-cols-2">
                      <input type="hidden" name="id" value={item.id} />
                      <input name="title" required defaultValue={item.title} className="field" />
                      <select name="category" defaultValue={item.category} className="field">
                        {SCHEDULE_CATEGORIES.map((c) => (
                          <option key={c} value={c}>{SCHEDULE_CATEGORY_LABELS[c]}</option>
                        ))}
                      </select>
<input name="startsAt" type="datetime-local" required defaultValue={vals?.startsAt} min={toTunisInputValue(new Date())} className="field" />
<input name="endsAt" type="datetime-local" required defaultValue={vals?.endsAt} min={toTunisInputValue(new Date())} className="field" />
                      <input name="location" defaultValue={item.location} className="field" />
                      <input name="description" defaultValue={item.description} className="field" />
                      <div className="flex gap-2 sm:col-span-2">
                        <SubmitButton label="Save changes" />
                        <button type="button" onClick={() => setEditingId(null)} className="btn-secondary !py-2 text-ui">Cancel</button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="badge-crimson text-xs">{SCHEDULE_CATEGORY_LABELS[item.category]}</span>
                          <h3 className="font-bold text-white">{item.title}</h3>
                        </div>
                        <p className="mt-1 text-sm text-ash-400">
                          {formatTunis(item.starts_at)} → {formatTunis(item.ends_at)}
                          {item.location && ` · ${item.location}`}
                        </p>
                        {item.description && <p className="mt-1 text-sm text-ash-400">{item.description}</p>}
                      </div>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => setEditingId(item.id)} className="btn-secondary !px-3 !py-1.5 text-ui">
                          <Pencil className="h-3.5 w-3.5" /> Edit
                        </button>
                        <button type="button" disabled={pending} onClick={() => handleDelete(item.id)} className="btn-danger !px-3 !py-1.5 text-ui">
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
