"use client";

import { useState, useTransition } from "react";
import { Mail } from "lucide-react";
import Link from "next/link";
import { checkInvitationAction } from "@/lib/actions/auth";
import { SignupForm } from "@/components/auth/signup-form";
import { Alert } from "@/components/state-cards";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterJoinPage() {
  const [email, setEmail] = useState("");
  const [stage, setStage] = useState<"check" | "signup">("check");
  const [checkError, setCheckError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleCheck = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setCheckError(null);
    const trimmed = email.toLowerCase().trim();
    if (!EMAIL_RE.test(trimmed)) {
      setCheckError("Please enter a valid email address.");
      return;
    }
    startTransition(async () => {
      const res = await checkInvitationAction(trimmed);
      if (!res.ok) {
        setCheckError(res.error);
        return;
      }
      setStage("signup");
    });
  };

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="mb-8 text-center">
        <span className="badge-crimson">Step 2 · Join existing team</span>
        <h1 className="page-title mt-4">Join your team</h1>
        <p className="page-subtitle mx-auto">
          Enter the email address your team leader declared when creating the team. We&rsquo;ll verify your invitation
          and let you sign up to join automatically.
        </p>
      </div>

      <div className="surface p-6 sm:p-8">
        {stage === "check" ? (
          <>
            {checkError && <Alert title="Invitation not found">{checkError}</Alert>}
            <form onSubmit={handleCheck} className="space-y-4">
              <div>
                <label className="label" htmlFor="join-email">Your email address</label>
                <input
                  id="join-email"
                  name="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="field"
                  placeholder="amina@example.com"
                />
              </div>
              <p className="mt-1 text-xs text-ash-400">
                This must be the exact email your leader used when creating the team.
              </p>
              <button
                type="submit"
                className="btn-primary w-full"
                disabled={pending || !email.trim()}
              >
                {pending ? "Checking…" : <><Mail className="h-4 w-4 mr-2" /> Check invitation</>}
              </button>
            </form>
            <p className="mt-6 text-center text-xs text-ash-400">
              Not invited yet? Ask your team leader to add your email, or{" "}
              <Link href="/register/choice" className="font-semibold text-crimson-300 hover:text-crimson-400">
                create your own team
              </Link>
              .
            </p>
          </>
        ) : (
          <>
            <Alert tone="success">
              Invitation verified — complete your sign-up to join the team automatically.
            </Alert>
            <SignupForm next="/register" />
          </>
        )}
      </div>
    </div>
  );
}
