"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { LockKeyhole, Mail } from "lucide-react";
import { adminLoginAction } from "@/lib/actions/auth";
import { IDLE_STATE } from "@/lib/actions/types";
import { Alert } from "@/components/state-cards";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary w-full" disabled={pending}>
      {pending ? "Verifying credentials…" : "Sign in to console"}
    </button>
  );
}

export function AdminLoginForm() {
  const [state, formAction] = useActionState(adminLoginAction, IDLE_STATE);

  return (
    <form action={formAction} className="space-y-5">
      {state.error && <Alert title="Administrator sign in failed" hint={state.hint}>{state.error}</Alert>}
      <div>
        <label className="label" htmlFor="admin-email">Admin email</label>
        <div className="relative">
          <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ash-400" />
          <input
            id="admin-email"
            name="email"
            type="email"
            required
            autoComplete="username"
            className="field pl-10"
            placeholder="admin@cybertrace.club"
          />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="admin-password">Password</label>
        <div className="relative">
          <LockKeyhole className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ash-400" />
          <input
            id="admin-password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
            className="field pl-10"
            placeholder="••••••••"
          />
        </div>
      </div>
      <SubmitButton />
    </form>
  );
}
