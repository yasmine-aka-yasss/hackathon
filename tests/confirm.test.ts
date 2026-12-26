import { describe, expect, it, vi, beforeEach } from "vitest";

const verifyOtpMock = vi.hoisted(() => vi.fn());
const getUserMock = vi.hoisted(() => vi.fn());
const fromMock = vi.hoisted(() => vi.fn(() => ({
  select: vi.fn(() => ({
    eq: vi.fn(() => ({
      maybeSingle: vi.fn(),
    })),
  })),
})));
const adminMock = { from: fromMock };
const cookiesMock = vi.hoisted(() => vi.fn());
const redirectMock = vi.hoisted(() => vi.fn((url: string | URL) => {
  throw new Error(`REDIRECT:${String(url)}`);
}));

vi.mock("@supabase/ssr", () => ({
  createServerClient: vi.fn(() => ({
    auth: {
      verifyOtp: verifyOtpMock,
      getUser: getUserMock,
    },
  })),
}));
vi.mock("next/headers", () => ({ cookies: cookiesMock }));
vi.mock("@/lib/supabase/admin", () => ({ getSupabaseAdmin: vi.fn(() => adminMock) }));
vi.mock("next/server", () => ({
  NextResponse: {
    redirect: redirectMock,
  },
}));

beforeEach(() => {
  vi.resetAllMocks();
  cookiesMock.mockReturnValue({
    getAll: vi.fn(() => []),
    set: vi.fn(),
  });
    fromMock.mockImplementation(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          maybeSingle: vi.fn(),
        })),
      })),
    }));
  });

import { GET } from "@/app/auth/confirm/route";

const request = (url: string) => new Request(url);

describe("confirmation route", () => {
  it("redirects a confirmed member without a team to /register/create/team", async () => {
    verifyOtpMock.mockResolvedValue({ error: null });
    getUserMock.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    const profilesSelect = vi.fn(() => ({
      eq: vi.fn(() => ({
        maybeSingle: vi.fn().mockResolvedValue({
          data: { role: "leader", team_id: null },
          error: null,
        }),
      })),
    }));
    fromMock.mockImplementation(() => ({
      select: profilesSelect,
    }));

    await expect(GET(request("http://localhost:3000/auth/confirm?type=signup&token_hash=abc")))
      .rejects.toThrow("REDIRECT:http://localhost:3000/register/create/team");
  });

  it("redirects a confirmed member with a team to /member/dashboard", async () => {
    verifyOtpMock.mockResolvedValue({ error: null });
    getUserMock.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    const profilesSelect = vi.fn(() => ({
      eq: vi.fn(() => ({
        maybeSingle: vi.fn().mockResolvedValue({
          data: { role: "member", team_id: "team-1" },
          error: null,
        }),
      })),
    }));
    fromMock.mockImplementation(() => ({
      select: profilesSelect,
    }));

    await expect(GET(request("http://localhost:3000/auth/confirm?type=signup&token_hash=abc")))
      .rejects.toThrow("REDIRECT:http://localhost:3000/member/dashboard");
  });

  it("redirects an expired confirmation link to /login with confirm_expired", async () => {
    verifyOtpMock.mockResolvedValue({ error: new Error("otp expired") });
    getUserMock.mockResolvedValue({ data: { user: null }, error: null });

    await expect(GET(request("http://localhost:3000/auth/confirm?type=signup&token_hash=abc")))
      .rejects.toThrow("REDIRECT:http://localhost:3000/login?error=confirm_expired");
  });

  it("rejects a missing token_hash", async () => {
    await expect(GET(request("http://localhost:3000/auth/confirm?type=signup")))
      .rejects.toThrow("REDIRECT:http://localhost:3000/login?error=confirm_invalid");
  });
});
