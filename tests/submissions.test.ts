import { beforeEach, describe, expect, it, vi } from "vitest";

const rpcMock = vi.fn();
const storageUploadMock = vi.fn();
const storageRemoveMock = vi.fn();

const authContext = {
  userId: "leader-1",
  email: "leader@example.com",
  profile: {
    id: "leader-1",
    email: "leader@example.com",
    full_name: "Leader",
    role: "leader" as const,
    team_id: "team-1",
    created_at: "",
  },
};

const settings = {
  id: 1,
  event_name: "Hackathon",
  club_name: "CyberTrace",
  topic_published: true,
  topic_title: "Secret",
  topic_overview: "",
  objectives: [],
  requirements: [],
  constraints: [],
  grading_criteria: [],
  reveal_at: "2020-01-01T00:00:00.000Z",
  deadline_at: "2099-01-01T00:00:00.000Z",
  countdown_target_at: "2020-01-01T00:00:00.000Z",
  event_start_at: null,
  event_end_at: null,
  registration_open: true,
};

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  getSupabaseServer: vi.fn(async () => ({ rpc: rpcMock })),
}));
vi.mock("@/lib/supabase/admin", () => ({
  getSupabaseAdmin: vi.fn(() => ({
    storage: {
      from: () => ({ upload: storageUploadMock, remove: storageRemoveMock }),
    },
  })),
}));
vi.mock("@/lib/data/auth", () => ({
  getAuthContext: vi.fn(async () => authContext),
  errorMessage: (e: unknown) => (e instanceof Error ? e.message : String(e)),
}));
vi.mock("@/lib/data/settings", () => ({
  getAdminSettings: vi.fn(async () => settings),
}));
vi.mock("@/lib/data/teams", () => ({
  getTeamById: vi.fn(async () => ({
    id: "team-1",
    name: "Team",
    team_code: "CT-2026-AAAA",
    qr_token: "a".repeat(64),
    leader_id: "leader-1",
    status: "registered",
    created_at: "",
  })),
  getMembersForTeam: vi.fn(async () => [{}, {}, {}]),
}));

import { submitProjectAction } from "@/lib/actions/submissions";
import { getAuthContext } from "@/lib/data/auth";
import { getAdminSettings } from "@/lib/data/settings";
import { getMembersForTeam } from "@/lib/data/teams";

function makeFormData(overrides: Record<string, string> = {}) {
  const fd = new FormData();
  fd.set("presentationType", "canva");
  fd.set("presentationUrl", "https://www.canva.com/design/AAA/view");
  fd.set("repositoryUrl", "https://github.com/team/project");
  for (const [k, v] of Object.entries(overrides)) fd.set(k, v);
  return fd;
}

describe("submitProjectAction server-side rules", () => {
  beforeEach(() => {
    rpcMock.mockReset().mockResolvedValue({ data: {}, error: null });
    storageUploadMock.mockReset().mockResolvedValue({ error: null });
    storageRemoveMock.mockReset().mockResolvedValue({ error: null });
    vi.mocked(getAuthContext).mockResolvedValue(authContext);
    vi.mocked(getAdminSettings).mockResolvedValue(settings);
    vi.mocked(getMembersForTeam).mockResolvedValue([{}, {}, {}] as never);
  });

  it("accepts a valid Canva + GitHub submission from the team leader", async () => {
    const result = await submitProjectAction({ ok: false }, makeFormData());
    expect(result.ok).toBe(true);
    expect(rpcMock).toHaveBeenCalledWith(
      "submit_project",
      expect.objectContaining({
        p_team_id: "team-1",
        p_presentation_type: "canva",
        p_repository_url: "https://github.com/team/project",
      }),
    );
  });

  it("rejects submissions after the deadline using server time", async () => {
    vi.mocked(getAdminSettings).mockResolvedValue({ ...settings, deadline_at: "2020-01-02T00:00:00.000Z" });
    const result = await submitProjectAction({ ok: false }, makeFormData());
    expect(result.ok).toBe(false);
    expect(result.error).toContain("deadline");
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it("rejects submissions before the topic reveal", async () => {
    vi.mocked(getAdminSettings).mockResolvedValue({ ...settings, reveal_at: "2099-01-01T00:00:00.000Z" });
    const result = await submitProjectAction({ ok: false }, makeFormData());
    expect(result.ok).toBe(false);
    expect(result.error).toContain("not been revealed");
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it("rejects non-leaders and teams outside 2–5 members", async () => {
    vi.mocked(getAuthContext).mockResolvedValue({
      ...authContext,
      profile: { ...authContext.profile, role: "member" },
    });
    expect((await submitProjectAction({ ok: false }, makeFormData())).ok).toBe(false);

    vi.mocked(getAuthContext).mockResolvedValue(authContext);
    vi.mocked(getMembersForTeam).mockResolvedValue([{}] as never);
    const result = await submitProjectAction({ ok: false }, makeFormData());
    expect(result.ok).toBe(false);
    expect(result.error).toContain("2");
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it("rejects non-GitHub repository URLs and invalid presentation links", async () => {
    expect((await submitProjectAction({ ok: false }, makeFormData({ repositoryUrl: "https://gitlab.com/a/b" }))).ok).toBe(false);
    expect((await submitProjectAction({ ok: false }, makeFormData({ presentationUrl: "https://example.com/deck" }))).ok).toBe(false);
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it("uploads a PowerPoint file and stores the private path", async () => {
    const file = new File(["ppt-bytes"], "deck.pptx", {
      type: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    });
    const fd = new FormData();
    fd.set("presentationType", "powerpoint");
    fd.set("repositoryUrl", "https://github.com/team/project");
    fd.set("presentationFile", file);

    const result = await submitProjectAction({ ok: false }, fd);
    expect(result.ok).toBe(true);
    expect(storageUploadMock).toHaveBeenCalledOnce();
    expect(rpcMock).toHaveBeenCalledWith(
      "submit_project",
      expect.objectContaining({
        p_presentation_type: "powerpoint",
        p_presentation_storage_path: expect.stringMatching(/^team-1\/.+\.pptx$/),
        p_presentation_file_name: "deck.pptx",
      }),
    );
  });
});
