import { beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const updateMock = vi.fn();
const insertMock = vi.fn();
const deleteMock = vi.fn();
const rpcMock = vi.fn();
const revalidateMock = vi.fn();

let currentRole: "admin" | "leader" | "member" = "admin";

vi.mock("next/cache", () => ({ revalidatePath: (p: string) => revalidateMock(p) }));
vi.mock("@/lib/supabase/server", () => ({
  getSupabaseServer: vi.fn(async () => ({ rpc: rpcMock })),
}));
vi.mock("@/lib/supabase/admin", () => ({
  getSupabaseAdmin: vi.fn(() => ({
    from: () => ({ update: updateMock, insert: insertMock, delete: deleteMock }),
  })),
}));
vi.mock("@/lib/data/auth", () => ({
  errorMessage: (e: unknown) => (e instanceof Error ? e.message : String(e)),
  getAuthContext: vi.fn(async () => ({
    userId: "admin-1",
    email: "admin@example.com",
    profile: { id: "admin-1", email: "admin@example.com", full_name: "Admin", role: currentRole, team_id: null },
  })),
}));

import { updateEventSettingsAction, createAnnouncementAction, deleteScheduleItemAction } from "@/lib/actions/admin";

function settingsForm(overrides: Record<string, string> = {}) {
  const fd = new FormData();
  fd.set("eventName", "Hackathon");
  fd.set("clubName", "CyberTrace");
  fd.set("topicPublished", "true");
  fd.set("topicTitle", "AI for good");
  fd.set("revealAt", "2027-01-15T10:00");
  fd.set("deadlineAt", "2027-01-20T18:00");
  fd.set("gradingCriteriaJson", JSON.stringify([{ name: "Impact", weight: 50, description: "" }]));
  for (const [k, v] of Object.entries(overrides)) fd.set(k, v);
  return fd;
}

describe("admin-only settings mutations", () => {
  beforeEach(() => {
    currentRole = "admin";
    updateMock.mockReset().mockReturnValue({ eq: vi.fn().mockResolvedValue({ error: null }) });
    insertMock.mockReset().mockResolvedValue({ error: null });
    deleteMock.mockReset().mockReturnValue({ eq: vi.fn().mockResolvedValue({ error: null }) });
    rpcMock.mockReset().mockResolvedValue({ error: null });
    revalidateMock.mockReset();
  });

  it("saves topic, criteria and Africa/Tunis reveal/deadline times for admins", async () => {
    const res = await updateEventSettingsAction({ ok: false }, settingsForm());
    expect(res.ok).toBe(true);
    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        topic_title: "AI for good",
        reveal_at: "2027-01-15T09:00:00.000Z",
        deadline_at: "2027-01-20T17:00:00.000Z",
        grading_criteria: [{ name: "Impact", weight: 50, description: "" }],
      }),
    );
  });

  it("rejects a deadline earlier than the reveal time", async () => {
    const res = await updateEventSettingsAction({ ok: false }, settingsForm({ deadlineAt: "2027-01-10T10:00" }));
    expect(res.ok).toBe(false);
    expect(updateMock).not.toHaveBeenCalled();
  });

  it("blocks non-admins from changing topic, criteria, schedule or announcements", async () => {
    currentRole = "leader";
    expect((await updateEventSettingsAction({ ok: false }, settingsForm())).ok).toBe(false);
    const fd = new FormData();
    fd.set("title", "Announcement");
    fd.set("body", "Body");
    expect((await createAnnouncementAction({ ok: false }, fd)).ok).toBe(false);
    const del = new FormData();
    del.set("id", "item-1");
    expect((await deleteScheduleItemAction(del)).ok).toBe(false);
    expect(updateMock).not.toHaveBeenCalled();
    expect(insertMock).not.toHaveBeenCalled();
    expect(deleteMock).not.toHaveBeenCalled();
  });

  it("enforces admin-only checks in the SQL admin RPCs", () => {
    const sql = readFileSync(path.resolve(process.cwd(), "supabase/migrations/20260101000003_admin_rpcs.sql"), "utf8");
    expect(sql.match(/IF NOT public\.is_admin\(\) THEN/g)?.length).toBe(3);
    expect(sql).toContain("Team size cannot exceed 5 members");
    expect(sql).toContain("Team size must be at least 2 members");
  });
});
