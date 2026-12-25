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
    <div className="relative">
      <section className="relative overflow-hidden border-b-2 border-ink-700">
        <div className="pointer-events-none absolute -left-24 top-0 h-[340px] w-[340px] rounded-full bg-crimson-700/20 blur-[110px]" />
        <div className="relative mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-10 lg:py-16">
          <p className="font-mono text-[10px] font-bold tracking-[0.2em] text-crimson-400 uppercase">{"// step_2_join_existing_team"}</p>
          <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Join your <span className="text-crimson-400">team</span>
          </h1>
          <p className="mt-4 max-w-2xl font-mono text-[11px] leading-relaxed text-ash-400 sm:text-sm">
            Enter the email address your team leader declared when creating the team. We&rsquo;ll verify your invitation
            and let you sign up to join automatically.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
        <div className="grid gap-6 lg:grid-cols-[1fr_320px] lg:items-start">
          <div className="order-1 window p-5 sm:p-8">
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
                  <p className="font-mono text-[11px] text-ash-400">
                    This must be the exact email your leader used when creating the team.
                  </p>
                  <button type="submit" className="btn-primary w-full" disabled={pending || !email.trim()}>
                    {pending ? "Checking…" : <><Mail className="h-4 w-4" /> Check invitation</>}
                  </button>
                </form>
                <p className="mt-6 font-mono text-[11px] text-ash-400">
                  Not invited yet? Ask your team leader to add your email, or{" "}
                  <Link href="/register/choice" className="font-bold text-crimson-300 hover:text-crimson-400">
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
                <div className="mt-4">
                  <SignupForm next="/register" />
                </div>
              </>
            )}
          </div>
          <div className="order-2 lg:sticky lg:top-8">
            <div className="window p-4 font-mono text-[11px] leading-relaxed text-ash-300">
              <p className="text-crimson-400">$ check --email &lt;invited&gt;</p>
              <p className="mt-2 text-ash-400">{"// verified against pending invitations"}</p>
              <p className="mt-1 text-ash-500">{"// then complete sign-up to join"}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
