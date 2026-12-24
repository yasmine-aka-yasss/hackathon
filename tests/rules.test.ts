import { describe, expect, it } from "vitest";
import {
  buildProjectBrief,
  canManageEventContent,
  canSubmitForTeam,
  countSubmissionsForTeam,
  createTeamSchema,
  normaliseMemberEmails,
  validateMembership,
  validateTeamSize,
} from "@/lib/rules";
import { EVENT } from "@/lib/config";
import { fromTunisInputValue, getCountdownParts, isPastDeadline, isTopicRevealed, toTunisInputValue } from "@/lib/time";
import type { AdminSettings, Submission } from "@/lib/types";

const baseSettings: AdminSettings = {
  id: 1,
  event_name: "Hackathon",
  club_name: "CyberTrace",
  topic_published: false,
  topic_title: "SECRET TOPIC",
  topic_overview: "Secret overview",
  objectives: ["Secret objective"],
  requirements: ["Secret requirement"],
  constraints: ["Secret constraint"],
  grading_criteria: [{ name: "Impact", weight: 100, description: "Secret" }],
  reveal_at: "2027-01-10T10:00:00.000Z",
  deadline_at: "2027-01-12T10:00:00.000Z",
  countdown_target_at: "2027-01-10T10:00:00.000Z",
  event_start_at: "2027-01-10T08:00:00.000Z",
  event_end_at: "2027-01-11T18:00:00.000Z",
  registration_open: true,
};

describe("team size rules (2–5 members)", () => {
  it("accepts 2 through 5 members", () => {
    for (let n = EVENT.minTeamSize; n <= EVENT.maxTeamSize; n++) {
      expect(validateTeamSize(n)).toBe(true);
    }
  });
  it("rejects 1, 6, 0 and non-integers", () => {
    for (const n of [0, 1, 6, 2.5, NaN]) expect(validateTeamSize(n)).toBe(false);
  });
  it("requires at least min-1 and at most max-1 invited emails at creation", () => {
    expect(createTeamSchema.safeParse({ name: "Team A", memberEmails: [] }).success).toBe(false);
    expect(createTeamSchema.safeParse({ name: "Team A", memberEmails: ["a@x.com"] }).success).toBe(true);
    expect(
      createTeamSchema.safeParse({ name: "Team A", memberEmails: ["a@x.com", "b@x.com", "c@x.com", "d@x.com"] }).success,
    ).toBe(true);
    expect(
      createTeamSchema.safeParse({ name: "Team A", memberEmails: ["a@x.com", "b@x.com", "c@x.com", "d@x.com", "e@x.com"] })
        .success,
    ).toBe(false);
  });
  it("normalises and deduplicates emails and excludes the leader", () => {
    expect(normaliseMemberEmails([" A@X.COM ", "a@x.com", "LEADER@x.com", "b@x.com"], "leader@x.com")).toEqual([
      "a@x.com",
      "b@x.com",
    ]);
  });
});

describe("uniqueness & role rules", () => {
  it("requires exactly one leader and one team per participant", () => {
    expect(validateMembership({ leaderCount: 1, participantTeamCount: 1, role: "leader" })).toBe(true);
    expect(validateMembership({ leaderCount: 0, participantTeamCount: 1, role: "leader" })).toBe(false);
    expect(validateMembership({ leaderCount: 2, participantTeamCount: 1, role: "leader" })).toBe(false);
    expect(validateMembership({ leaderCount: 1, participantTeamCount: 2, role: "member" })).toBe(false);
  });
  it("exempts admins from team membership", () => {
    expect(validateMembership({ leaderCount: 1, participantTeamCount: 0, role: "admin" })).toBe(true);
  });
  it("allows only admins to manage event content", () => {
    expect(canManageEventContent("admin")).toBe(true);
    expect(canManageEventContent("leader")).toBe(false);
    expect(canManageEventContent("member")).toBe(false);
    expect(canManageEventContent(null)).toBe(false);
  });
  it("allows only one submission per team", () => {
    const subs: Submission[] = [
      { id: "1", team_id: "t1", presentation_type: "canva", presentation_url: "https://canva.com/a", presentation_storage_path: null, presentation_file_name: null, repository_url: "https://github.com/a/b", submitted_at: "", updated_at: "" },
      { id: "2", team_id: "t1", presentation_type: "google_slides", presentation_url: "https://docs.google.com/presentation/d/1", presentation_storage_path: null, presentation_file_name: null, repository_url: "https://github.com/a/b", submitted_at: "", updated_at: "" },
      { id: "3", team_id: "t2", presentation_type: "canva", presentation_url: "https://canva.com/a", presentation_storage_path: null, presentation_file_name: null, repository_url: "https://github.com/a/b", submitted_at: "", updated_at: "" },
    ];
    expect(countSubmissionsForTeam(subs, "t1")).toBe(2);
    expect(countSubmissionsForTeam(subs, "t2")).toBe(1);
    expect(countSubmissionsForTeam(subs, "t3")).toBe(0);
  });
});

