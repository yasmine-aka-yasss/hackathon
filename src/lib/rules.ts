import { z } from "zod";
import { EVENT } from "./config";
import type { AdminSettings, ProjectBrief, Role, Submission } from "./types";
import { isPastDeadline, isTopicRevealed } from "./time";

export const EMAIL_SCHEMA = z.email().transform((v) => v.toLowerCase().trim());
export const GITHUB_URL_SCHEMA = z
  .url()
  .regex(/^https?:\/\/(www\.)?github\.com\/[^/]+\/[^/?#]+/i, "Must be a GitHub repository URL");
export const LINK_URL_SCHEMA = z.url().refine(
  (v) => /^https?:\/\//i.test(v) && /(canva\.com|docs\.google\.com\/presentation|slides\.google\.com)/i.test(v),
  "Use a Canva or Google Slides link",
);
export const QR_TOKEN_SCHEMA = z.string().regex(/^[a-f0-9]{64}$/, "Invalid QR token");

export const TEAM_NAME_SCHEMA = z.string().trim().min(2).max(60);
export const USERNAME_SCHEMA = z
  .string()
  .trim()
  .min(3, "Username must be at least 3 characters.")
  .max(30, "Username must be at most 30 characters.")
  .regex(/^[A-Za-z0-9_]+$/, "Usernames may only contain letters, numbers and underscores.");
export const PASSWORD_SCHEMA = z.string().min(8, "Use at least 8 characters");

export const createTeamSchema = z.object({
  name: TEAM_NAME_SCHEMA,
  memberEmails: z
    .array(EMAIL_SCHEMA)
    .min(EVENT.minTeamSize - 1, `Add at least ${EVENT.minTeamSize - 1} teammate email`)
    .max(EVENT.maxTeamSize - 1, `Maximum ${EVENT.maxTeamSize} members per team`),
});

export const inviteMemberSchema = z.object({
  teamId: z.uuid(),
  email: EMAIL_SCHEMA,
});

export const submitProjectSchema = z
  .object({
    presentationType: z.enum(["canva", "google_slides", "powerpoint"]),
    presentationUrl: z.string().trim().optional().nullable(),
    presentationStoragePath: z.string().trim().optional().nullable(),
    presentationFileName: z.string().trim().optional().nullable(),
    repositoryUrl: GITHUB_URL_SCHEMA,
  })
  .superRefine((val, ctx) => {
    if (val.presentationType === "powerpoint") {
      if (!val.presentationStoragePath) {
        ctx.addIssue({ code: "custom", message: "Upload a PowerPoint file", path: ["presentationStoragePath"] });
      }
    } else if (!val.presentationUrl || !LINK_URL_SCHEMA.safeParse(val.presentationUrl).success) {
      ctx.addIssue({
        code: "custom",
        message: "Provide a valid Canva or Google Slides link",
        path: ["presentationUrl"],
      });
    }
  });

/** Normalise and deduplicate invited emails, excluding the leader's address. */
export function normaliseMemberEmails(emails: string[], leaderEmail: string): string[] {
  const leader = leaderEmail.toLowerCase().trim();
  const seen = new Set<string>([leader]);
  const result: string[] = [];
  for (const raw of emails) {
    const email = raw.toLowerCase().trim();
    if (!email || seen.has(email)) continue;
    seen.add(email);
    result.push(email);
  }
  return result;
}

/** Enforce 2-5 total members (leader included). */
export function validateTeamSize(totalMembers: number): boolean {
  return Number.isInteger(totalMembers) && totalMembers >= EVENT.minTeamSize && totalMembers <= EVENT.maxTeamSize;
}

/** Exactly one leader per team, and one team per non-admin participant. */
export function validateMembership(uniqueness: {
  leaderCount: number;
  participantTeamCount: number;
  role: Role;
}): boolean {
  if (uniqueness.leaderCount !== 1) return false;
  if (uniqueness.role === "admin") return true;
  return uniqueness.participantTeamCount === 1;
}

/** Only these roles may mutate event content (topic, criteria, schedule, announcements). */
export function canManageEventContent(role: Role | null | undefined): boolean {
  return role === "admin";
}

export function canSubmitForTeam(
  role: Role | null | undefined,
  isTeamLeader: boolean,
  settings: { topic_published: boolean; reveal_at: string; deadline_at: string },
  memberCount: number,
  nowMs: number = Date.now(),
): { allowed: boolean; reason?: string } {
  if (role !== "leader" || !isTeamLeader) {
    return { allowed: false, reason: "Only the team leader can submit the project" };
  }
  if (!validateTeamSize(memberCount)) {
    return {
      allowed: false,
      reason: `A team must have ${EVENT.minTeamSize} to ${EVENT.maxTeamSize} members to submit`,
    };
  }
  if (!isTopicRevealed(settings, nowMs)) {
    return { allowed: false, reason: "The project topic has not been revealed yet" };
  }
  if (isPastDeadline(settings.deadline_at, nowMs)) {
    return { allowed: false, reason: "The submission deadline has passed" };
  }
  return { allowed: true };
}

/** Server-side gate: never returns topic fields before reveal. */
export function buildProjectBrief(settings: AdminSettings, nowMs: number = Date.now()): ProjectBrief {
  const base: ProjectBrief = {
    revealed: false,
    reveal_at: settings.reveal_at,
    deadline_at: settings.deadline_at,
  };
  if (!isTopicRevealed(settings, nowMs)) return base;
  return {
    ...base,
    revealed: true,
    topic_title: settings.topic_title ?? "",
    topic_overview: settings.topic_overview ?? "",
    objectives: Array.isArray(settings.objectives) ? settings.objectives : [],
    requirements: Array.isArray(settings.requirements) ? settings.requirements : [],
    constraints: Array.isArray(settings.constraints) ? settings.constraints : [],
    grading_criteria: Array.isArray(settings.grading_criteria) ? settings.grading_criteria : [],
  };
}

/** Exactly one presentation and one repository per team. */
export function countSubmissionsForTeam(submissions: Submission[], teamId: string): number {
  return submissions.filter((s) => s.team_id === teamId).length;
}
