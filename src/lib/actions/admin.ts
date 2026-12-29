"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSupabaseServer } from "@/lib/supabase/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { fromTunisInputValue } from "@/lib/time";
import { validateFuture, validateRange } from "@/lib/validation/datetime";
import { getAuthContext, type ActionResult } from "@/lib/data/auth";
import { canManageEventContent, EMAIL_SCHEMA } from "@/lib/rules";
import type { ActionState } from "./types";
import { EmailBlacklistEntry } from "@/lib/types";
import { friendlyActionState } from "./types";

async function assertAdmin(): Promise<ActionResult<undefined>> {
  const ctx = await getAuthContext();
  if (!ctx || !canManageEventContent(ctx.profile.role)) {
    return { ok: false, error: "Admin access required." };
  }
  return { ok: true, data: undefined };
}

const criterionSchema = z.object({
  name: z.string().trim().min(1).max(120),
  weight: z.coerce.number().min(0).max(100),
  description: z.string().trim().max(500).default(""),
});

const settingsSchema = z.object({
  eventName: z.string().trim().min(2).max(80),
  clubName: z.string().trim().min(2).max(80),
  topicPublished: z.boolean(),
  topicTitle: z.string().trim().max(200).default(""),
  topicOverview: z.string().trim().max(5000).default(""),
  objectives: z.array(z.string().trim().min(1).max(1000)).default([]),
  requirements: z.array(z.string().trim().min(1).max(1000)).default([]),
  constraints: z.array(z.string().trim().min(1).max(1000)).default([]),
  gradingCriteria: z.array(criterionSchema).default([]),
  revealAt: z.string().min(1),
  deadlineAt: z.string().min(1),
  countdownTargetAt: z.string().optional(),
  eventStartAt: z.string().nullable().optional(),
  eventEndAt: z.string().nullable().optional(),
  registrationOpen: z.boolean(),
});

function linesToArray(value: string): string[] {
  return value
    .split("\n")
    .map((l) => l.trim().replace(/^[-*•]\s*/, ""))
    .filter(Boolean);
}

export async function updateEventSettingsAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const guard = await assertAdmin();
  if (!guard.ok) return guard;

  let criteriaRaw: unknown = [];
  try {
    criteriaRaw = JSON.parse(String(formData.get("gradingCriteriaJson") ?? "[]"));
  } catch {
    return { ok: false, error: "Invalid grading criteria JSON." };
  }

  const parsed = settingsSchema.safeParse({
    eventName: formData.get("eventName"),
    clubName: formData.get("clubName"),
    topicPublished: formData.get("topicPublished") === "true",
    topicTitle: String(formData.get("topicTitle") ?? ""),
    topicOverview: String(formData.get("topicOverview") ?? ""),
    objectives: linesToArray(String(formData.get("objectives") ?? "")),
    requirements: linesToArray(String(formData.get("requirements") ?? "")),
    constraints: linesToArray(String(formData.get("constraints") ?? "")),
    gradingCriteria: criteriaRaw,
    revealAt: fromTunisInputValue(String(formData.get("revealAt") ?? "")) ?? "",
    deadlineAt: fromTunisInputValue(String(formData.get("deadlineAt") ?? "")) ?? "",
    countdownTargetAt: fromTunisInputValue(String(formData.get("countdownTargetAt") ?? "")) ?? undefined,
    eventStartAt: fromTunisInputValue(String(formData.get("eventStartAt") ?? "")) ?? null,
    eventEndAt: fromTunisInputValue(String(formData.get("eventEndAt") ?? "")) ?? null,
    registrationOpen: formData.get("registrationOpen") === "true",
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid settings." };
  }
  if (Date.parse(parsed.data.deadlineAt) <= Date.parse(parsed.data.revealAt)) {
    return { ok: false, error: "The deadline must be after the reveal time." };
  }
  const now = Date.now();
  for (const [label, iso] of [
    ["Reveal time", parsed.data.revealAt],
    ["Deadline", parsed.data.deadlineAt],
    ["Countdown target", parsed.data.countdownTargetAt],
    ["Event start", parsed.data.eventStartAt],
    ["Event end", parsed.data.eventEndAt],
  ] as const) {
    if (iso) {
      const err = validateFuture(iso, now);
      if (err) return { ok: false, error: `${label}: ${err}` };
    }
  }
  if (parsed.data.eventStartAt && parsed.data.eventEndAt) {
    const r = validateRange(parsed.data.eventStartAt, parsed.data.eventEndAt);
    if (r) return { ok: false, error: r };
  }
  if (parsed.data.countdownTargetAt) {
    const r = validateFuture(parsed.data.countdownTargetAt, now);
    if (r) return { ok: false, error: r };
  }

  const ctx = await getAuthContext();
  const admin = getSupabaseAdmin();
  const { error } = await admin
    .from("event_settings")
    .update({
      event_name: parsed.data.eventName,
      club_name: parsed.data.clubName,
      topic_published: parsed.data.topicPublished,
      topic_title: parsed.data.topicTitle || null,
      topic_overview: parsed.data.topicOverview || null,
      objectives: parsed.data.objectives,
      requirements: parsed.data.requirements,
      constraints: parsed.data.constraints,
      grading_criteria: parsed.data.gradingCriteria,
      reveal_at: parsed.data.revealAt,
      deadline_at: parsed.data.deadlineAt,
      countdown_target_at: parsed.data.countdownTargetAt || parsed.data.revealAt,
      event_start_at: parsed.data.eventStartAt,
      event_end_at: parsed.data.eventEndAt,
      registration_open: parsed.data.registrationOpen,
      updated_by: ctx?.userId ?? null,
    })
    .eq("id", 1);
  if (error) return friendlyActionState(error);

  revalidatePath("/");
  revalidatePath("/member/dashboard");
  revalidatePath("/project");
  revalidatePath("/submission");
  revalidatePath("/register");
  revalidatePath("/member/dashboard");
  revalidatePath("/admin");
  revalidatePath("/admin/project");
  return { ok: true, message: "Event settings saved." };
}

