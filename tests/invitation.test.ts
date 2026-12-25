import { describe, expect, it, vi, beforeEach } from "vitest";

const selectMock = vi.fn();
const eqMock = vi.fn();
const gtMock = vi.fn();
const orderMock = vi.fn();
const limitMock = vi.fn();
const maybeSingleMock = vi.fn();
const fromMock = vi.fn(() => ({
  select: selectMock,
}));
const adminMock = {
  from: fromMock,
};

vi.mock("@/lib/supabase/admin", () => ({
  getSupabaseAdmin: vi.fn(() => adminMock),
}));

beforeEach(() => {
  vi.resetAllMocks();
  fromMock.mockReturnValue({
    select: selectMock,
  });
  selectMock.mockReturnValue({
    eq: eqMock,
  });
  eqMock.mockReturnValue({
    eq: eqMock,
    gt: gtMock,
  });
  gtMock.mockReturnValue({
    order: orderMock,
  });
  orderMock.mockReturnValue({
    limit: limitMock,
  });
  limitMock.mockReturnValue({
    maybeSingle: maybeSingleMock,
  });
});

import { checkInvitationAction } from "@/lib/actions/auth";

describe("checkInvitationAction", () => {
  it("rejects invalid email format", async () => {
    const result = await checkInvitationAction("not-an-email");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/valid email/i);
    }
  });

  it("returns invited status when a pending invitation exists", async () => {
    maybeSingleMock.mockResolvedValue({
      data: {
        team_id: "team-1",
        email: "invitee@example.com",
        teams: { name: "Team Alpha", team_code: "CT-2026-AAAA" },
      },
      error: null,
    });

    const result = await checkInvitationAction("invitee@example.com");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.invited).toBe(true);
      expect(result.data.teamId).toBe("team-1");
      expect(result.data.teamName).toBe("Team Alpha");
      expect(result.data.teamCode).toBe("CT-2026-AAAA");
    }
  });

  it("returns not invited when no pending invitation exists", async () => {
    maybeSingleMock.mockResolvedValue({ data: null, error: null });

    const result = await checkInvitationAction("nobody@example.com");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/not been invited/i);
      expect(result.hint).toMatch(/team leader/i);
    }
  });

  it("normalizes email to lowercase and trims whitespace", async () => {
    maybeSingleMock.mockResolvedValue({
      data: { team_id: "team-1", email: "invitee@example.com", teams: null },
      error: null,
    });

    await checkInvitationAction("  Invitee@Example.Com  ");
    expect(eqMock).toHaveBeenCalledWith("email", "invitee@example.com");
  });
});
