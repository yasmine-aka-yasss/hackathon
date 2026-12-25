"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { signupLeaderAction } from "@/lib/actions/auth";
import { IDLE_STATE } from "@/lib/actions/types";
import { Alert } from "@/components/state-cards";

interface FieldErrors {
  fullName?: string;
  email?: string;
  password?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary w-full" disabled={pending}>
      {pending ? "Creating account…" : "Create account"}
    </button>
  );
}

export function SignupForm({
  next = "/register",
  initialEmail = "",
}: {
  next?: string;
  initialEmail?: string;
} = {}) {
  const [state, formAction] = useActionState(signupLeaderAction, IDLE_STATE);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [values, setValues] = useState({ fullName: "", email: initialEmail, password: "" });

  const update = (field: keyof FieldErrors, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    const nextErrors: FieldErrors = {};
    if (values.fullName.trim().length < 2) nextErrors.fullName = "Enter your full name (at least 2 characters).";
    if (!EMAIL_RE.test(values.email.trim())) nextErrors.email = "Enter a valid email address.";
    if (values.password.length < 8) nextErrors.password = "Use at least 8 characters.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) event.preventDefault();
  };

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate className="space-y-4">
      {next && <input type="hidden" name="next" value={next} />}
      {state.error && <Alert title="Couldn't create your account" hint={state.hint}>{state.error}</Alert>}
      {state.ok && state.message && (
        <Alert tone="success" hint={state.hint}>{state.message}</Alert>
      )}
      <div>
        <label className="label" htmlFor="signup-name">Full name</label>
        <input
          id="signup-name"
          name="fullName"
          type="text"
          required
          minLength={2}
          maxLength={100}
          value={values.fullName}
          onChange={(e) => update("fullName", e.target.value)}
          aria-invalid={Boolean(errors.fullName)}
          aria-describedby={errors.fullName ? "signup-name-error" : undefined}
          className="field"
          placeholder="Amina Ben Ali"
        />
        {errors.fullName && <p id="signup-name-error" className="mt-1.5 text-sm text-crimson-300">{errors.fullName}</p>}
      </div>
      <div>
        <label className="label" htmlFor="signup-email">Email</label>
        <input
          id="signup-email"
          name="email"
          type="email"
          required
          value={values.email}
          onChange={(e) => update("email", e.target.value)}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? "signup-email-error" : "signup-email-help"}
          className="field"
          placeholder="amina@example.com"
        />
        {errors.email ? (
          <p id="signup-email-error" className="mt-1.5 text-sm text-crimson-300">{errors.email}</p>
        ) : (
          <p id="signup-email-help" className="mt-1.5 text-sm text-ash-400">
            You&apos;ll confirm this address before your first sign-in.
          </p>
        )}
      </div>
      <div>
        <label className="label" htmlFor="signup-password">Password (8+ characters)</label>
        <input
          id="signup-password"
          name="password"
          type="password"
          required
          minLength={8}
          value={values.password}
          onChange={(e) => update("password", e.target.value)}
          aria-invalid={Boolean(errors.password)}
          aria-describedby={errors.password ? "signup-password-error" : undefined}
          className="field"
          placeholder="••••••••"
        />
        {errors.password && <p id="signup-password-error" className="mt-1.5 text-sm text-crimson-300">{errors.password}</p>}
      </div>
      <SubmitButton />
      <p className="text-center text-sm text-ash-400">
        Already have an account?{" "}
        <a href="/login" className="font-bold text-crimson-300 hover:text-crimson-400 transition-colors duration-200">Sign in</a>
        from the top bar.
      </p>
    </form>
  );
}
