import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const signInWithPassword = vi.fn();
const signOut = vi.fn();
const getUser = vi.fn();
const selectRole = vi.fn();
const getProfile = vi.fn();

let currentRole: "admin" | "leader" | "member" | null = null;

vi.mock("next/navigation", () => ({
  redirect: (url: string): never => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  },
}));

vi.mock("@/lib/supabase/server", () => ({
  getSupabaseServer: vi.fn(async () => ({
    auth: { signInWithPassword, signOut },
  })),
}));

vi.mock("@/lib/supabase/config", () => ({
  getSupabaseConfig: () => ({ url: "https://example.supabase.co", anonKey: "anon", serviceRoleKey: "service", configured: true }),
  SUPABASE_NOT_CONFIGURED_MESSAGE: "Supabase is not configured.",
}));

vi.mock("@/lib/supabase/admin", () => ({
  getSupabaseAdmin: vi.fn(() => ({
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: () => ({ data: null }),
        }),
      }),
    }),
  })),
}));

vi.mock("@/lib/data/auth", () => ({
  getProfile: (...args: unknown[]) => getProfile(...args),
}));

vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({
    auth: {
      getUser: () => getUser(),
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: () => selectRole(),
        }),
      }),
    }),
  }),
}));

import { adminLoginAction, adminLogoutAction, loginAction } from "@/lib/actions/auth";
import { proxy } from "@/proxy";

const form = (fields: Record<string, string>) => {
  const fd = new FormData();
  for (const [key, value] of Object.entries(fields)) fd.set(key, value);
  return fd;
};

const redirectTarget = async (fn: () => unknown): Promise<string> => {
  try {
    await fn();
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.startsWith("NEXT_REDIRECT:")) return message.slice("NEXT_REDIRECT:".length);
    throw error;
  }
  throw new Error("Expected redirect");
};

const request = (path: string) => new NextRequest(`http://localhost:3000${path}`);

beforeEach(() => {
  vi.clearAllMocks();
  getUser.mockImplementation(async () => ({ data: { user: currentRole ? { id: "user-1" } : null } }));
  selectRole.mockImplementation(async () => ({ data: currentRole ? { role: currentRole } : null }));
  getProfile.mockImplementation(async () => ({ role: currentRole }));
  signInWithPassword.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
  signOut.mockResolvedValue({ error: null });
});

describe("dedicated admin authentication", () => {
  it("signs in a verified admin and redirects directly to /admin", async () => {
    currentRole = "admin";
    const target = await redirectTarget(() =>
      adminLoginAction({ ok: false }, form({ email: "admin@cybertrace.club", password: "strong-password" })),
    );
    expect(target).toBe("/admin");
    expect(signInWithPassword).toHaveBeenCalledWith({
      email: "admin@cybertrace.club",
      password: "strong-password",
    });
    expect(getProfile).toHaveBeenCalledWith("user-1");
    expect(signOut).not.toHaveBeenCalled();
  });

  it("rejects a non-admin account and terminates its session", async () => {
    currentRole = "leader";
    const result = await adminLoginAction(
      { ok: false },
      form({ email: "leader@example.com", password: "strong-password" }),
    );
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/administrator privileges/i);
    expect(signOut).toHaveBeenCalledTimes(1);
  });

  it("returns a friendly error when credentials are invalid", async () => {
    currentRole = null;
    signInWithPassword.mockResolvedValue({ data: { user: null }, error: new Error("Invalid login credentials") });
    const result = await adminLoginAction({ ok: false }, form({ email: "admin@cybertrace.club", password: "wrong" }));
    expect(result.ok).toBe(false);
    expect(result.error).toBeTruthy();
    expect(getProfile).not.toHaveBeenCalled();
  });

  it("rejects adminOnly tampering on the member login action", async () => {
    const result = await loginAction(
      { ok: false },
      form({ email: "leader@example.com", password: "strong-password", adminOnly: "true" }),
    );
    expect(result.ok).toBe(false);
    expect(signInWithPassword).not.toHaveBeenCalled();
  });

  it("ignores /admin next parameters on the member login action", async () => {
    currentRole = "member";
    const target = await redirectTarget(() =>
      loginAction({ ok: false }, form({ email: "member@example.com", password: "strong-password", next: "/admin/teams" })),
    );
    // Members without a team land on the registration page.
    expect(target).toBe("/register");
  });

  it("redirects an admin signing in through the member form to /admin", async () => {
    currentRole = "admin";
    const target = await redirectTarget(() =>
      loginAction({ ok: false }, form({ email: "admin@cybertrace.club", password: "strong-password" })),
    );
    expect(target).toBe("/admin");
  });

  it("logs out admins to /admin/login", async () => {
    const target = await redirectTarget(() => adminLogoutAction());
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(target).toBe("/admin/login");
  });
});

describe("proxy protection of /admin/*", () => {
  it("redirects unauthenticated visitors to /admin/login", async () => {
    currentRole = null;
    const res = await proxy(request("/admin"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost:3000/admin/login?error=admin_login_required");
  });

  it("keeps /admin/login reachable while unauthenticated", async () => {
    currentRole = null;
    const res = await proxy(request("/admin/login"));
    expect(res.status).toBe(200);
  });

  it("blocks normal members from every admin route", async () => {
    currentRole = "leader";
    for (const path of ["/admin", "/admin/teams", "/admin/qr", "/admin/dashboard"]) {
      const res = await proxy(request(path));
      expect(res.status).toBe(307);
      expect(res.headers.get("location")).toBe("http://localhost:3000/admin/login?error=member_not_admin");
    }
  });

  it("redirects signed-in admins away from /admin/login to /admin", async () => {
    currentRole = "admin";
    const res = await proxy(request("/admin/login"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost:3000/admin");
  });

  it("keeps admins out of member-only pages and member login", async () => {
    currentRole = "admin";
    // /register is now the public sign-up form (accessible to everyone);
    // /register/choice simply redirects there.
    for (const path of ["/member/dashboard", "/login", "/submission"]) {
      const res = await proxy(request(path));
      expect(res.status).toBe(307);
      expect(res.headers.get("location")).toBe("http://localhost:3000/admin");
    }
  });

  it("allows authenticated admins into /admin/*", async () => {
    currentRole = "admin";
    for (const path of ["/admin", "/admin/teams", "/admin/qr", "/admin/project"]) {
      const res = await proxy(request(path));
      expect(res.status).toBe(200);
    }
  });

  it("still lets members reach their own dashboard", async () => {
    currentRole = "member";
    const res = await proxy(request("/member/dashboard"));
    expect(res.status).toBe(200);
  });
});
