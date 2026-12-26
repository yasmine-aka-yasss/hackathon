"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { signupAction, resendVerificationAction } from "@/lib/actions/auth";
import { IDLE_STATE, type ActionState } from "@/lib/actions/types";
import { Alert } from "@/components/state-cards";

interface FieldErrors {
  username?: string;
  email?: string;
  password?: string;
  role?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_RE = /^[A-Za-z0-9_]{3,30}$/;

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary w-full" disabled={pending}>
      {pending ? "Creating account…" : "Create account"}
    </button>
  );
}

function RoleCard({
  value,
  label,
  description,
  checked,
  onChange,
}: {
  value: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label
      className={`block border-2 rounded-lg p-4 text-left cursor-pointer transition-colors duration-200 ${
        checked
          ? "border-crimson-500 bg-crimson-950/40"
          : "border-ink-600 bg-ink-800/50 hover:border-crimson-700/60"
      }`}
    >
      <input
        type="radio"
        name="role"
        value={value}
        required
        checked={checked}
        onChange={onChange}
        className="sr-only"
      />
      <span className="font-bold text-white">{label}</span>
      <p className="mt-1 text-xs text-ash-400">{description}</p>
    </label>
  );
}

export function SignupForm({
  next = "/register",
  initialEmail = "",
}: {
  next?: string;
  initialEmail?: string;
} = {}) {
  const [state, formAction] = useActionState(signupAction, IDLE_STATE);
  const [resendPending, setResendPending] = useState(false);
  const [resendResult, setResendResult] = useState<ActionState | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [values, setValues] = useState({
    username: "",
    email: initialEmail,
    password: "",
    role: "",
  });

  const update = (field: keyof FieldErrors, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    const nextErrors: FieldErrors = {};
    if (!USERNAME_RE.test(values.username.trim())) {
      nextErrors.username = "Username must be 3–30 characters (letters, numbers, underscores only).";
    }
    if (!EMAIL_RE.test(values.email.trim())) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (values.password.length < 8) {
      nextErrors.password = "Use at least 8 characters.";
    }
    if (!values.role) {
      nextErrors.role = "Choose Team leader or Team member.";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) event.preventDefault();
  };

  const handleResend = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setResendPending(true);
    setResendResult(null);
    const fd = new FormData(event.currentTarget);
    fd.set("email", values.email);
    const result = await resendVerificationAction(fd);
    setResendPending(false);
    setResendResult(result);
  };

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate className="space-y-4">
      {next && <input type="hidden" name="next" value={next} />}
      {state.error && <Alert title="Couldn't create your account" hint={state.hint}>{state.error}</Alert>}
      {state.ok && state.message && (
        <Alert tone="success" hint={state.hint}>{state.message}</Alert>
      )}
      {state.ok && (
        <div>
          <label className="label" htmlFor="resend-email">Resend verification email</label>
          <form onSubmit={handleResend} className="space-y-3 no-validate">
            <input id="resend-email" name="email" type="hidden" value={values.email} />
            <button type="submit" className="btn-secondary w-full" disabled={resendPending}>
              {resendPending ? "Resending…" : "Resend verification email"}
            </button>
            {resendResult?.error && (
              <p className="mt-1 text-sm text-crimson-300">{resendResult.error}</p>
            )}
            {resendResult?.ok && resendResult.message && (
              <p className="mt-1 text-sm text-ash-300">{resendResult.message}</p>
            )}
          </form>
        </div>
      )}
      <div>
        <label className="label" htmlFor="signup-username">Username</label>
        <input
          id="signup-username"
          name="username"
          type="text"
          required
          minLength={3}
          maxLength={30}
          value={values.username}
          onChange={(e) => update("username", e.target.value)}
          aria-invalid={Boolean(errors.username)}
          aria-describedby={errors.username ? "signup-username-error" : undefined}
          className="field"
          placeholder="amina_dev"
        />
        {errors.username && (
          <p id="signup-username-error" className="mt-1.5 text-sm text-crimson-300">
            {errors.username}
          </p>
        )}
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
      <div>
        <label className="label" htmlFor="signup-role">Register as</label>
        <div className="grid gap-3 lg:grid-cols-2">
          <RoleCard
            value="leader"
            label="Team leader"
            description="Create a team and invite 1–4 teammates by email."
            checked={values.role === "leader"}
            onChange={() => update("role", "leader")}
          />
          <RoleCard
            value="member"
            label="Team member"
            description="Join a team your leader invited you to (your email must be invited first)."
            checked={values.role === "member"}
            onChange={() => update("role", "member")}
          />
        </div>
        {errors.role && <p className="mt-1.5 text-sm text-crimson-300">{errors.role}</p>}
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
