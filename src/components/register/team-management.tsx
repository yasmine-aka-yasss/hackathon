"use client";

import { useActionState, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { Crown, Mail, UserMinus, X } from "lucide-react";
import { cancelInvitationAction, inviteMemberAction, removeMemberAction } from "@/lib/actions/teams";
import { IDLE_STATE } from "@/lib/actions/types";
import { EVENT } from "@/lib/config";
import type { Invitation, Team, TeamMember } from "@/lib/types";
import { Alert } from "@/components/state-cards";

function InviteButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary !py-2 text-ui" disabled={pending}>
      {pending ? "Sending…" : "Invite by email"}
    </button>
  );
}

export function TeamManagement({
  team,
  members,
  invitations,
  isLeader,
}: {
  team: Team;
  members: TeamMember[];
  invitations: Invitation[];
  isLeader: boolean;
}) {
  const [inviteState, inviteFormAction] = useActionState(inviteMemberAction, IDLE_STATE);
  const [actionError, setActionError] = useState<{ message: string; hint?: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const canInvite = isLeader && members.length < EVENT.maxTeamSize;

  const handleRemove = (profileId: string) => {
    setActionError(null);
    const fd = new FormData();
    fd.set("teamId", team.id);
    fd.set("profileId", profileId);
    startTransition(async () => {
      const res = await removeMemberAction(fd);
      if (!res.ok) setActionError({ message: res.error });
    });
  };

  const handleCancel = (invitationId: string) => {
    setActionError(null);
    const fd = new FormData();
    fd.set("invitationId", invitationId);
    startTransition(async () => {
      const res = await cancelInvitationAction(fd);
      if (!res.ok) setActionError({ message: res.error });
    });
  };

  return (
    <div className="space-y-6">
      {actionError && <Alert title="Couldn't update your team">{actionError.message}</Alert>}
      {inviteState.error && (
        <Alert title="Couldn't send invitation" hint={inviteState.hint}>{inviteState.error}</Alert>
      )}
      {inviteState.ok && inviteState.message && <Alert tone="success">{inviteState.message}</Alert>}

      <div className="surface p-6 slide-up">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="badge-crimson text-xs">{team.team_code}</span>
            <h2 className="mt-2 text-2xl font-black tracking-tight text-white">{team.name}</h2>
            <p className="mt-1 text-xs mono text-ash-400">Team ID: <span className="text-ash-300">{team.id}</span></p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/member/qr" className="btn-secondary !py-2 text-ui">My personal QR</Link>
            <Link href="/ticket" className="btn-secondary !py-2 text-ui">View QR ticket</Link>
            <Link href="/submission" className="btn-primary !py-2 text-ui">Go to submission</Link>
          </div>
        </div>

        <div className="mt-6 border-t border-ink-700/60 pt-5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold tracking-[0.15em] text-white uppercase">Members ({members.length}/{EVENT.maxTeamSize})</h3>
            <span className="text-sm text-ash-400">Minimum {EVENT.minTeamSize}, maximum {EVENT.maxTeamSize}</span>
          </div>
          <ul className="mt-4 divide-y divide-ink-700/60">
            {members.map((member) => (
              <li key={member.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white">{member.full_name}</span>
                    {member.is_leader && (
                      <span className="badge-crimson text-xs"><Crown className="h-3 w-3" /> Leader</span>
                    )}
                  </div>
                  <p className="truncate text-xs mono text-ash-400">{member.email}</p>
                </div>
                {isLeader && !member.is_leader && (
                  <button
                    type="button"
                    disabled={pending || members.length <= EVENT.minTeamSize}
                    onClick={() => handleRemove(member.id)}
                    className="btn-danger !px-3 !py-1.5 text-ui"
                    title={members.length <= EVENT.minTeamSize ? `A team needs at least ${EVENT.minTeamSize} members` : "Remove member"}
                  >
                    <UserMinus className="h-3.5 w-3.5" /> Remove
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {isLeader ? (
        <div className="surface p-6 slide-up" style={{ animationDelay: "100ms" }}>
          <h3 className="flex items-center gap-2 text-xs font-bold tracking-[0.15em] text-white uppercase">
            <Mail className="h-4 w-4 text-crimson-400" /> Invite a teammate
          </h3>
          <p className="mt-1 text-sm text-ash-400">
            Invited members sign up with this exact email address and are linked to your team automatically.
          </p>
          <form action={inviteFormAction} className="mt-4 flex flex-col gap-3 sm:flex-row">
            <input name="teamId" type="hidden" value={team.id} />
            <input
              name="email"
              type="email"
              required
              disabled={!canInvite}
              className="field flex-1"
              placeholder="teammate@example.com"
            />
            <InviteButton />
          </form>
          {!canInvite && <p className="mt-2 text-sm text-ash-400">Your team has reached the maximum of {EVENT.maxTeamSize} members.</p>}

          {invitations.length > 0 && (
            <div className="mt-6 border-t border-ink-700/60 pt-4">
              <h4 className="text-xs font-bold tracking-[0.15em] text-ash-400 uppercase">Pending invitations</h4>
              <ul className="mt-3 space-y-2">
                {invitations.map((inv) => (
                  <li key={inv.id} className="surface-muted flex items-center justify-between gap-3 rounded-lg border border-ink-700 bg-ink-950/60 px-3 py-2 text-sm">
                    <span className="truncate text-ash-300">{inv.email}</span>
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => handleCancel(inv.id)}
                      className="inline-flex items-center gap-1 text-crimson-400 hover:text-crimson-300 transition-colors duration-200"
                    >
                      <X className="h-3.5 w-3.5" /> Cancel
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <div className="surface-muted p-5 text-sm text-ash-400 slide-up" style={{ animationDelay: "100ms" }}>
          Only the team leader can invite or remove members. You can view your team, ticket, project, schedule and submission status.
        </div>
      )}

      {isLeader && members.length < EVENT.minTeamSize && (
        <Alert>Your team must reach {EVENT.minTeamSize} members before you can submit the project.</Alert>
      )}
    </div>
  );
}