const announcementSchema = z.object({
  title: z.string().trim().min(2).max(160),
  body: z.string().trim().min(1).max(4000),
  pinned: z.boolean(),
});

export async function createAnnouncementAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const guard = await assertAdmin();
  if (!guard.ok) return guard;
  const parsed = announcementSchema.safeParse({
    title: formData.get("title"),
    body: formData.get("body"),
    pinned: formData.get("pinned") === "on",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid announcement." };

  const ctx = await getAuthContext();
  const admin = getSupabaseAdmin();
  const { error } = await admin.from("announcements").insert({
    ...parsed.data,
    created_by: ctx?.userId ?? null,
  });
  if (error) return friendlyActionState(error);

  revalidatePath("/");
  revalidatePath("/member/dashboard");
  revalidatePath("/admin/announcements");
  return { ok: true, message: "Announcement published." };
}

export async function deleteAnnouncementAction(formData: FormData): Promise<ActionResult<undefined>> {
  const guard = await assertAdmin();
  if (!guard.ok) return guard;
  const { error } = await getSupabaseAdmin()
    .from("announcements")
    .delete()
    .eq("id", String(formData.get("id") ?? ""));
  if (error) return friendlyActionState(error);
  revalidatePath("/");
  revalidatePath("/member/dashboard");
  revalidatePath("/admin/announcements");
  return { ok: true, data: undefined };
}

const scheduleSchema = z.object({
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(2000).default(""),
  category: z.enum([
    "activity",
    "workshop",
    "break",
    "ceremony",
    "other",
    "lunch",
    "dinner",
    "coffee_break",
  ]),
  location: z.string().trim().max(160).default(""),
  startsAt: z.string().min(1),
  endsAt: z.string().min(1),
});

function parseScheduleForm(formData: FormData) {
  return scheduleSchema.safeParse({
    title: formData.get("title"),
    description: String(formData.get("description") ?? ""),
    category: formData.get("category"),
    location: String(formData.get("location") ?? ""),
    startsAt: fromTunisInputValue(String(formData.get("startsAt") ?? "")) ?? "",
    endsAt: fromTunisInputValue(String(formData.get("endsAt") ?? "")) ?? "",
  });
}

export async function createScheduleItemAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const guard = await assertAdmin();
  if (!guard.ok) return guard;
  const parsed = parseScheduleForm(formData);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid schedule item." };
  if (Date.parse(parsed.data.endsAt) <= Date.parse(parsed.data.startsAt)) {
    return { ok: false, error: "End time must be after start time." };
  }
  const now = Date.now();
  const sErr = validateFuture(parsed.data.startsAt, now);
  if (sErr) return { ok: false, error: `Start time: ${sErr}` };
  const eErr = validateFuture(parsed.data.endsAt, now);
  if (eErr) return { ok: false, error: `End time: ${eErr}` };

  const { error } = await getSupabaseAdmin().from("schedule_items").insert({
    title: parsed.data.title,
    description: parsed.data.description,
    category: parsed.data.category,
    location: parsed.data.location,
    starts_at: parsed.data.startsAt,
    ends_at: parsed.data.endsAt,
  });
  if (error) return friendlyActionState(error);

  revalidatePath("/schedule");
  revalidatePath("/admin/schedule");
  return { ok: true, message: "Schedule item added." };
}

