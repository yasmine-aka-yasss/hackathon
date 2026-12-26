"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { LockKeyhole, Mail } from "lucide-react";
import { loginAction } from "@/lib/actions/auth";
import { IDLE_STATE } from "@/lib/actions/types";
import { Alert } from "@/components/state-cards";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary w-full" disabled={pending}>
      {pending ? "Signing in…" : "Sign in"}
    </button>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const [state, formAction] = useActionState(loginAction, IDLE_STATE);
  const safeNext = next?.startsWith("/") && !next.startsWith("//") ? next : "";

  return (
    <form action={formAction} className="space-y-5">
      {safeNext && <input type="hidden" name="next" value={safeNext} />}
      {state.error && <Alert title="Sign in failed" hint={state.hint}>{state.error}</Alert>}
      <div>
        <label className="label" htmlFor="login-email">Email</label>
        <div className="relative">
          <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ash-400" />
          <input id="login-email" name="email" type="email" required autoComplete="email" className="field pl-10" placeholder="you@example.com" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="login-password">Password</label>
        <div className="relative">
          <LockKeyhole className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ash-400" />
          <input id="login-password" name="password" type="password" required autoComplete="current-password" className="field pl-10" placeholder="••••••••" />
        </div>
      </div>
      <SubmitButton />
      <p className="text-center text-sm text-ash-400">
        New team leader? <Link href="/register" className="font-bold text-crimson-300 hover:text-crimson-400 transition-colors duration-200">Create your account &amp; team</Link>
      </p>
      <p className="text-center text-sm text-ash-400/80">
        Team members: your leader must invite your email first, then you can sign up and join the team automatically.
      </p>
    </form>
  );
}
