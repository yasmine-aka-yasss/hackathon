"use client";

import { useActionState, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { Trash2 } from "lucide-react";
import { createAnnouncementAction, deleteAnnouncementAction } from "@/lib/actions/admin";
import { IDLE_STATE } from "@/lib/actions/types";
import { formatTunis } from "@/lib/time";
import type { Announcement } from "@/lib/types";
import { Alert, EmptyState } from "@/components/state-cards";

function SubmitButton() {
  const { pending } = useFormStatus();
  return <button type="submit" className="btn-primary !py-2 text-xs" disabled={pending}>{pending ? "Publishing…" : "Publish"}</button>;
}

export function AnnouncementsManager({ items }: { items: Announcement[] }) {
  const [state, formAction] = useActionState(createAnnouncementAction, IDLE_STATE);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleDelete = (id: string) => {
    setFeedback(null);
    const fd = new FormData();
    fd.set("id", id);
    startTransition(async () => {
      const res = await deleteAnnouncementAction(fd);
      setFeedback(res.ok ? "Announcement deleted." : res.error);
    });
  };

  return (
    <div className="space-y-6">
      {state.error && <Alert hint={state.hint}>{state.error}</Alert>}
      {state.ok && state.message && <Alert tone="success">{state.message}</Alert>}
      {feedback && <Alert tone="info">{feedback}</Alert>}

      <div className="surface p-6 sm:p-8 slide-up">
        <h2 className="text-lg font-bold text-white">New announcement</h2>
        <form action={formAction} className="mt-5 space-y-4">
          <div>
            <label className="label">Title</label>
            <input name="title" required minLength={2} maxLength={160} className="field" placeholder="Topic reveal is live" />
          </div>
          <div>
            <label className="label">Message</label>
            <textarea name="body" required rows={3} className="field" placeholder="Share details with all participants…" />
          </div>
          <label className="flex items-center gap-2 text-sm text-ash-300">
            <input name="pinned" type="checkbox" className="h-4 w-4 accent-crimson-600" /> Pin to top
          </label>
          <SubmitButton />
        </form>
      </div>

      <div className="surface p-6 sm:p-8 slide-up" style={{ animationDelay: "100ms" }}>
        <h2 className="text-lg font-bold text-white">Published announcements ({items.length})</h2>
        {items.length === 0 ? (
          <div className="mt-4"><EmptyState title="No announcements" description="Publish your first update above." /></div>
        ) : (
          <ul className="mt-4 divide-y divide-ink-700/60">
            {items.map((a) => (
              <li key={a.id} className="flex flex-wrap items-start justify-between gap-4 py-4">
                <div className="max-w-2xl">
                  <div className="flex items-center gap-2">
                    {a.pinned && <span className="badge-crimson text-[10px]">Pinned</span>}
                    <h3 className="font-bold text-white">{a.title}</h3>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-ash-300">{a.body}</p>
                  <p className="mt-2 text-[11px] font-semibold text-ash-400 uppercase tracking-[0.1em]">{formatTunis(a.created_at)}</p>
                </div>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => handleDelete(a.id)}
                  className="btn-danger !px-3 !py-1.5 text-xs"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