export async function updateScheduleItemAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const guard = await assertAdmin();
  if (!guard.ok) return guard;
  const parsed = parseScheduleForm(formData);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid schedule item." };
  if (Date.parse(parsed.data.endsAt) <= Date.parse(parsed.data.startsAt)) {
    return { ok: false, error: "End time must be after start time." };
  }
  const now = Date.now();
  const sErr = validateFuture(parsed.data.startsAt, now);
  if (sErr) return { ok: false, error: `Start time: ${sErr}` };
  const eErr = validateFuture(parsed.data.endsAt, now);
  if (eErr) return { ok: false, error: `End time: ${eErr}` };
  const { error } = await getSupabaseAdmin()
    .from("schedule_items")
    .update({
      title: parsed.data.title,
      description: parsed.data.description,
      category: parsed.data.category,
      location: parsed.data.location,
      starts_at: parsed.data.startsAt,
      ends_at: parsed.data.endsAt,
    })
    .eq("id", String(formData.get("id") ?? ""));
  if (error) return friendlyActionState(error);
  revalidatePath("/schedule");
  revalidatePath("/admin/schedule");
  return { ok: true, message: "Schedule item updated." };
}

export async function deleteScheduleItemAction(formData: FormData): Promise<ActionResult<undefined>> {
  const guard = await assertAdmin();
  if (!guard.ok) return guard;
  const { error } = await getSupabaseAdmin()
    .from("schedule_items")
    .delete()
    .eq("id", String(formData.get("id") ?? ""));
  if (error) return friendlyActionState(error);
  revalidatePath("/schedule");
  revalidatePath("/admin/schedule");
  return { ok: true, data: undefined };
}

async function callAdminRpc(name: string, params: Record<string, unknown>): Promise<ActionResult<undefined>> {
  const guard = await assertAdmin();
  if (!guard.ok) return guard;
  const supabase = await getSupabaseServer();
  if (!supabase) return { ok: false, error: "Supabase is not configured." };
  const { error } = await supabase.rpc(name, params);
  if (error) return friendlyActionState(error);
  revalidatePath("/admin/teams");
  revalidatePath("/admin");
  revalidatePath("/register");
  revalidatePath("/member/dashboard");
  revalidatePath("/ticket");
  return { ok: true, data: undefined };
}

export async function adminAddMemberAction(formData: FormData): Promise<ActionResult<undefined>> {
  const email = EMAIL_SCHEMA.safeParse(formData.get("email"));
  if (!email.success) return { ok: false, error: "Enter a valid email address." };
  return callAdminRpc("admin_add_member", {
    p_team_id: String(formData.get("teamId") ?? ""),
    p_email: email.data,
  });
}

export async function adminRemoveMemberAction(formData: FormData): Promise<ActionResult<undefined>> {
  return callAdminRpc("admin_remove_member", {
    p_team_id: String(formData.get("teamId") ?? ""),
    p_profile_id: String(formData.get("profileId") ?? ""),
  });
}

export async function adminDeleteTeamAction(formData: FormData): Promise<ActionResult<undefined>> {
  return callAdminRpc("admin_delete_team", {
    p_team_id: String(formData.get("teamId") ?? ""),
  });
}

const blacklistEmailSchema = z.object({
  email: EMAIL_SCHEMA,
  reason: z.string().trim().max(500).default(""),
});

export async function listBlacklistAction(): Promise<ActionResult<EmailBlacklistEntry[]>> {
  const guard = await assertAdmin();
  if (!guard.ok) return { ok: false, error: guard.error };
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from("email_blacklist")
    .select("id, email, reason, created_at, created_by")
    .order("created_at", { ascending: false });
  if (error) return { ok: false, error: error.message };
  return { ok: true, data: (data as unknown as EmailBlacklistEntry[]) ?? [] };
}

export async function addToBlacklistAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const guard = await assertAdmin();
  if (!guard.ok) return guard;
  const parsed = blacklistEmailSchema.safeParse({
    email: formData.get("email"),
    reason: formData.get("reason"),
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid email." };

  const ctx = await getAuthContext();
  const admin = getSupabaseAdmin();
  const { error } = await admin.from("email_blacklist").insert({
    email: parsed.data.email,
    reason: parsed.data.reason,
    created_by: ctx?.userId ?? null,
  });
  if (error) return friendlyActionState(error);
  revalidatePath("/admin/blacklist");
  return { ok: true, message: "Email added to blacklist." };
}

export async function removeFromBlacklistAction(formData: FormData): Promise<ActionResult<undefined>> {
  const guard = await assertAdmin();
  if (!guard.ok) return guard;
  const { error } = await getSupabaseAdmin()
    .from("email_blacklist")
    .delete()
    .eq("id", String(formData.get("id") ?? ""));
  if (error) return friendlyActionState(error);
  revalidatePath("/admin/blacklist");
  return { ok: true, data: undefined };
}
