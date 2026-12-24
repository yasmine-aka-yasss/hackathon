"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { Plus, Trash2, Users } from "lucide-react";
import { createTeamAction } from "@/lib/actions/teams";
import { IDLE_STATE } from "@/lib/actions/types";
import { EVENT } from "@/lib/config";
import { Alert } from "@/components/state-cards";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function SubmitButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary" disabled={pending || disabled}>
      {pending ? "Creating team…" : "Create team & QR ticket"}
    </button>
  );
}

export function CreateTeamForm({ leaderEmail }: { leaderEmail: string }) {
  const [state, formAction] = useActionState(createTeamAction, IDLE_STATE);
  const [emails, setEmails] = useState<string[]>([""]);
  const [name, setName] = useState("");
  const [errors, setErrors] = useState<{ name?: string; emails?: Partial<Record<number, string>> }>({});

  const maxInvites = EVENT.maxTeamSize - 1;
  const minInvites = EVENT.minTeamSize - 1;

  const setEmail = (index: number, value: string) => {
    setEmails((prev) => prev.map((e, i) => (i === index ? value : e)));
    setErrors((prev) => ({ ...prev, emails: { ...prev.emails, [index]: undefined } }));
  };
  const addEmail = () => setEmails((prev) => (prev.length < maxInvites ? [...prev, ""] : prev));
  const removeEmail = (index: number) => {
    setEmails((prev) => (prev.length > minInvites ? prev.filter((_, i) => i !== index) : prev));
    setErrors((prev) => ({ ...prev, emails: undefined }));
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    const next: { name?: string; emails?: Record<number, string> } = {};
    const trimmedName = name.trim();
    if (trimmedName.length < 2 || trimmedName.length > 60) {
      next.name = "Choose a team name between 2 and 60 characters.";
    }
    const leader = leaderEmail.toLowerCase().trim();
    const seen = new Set<string>([leader]);
    const emailErrors: Record<number, string> = {};
    emails.forEach((raw, index) => {
      const value = raw.toLowerCase().trim();
      if (!EMAIL_RE.test(value)) {
        emailErrors[index] = "Enter a valid email address.";
      } else if (value === leader) {
        emailErrors[index] = "You are already the leader — invite a teammate instead.";
      } else if (seen.has(value)) {
        emailErrors[index] = "This teammate is listed more than once.";
      }
      seen.add(value);
    });
    if (Object.keys(emailErrors).length > 0) next.emails = emailErrors;
    setErrors(next);
    if (Object.keys(next).length > 0) event.preventDefault();
  };

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate className="space-y-6">
      {state.error && <Alert title="Couldn't create your team" hint={state.hint}>{state.error}</Alert>}
      {state.ok && state.message && <Alert tone="success">{state.message}</Alert>}

      <div>
        <label className="label" htmlFor="team-name">Team name</label>
        <input
          id="team-name"
          name="name"
          type="text"
          required
          minLength={2}
          maxLength={60}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setErrors((prev) => ({ ...prev, name: undefined }));
          }}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? "team-name-error" : undefined}
          className="field"
          placeholder="Null Pointers"
        />
        {errors.name && <p id="team-name-error" className="mt-1.5 text-xs text-crimson-300">{errors.name}</p>}
      </div>

      <div>
        <div className="flex items-center justify-between gap-3">
          <span className="label !mb-0">Team members ({EVENT.minTeamSize}–{EVENT.maxTeamSize} total, leader included)</span>
          <span className="text-xs text-ash-400">You are the leader ({leaderEmail})</span>
        </div>
        <p className="mt-2 text-xs text-ash-400">
          Invite {minInvites}–{maxInvites} teammates by email. Existing accounts are added immediately; new accounts
          are automatically linked when they sign up with the invited email.
        </p>
        <div className="mt-4 space-y-3">
          {emails.map((email, index) => (
            <div key={index}>
              <div className="flex items-center gap-2">
                <input
                  name="memberEmails"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(index, e.target.value)}
                  aria-invalid={Boolean(errors.emails?.[index])}
                  aria-describedby={errors.emails?.[index] ? `member-email-error-${index}` : undefined}
                  className="field"
                  placeholder={`Teammate ${index + 1} email`}
                />
                {emails.length > minInvites && (
                  <button
                    type="button"
                    onClick={() => removeEmail(index)}
                    className="btn-danger !px-3 !py-2.5"
                    aria-label={`Remove teammate ${index + 1}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
              {errors.emails?.[index] && (
                <p id={`member-email-error-${index}`} className="mt-1.5 text-xs text-crimson-300">
                  {errors.emails[index]}
                </p>
              )}
            </div>
          ))}
        </div>
        {emails.length < maxInvites && (
          <button type="button" onClick={addEmail} className="btn-secondary mt-3 !py-2 text-xs">
            <Plus className="h-3.5 w-3.5" /> Add teammate
          </button>
        )}
      </div>

      <div className="surface-muted flex items-start gap-3 p-4 text-xs text-ash-400">
        <Users className="mt-0.5 h-4 w-4 shrink-0 text-crimson-400" />
        <p>
          Each participant can belong to only one team, and each team has exactly one leader. Your unique QR ticket is
          generated automatically as soon as you create the team.
        </p>
      </div>

      <SubmitButton disabled={emails.some((e) => !e.trim())} />
    </form>
  );
}
