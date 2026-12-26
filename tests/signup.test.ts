import { describe, expect, it, vi, beforeEach } from "vitest";

const redirectMock = vi.hoisted(() => vi.fn((url: string) => {
  throw new Error(`REDIRECT:${url}`);
}));
const signUpMock = vi.hoisted(() => vi.fn());
const resendMock = vi.hoisted(() => vi.fn());
const getProfileMock = vi.hoisted(() => vi.fn());
const getSupabaseServerMock = vi.hoisted(() => vi.fn());
const getSupabaseAdminMock = vi.hoisted(() => vi.fn());

const invitationsSelectMock = vi.hoisted(() => vi.fn());
const invitationsEqMock = vi.hoisted(() => vi.fn());
const invitationsGtMock = vi.hoisted(() => vi.fn());
const invitationsOrderMock = vi.hoisted(() => vi.fn());
const invitationsLimitMock = vi.hoisted(() => vi.fn());
const invitationsMaybeSingleMock = vi.hoisted(() => vi.fn());

const profilesSelectMock = vi.hoisted(() => vi.fn());
const profilesEqMock = vi.hoisted(() => vi.fn());
const profilesMaybeSingleMock = vi.hoisted(() => vi.fn());

const blacklistSelectMock = vi.hoisted(() => vi.fn());
const blacklistEqMock = vi.hoisted(() => vi.fn());
const blacklistMaybeSingleMock = vi.hoisted(() => vi.fn());

const fromMock = vi.hoisted(() => vi.fn((table: string) => {
  if (table === "invitations") return { select: invitationsSelectMock };
  if (table === "profiles") return { select: profilesSelectMock };
  if (table === "email_blacklist") return { select: blacklistSelectMock };
  return { select: vi.fn() };
}));
const adminMock = { from: fromMock };

vi.mock("next/navigation", () => ({ redirect: redirectMock }));
vi.mock("@/lib/supabase/server", () => ({ getSupabaseServer: getSupabaseServerMock }));
vi.mock("@/lib/supabase/admin", () => ({ getSupabaseAdmin: getSupabaseAdminMock }));
vi.mock("@/lib/data/auth", () => ({ getProfile: getProfileMock }));

beforeEach(() => {
  vi.resetAllMocks();

  getSupabaseServerMock.mockReturnValue({
    auth: { signUp: signUpMock, resend: resendMock },
  });
  getSupabaseAdminMock.mockReturnValue(adminMock);

  fromMock.mockImplementation((table: string) => {
    if (table === "invitations") return { select: invitationsSelectMock };
    if (table === "profiles") return { select: profilesSelectMock };
    if (table === "email_blacklist") return { select: blacklistSelectMock };
    return { select: vi.fn() };
  });

  invitationsSelectMock.mockReturnValue({
    eq: invitationsEqMock,
  });
  invitationsEqMock.mockReturnValue({
    eq: invitationsEqMock,
    gt: invitationsGtMock,
  });
  invitationsGtMock.mockReturnValue({
    order: invitationsOrderMock,
  });
  invitationsOrderMock.mockReturnValue({
    limit: invitationsLimitMock,
  });
  invitationsLimitMock.mockReturnValue({
    maybeSingle: invitationsMaybeSingleMock,
  });

  profilesSelectMock.mockReturnValue({
    eq: profilesEqMock,
  });
  profilesEqMock.mockReturnValue({
    maybeSingle: profilesMaybeSingleMock,
  });
  blacklistSelectMock.mockReturnValue({
    eq: blacklistEqMock,
  });
  blacklistEqMock.mockReturnValue({
    maybeSingle: blacklistMaybeSingleMock,
  });
  blacklistMaybeSingleMock.mockResolvedValue({ data: null, error: null });
});

function formData(overrides: Record<string, string> = {}): FormData {
  const fd = new FormData();
  fd.set("email", "invitee@example.com");
  fd.set("username", "invitee_dev");
  fd.set("password", "StrongPass123");
  fd.set("role", "member");
  for (const [key, value] of Object.entries(overrides)) fd.set(key, value);
  return fd;
}

import { IDLE_STATE } from "@/lib/actions/types";
import { signupAction } from "@/lib/actions/auth";