describe("server-time deadline & reveal gate", () => {
  const beforeReveal = Date.parse("2027-01-09T00:00:00Z");
  const between = Date.parse("2027-01-11T00:00:00Z");
  const afterDeadline = Date.parse("2027-01-13T00:00:00Z");

  it("never includes topic fields before reveal", () => {
    const brief = buildProjectBrief(baseSettings, beforeReveal);
    expect(brief.revealed).toBe(false);
    expect(brief).not.toHaveProperty("topic_title");
    expect(brief).not.toHaveProperty("topic_overview");
    expect(brief).not.toHaveProperty("objectives");
    expect(brief).not.toHaveProperty("requirements");
    expect(brief).not.toHaveProperty("constraints");
    expect(brief).not.toHaveProperty("grading_criteria");
    expect(JSON.stringify(brief)).not.toContain("SECRET");
  });

  it("still hides topic when published but before reveal_at", () => {
    const published = { ...baseSettings, topic_published: true };
    expect(isTopicRevealed(published, beforeReveal)).toBe(false);
    expect(buildProjectBrief(published, beforeReveal).revealed).toBe(false);
    expect(isTopicRevealed(published, between)).toBe(true);
    expect(buildProjectBrief(published, between).topic_title).toBe("SECRET TOPIC");
  });

  it("rejects submissions after deadline using server time", () => {
    const revealed = { ...baseSettings, topic_published: true };
    expect(isPastDeadline(baseSettings.deadline_at, afterDeadline)).toBe(true);
    expect(isPastDeadline(baseSettings.deadline_at, between)).toBe(false);
    expect(canSubmitForTeam("leader", true, revealed, 3, afterDeadline)).toMatchObject({
      allowed: false,
      reason: "The submission deadline has passed",
    });
  });

  it("rejects non-leaders and undersized teams", () => {
    const revealed = { ...baseSettings, topic_published: true };
    expect(canSubmitForTeam("member", false, revealed, 3, between).allowed).toBe(false);
    expect(canSubmitForTeam("admin", false, revealed, 3, between).allowed).toBe(false);
    expect(canSubmitForTeam("leader", true, revealed, 1, between).allowed).toBe(false);
    expect(canSubmitForTeam("leader", true, revealed, 6, between).allowed).toBe(false);
    expect(canSubmitForTeam("leader", true, revealed, 5, between).allowed).toBe(true);
  });
});

describe("Africa/Tunis time conversion", () => {
  it("round-trips a winter datetime-local value (UTC+1)", () => {
    const iso = fromTunisInputValue("2027-01-15T14:30");
    expect(iso).toBe("2027-01-15T13:30:00.000Z");
    expect(toTunisInputValue(iso!)).toBe("2027-01-15T14:30");
  });
  it("round-trips a summer datetime-local value (Africa/Tunis stays UTC+1 year-round)", () => {
    const iso = fromTunisInputValue("2027-07-15T14:30");
    expect(iso).toBe("2027-07-15T13:30:00.000Z");
    expect(toTunisInputValue(iso!)).toBe("2027-07-15T14:30");
  });
  it("computes countdown parts", () => {
    expect(getCountdownParts("2027-01-10T10:00:00.000Z", Date.parse("2027-01-10T08:01:05.000Z"))).toEqual({
      days: 0,
      hours: 1,
      minutes: 58,
      seconds: 55,
      expired: false,
    });
    expect(getCountdownParts(null, 0).expired).toBe(true);
  });
});
