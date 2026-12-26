"use client";

import { useActionState, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { Trash2 } from "lucide-react";
import { addToBlacklistAction, removeFromBlacklistAction } from "@/lib/actions/admin";
import { IDLE_STATE } from "@/lib/actions/types";
import type { EmailBlacklistEntry } from "@/lib/types";
import { Alert, EmptyState } from "@/components/state-cards";
import { formatTunis } from "@/lib/time";

function SubmitButton() {
  const { pending } = useFormStatus();
  return <button type="submit" className="btn-primary !py-2 text-ui" disabled={pending}>{pending ? "Adding…" : "Add to blacklist"}</button>;
}

export function BlacklistManager({ entries }: { entries: EmailBlacklistEntry[] }) {
  const [state, formAction] = useActionState(addToBlacklistAction, IDLE_STATE);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleRemove = (id: string) => {
    setFeedback(null);
    const fd = new FormData();
    fd.set("id", id);
    startTransition(async () => {
      const res = await removeFromBlacklistAction(fd);
      setFeedback(res.ok ? "Email removed from blacklist." : res.error);
    });
  };

  return (
    <div className="space-y-6">
      {state.error && <Alert hint={state.hint}>{state.error}</Alert>}
      {state.ok && state.message && <Alert tone="success">{state.message}</Alert>}
      {feedback && <Alert tone="info">{feedback}</Alert>}

      <div className="surface p-6 sm:p-8 slide-up">
        <h2 className="text-lg font-bold text-white">Blacklist email</h2>
        <p className="mt-2 text-sm text-ash-400">
          Blocked emails cannot sign in or register. Contact the organizers to appeal.
        </p>
        <form action={formAction} className="mt-5 space-y-4">
          <div>
            <label className="label">Email address</label>
            <input name="email" required type="email" className="field" placeholder="user@example.com" />
          </div>
          <div>
            <label className="label">Reason (optional)</label>
            <textarea name="reason" rows={2} className="field" placeholder="Why is this email blocked…" />
          </div>
          <SubmitButton />
        </form>
      </div>

      <div className="surface p-6 sm:p-8 slide-up" style={{ animationDelay: "100ms" }}>
        <h2 className="text-lg font-bold text-white">Blacklisted emails ({entries.length})</h2>
        {entries.length === 0 ? (
          <div className="mt-4"><EmptyState title="No blacklisted emails" description="Add blocked email addresses above." /></div>
        ) : (
          <ul className="mt-4 divide-y divide-ink-700/60">
            {entries.map((e) => (
              <li key={e.id} className="flex flex-wrap items-start justify-between gap-4 py-4">
                <div className="max-w-2xl">
                  <div className="flex items-center gap-2">
                    <span className="badge-crimson text-xs">Blocked</span>
                    <h3 className="font-bold text-white">{e.email}</h3>
                  </div>
                  {e.reason && <p className="mt-1 whitespace-pre-wrap text-sm text-ash-300">{e.reason}</p>}
                  <p className="mt-2 text-xs font-semibold text-ash-400 uppercase tracking-[0.1em]">
                    Added {formatTunis(e.created_at)}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => handleRemove(e.id)}
                  className="btn-danger !px-3 !py-1.5 text-ui"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