describe("signupAction", () => {
  it("signs up an invited member and sends them to the member dashboard", async () => {
    invitationsMaybeSingleMock.mockResolvedValue({
      data: { team_id: "team-1", email: "invitee@example.com" },
      error: null,
    });
    profilesMaybeSingleMock.mockResolvedValue({ data: null, error: null });
    signUpMock.mockResolvedValue({
      data: { user: { id: "user-1" }, session: {} },
      error: null,
    });
    getProfileMock.mockResolvedValue({
      id: "user-1",
      email: "invitee@example.com",
      full_name: "invitee_dev",
      username: "invitee_dev",
      role: "member",
      team_id: "team-1",
      created_at: "",
      updated_at: "",
    });

    await expect(signupAction(IDLE_STATE, formData({ role: "member" })))
      .rejects.toThrow("REDIRECT:/member/dashboard");
    expect(signUpMock).toHaveBeenCalledWith({
      email: "invitee@example.com",
      password: "StrongPass123",
      options: {
        data: { username: "invitee_dev", full_name: "invitee_dev", role: "member" },
      },
    });
  });

  it("rejects a member whose email has no pending invitation and creates nothing", async () => {
    invitationsMaybeSingleMock.mockResolvedValue({ data: null, error: null });
    profilesMaybeSingleMock.mockResolvedValue({ data: null, error: null });

    const result = await signupAction(IDLE_STATE, formData({ role: "member" }));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/invite this email first/i);
    }
    expect(signUpMock).not.toHaveBeenCalled();
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it("rejects an invited email that chooses Team leader", async () => {
    invitationsMaybeSingleMock.mockResolvedValue({
      data: { team_id: "team-1" },
      error: null,
    });
    profilesMaybeSingleMock.mockResolvedValue({ data: null, error: null });

    const result = await signupAction(IDLE_STATE, formData({ role: "leader" }));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/invited to join a team/i);
      expect(result.hint).toMatch(/Team member/i);
    }
    expect(signUpMock).not.toHaveBeenCalled();
  });

  it("rejects a duplicate username (case-insensitive) and creates nothing", async () => {
    invitationsMaybeSingleMock.mockResolvedValue({ data: null, error: null });
    // Email check passes (no existing account), then username check finds a duplicate.
    profilesMaybeSingleMock
      .mockResolvedValueOnce({ data: null, error: null })
      .mockResolvedValue({ data: { id: "other-user" }, error: null });

    const result = await signupAction(IDLE_STATE, formData({ role: "leader", username: "Invitee_Dev" }));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/already taken/i);
    }
    expect(signUpMock).not.toHaveBeenCalled();
  });

  it("rejects a duplicate email and creates nothing", async () => {
    invitationsMaybeSingleMock.mockResolvedValue({ data: null, error: null });
    profilesMaybeSingleMock.mockResolvedValue({ data: { id: "existing-user" }, error: null });

    const result = await signupAction(IDLE_STATE, formData({ role: "leader" }));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/already associated with an account/i);
    }
    expect(signUpMock).not.toHaveBeenCalled();
  });

  it("signs up a leader with no invitation and sends them to create their team", async () => {
    invitationsMaybeSingleMock.mockResolvedValue({ data: null, error: null });
    profilesMaybeSingleMock.mockResolvedValue({ data: null, error: null });
    signUpMock.mockResolvedValue({ data: { user: { id: "user-2" }, session: {} }, error: null });
    getProfileMock.mockResolvedValue({
      id: "user-2",
      email: "leader@example.com",
      full_name: "leader_dev",
      username: "leader_dev",
      role: "member",
      team_id: null,
      created_at: "",
      updated_at: "",
    });

    await expect(signupAction(IDLE_STATE, formData({
      role: "leader",
      email: "leader@example.com",
      username: "leader_dev",
    }))).rejects.toThrow("REDIRECT:/register/create/team");
  });

  it("handles email confirmation ON (no session) without redirecting", async () => {
    invitationsMaybeSingleMock.mockResolvedValue({ data: null, error: null });
    profilesMaybeSingleMock.mockResolvedValue({ data: null, error: null });
    signUpMock.mockResolvedValue({ data: { user: { id: "user-3" }, session: null }, error: null });

    const result = await signupAction(IDLE_STATE, formData({
      role: "leader",
      email: "newleader@example.com",
      username: "newleader_dev",
    }));
    expect(result.ok).toBe(true);
    expect(result.message).toMatch(/inbox/i);
    expect(redirectMock).not.toHaveBeenCalled();
  });
});
