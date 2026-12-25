"use server";

import { revalidatePath } from "next/cache";
import { getSupabaseServer } from "@/lib/supabase/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { SUPABASE_NOT_CONFIGURED_MESSAGE } from "@/lib/supabase/config";
import { createTeamSchema, inviteMemberSchema } from "@/lib/rules";
import { getAuthContext, type ActionResult } from "@/lib/data/auth";
import { EVENT } from "@/lib/config";
import type { Team } from "@/lib/types";
import type { ActionState } from "./types";
import { friendlyActionState } from "./types";

export async function createTeamAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const supabase = await getSupabaseServer();
  if (!supabase) return { ok: false, error: SUPABASE_NOT_CONFIGURED_MESSAGE };

  const emails = formData
    .getAll("memberEmails")
    .map((v) => String(v))
    .filter((v) => v.trim() !== "");
  const parsed = createTeamSchema.safeParse({
    name: formData.get("name"),
    memberEmails: emails,
  });
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    return {
      ok: false,
      error:
        field === "name"
          ? "Team name must be 2–60 characters."
          : "Add 1–4 valid, distinct teammate emails (you are the leader).",
      hint: `A team has ${EVENT.minTeamSize}–${EVENT.maxTeamSize} members in total, including you.`,
    };
  }

  const { data, error } = await supabase.rpc("create_team", {
    p_name: parsed.data.name,
    p_member_emails: parsed.data.memberEmails,
  });
  if (error) return friendlyActionState(error);

  revalidatePath("/register");
  revalidatePath("/member/dashboard");
  revalidatePath("/ticket");
  return { ok: true, message: `Team "${(data as Team).name}" created. Your QR ticket is ready.` };
}

export async function inviteMemberAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = inviteMemberSchema.safeParse({
    teamId: formData.get("teamId"),
    email: formData.get("email"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: "Enter a valid email address.",
      hint: "Enter the exact email your teammate will use to sign up or sign in.",
    };
  }

  const supabase = await getSupabaseServer();
  if (!supabase) return { ok: false, error: SUPABASE_NOT_CONFIGURED_MESSAGE };

  const { error } = await supabase.rpc("invite_member", {
    p_team_id: parsed.data.teamId,
    p_email: parsed.data.email,
  });
  if (error) return friendlyActionState(error);

  revalidatePath("/register");
  revalidatePath("/member/dashboard");
  revalidatePath("/ticket");
  return { ok: true, message: `Invitation sent to ${parsed.data.email}.` };
}

export async function removeMemberAction(formData: FormData): Promise<ActionResult<undefined>> {
  const teamId = String(formData.get("teamId") ?? "");
  const profileId = String(formData.get("profileId") ?? "");
  const supabase = await getSupabaseServer();
  if (!supabase) return { ok: false, error: SUPABASE_NOT_CONFIGURED_MESSAGE };

  const { error } = await supabase.rpc("remove_member", {
    p_team_id: teamId,
    p_profile_id: profileId,
  });
  if (error) return friendlyActionState(error);

  revalidatePath("/register");
  revalidatePath("/member/dashboard");
  revalidatePath("/ticket");
  return { ok: true, data: undefined };
}

export async function cancelInvitationAction(formData: FormData): Promise<ActionResult<undefined>> {
  const invitationId = String(formData.get("invitationId") ?? "");
  const supabase = await getSupabaseServer();
  if (!supabase) return { ok: false, error: SUPABASE_NOT_CONFIGURED_MESSAGE };

  const { error } = await supabase.rpc("cancel_invitation", { p_invitation_id: invitationId });
  if (error) return friendlyActionState(error);

  revalidatePath("/register");
  revalidatePath("/member/dashboard");
  return { ok: true, data: undefined };
}

/** Admin-only: change a team's verification status. */
export async function setTeamStatusAction(formData: FormData): Promise<ActionResult<undefined>> {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "admin") {
    return { ok: false, error: "Admin access required." };
  }
  const teamId = String(formData.get("teamId") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!["registered", "verified", "disqualified"].includes(status)) {
    return { ok: false, error: "Invalid status." };
  }

  const admin = getSupabaseAdmin();
  const { error } = await admin.from("teams").update({ status }).eq("id", teamId);
  if (error) return friendlyActionState(error);

  revalidatePath("/admin/teams");
  revalidatePath("/ticket");
  return { ok: true, data: undefined };
}
