import { describe, expect, it } from "vitest";
import { friendlyError } from "../src/lib/errors";

describe("friendlyError", () => {
  it("maps Supabase Auth errors to actionable guidance", () => {
    const login = friendlyError(new Error("Invalid login credentials"));
    expect(login.message).toMatch(/don't match an account/i);
    expect(login.hint).toMatch(/8 characters/i);

    const confirm = friendlyError("Email not confirmed");
    expect(confirm.message).toMatch(/hasn't been confirmed/i);
    expect(confirm.hint).toMatch(/confirmation email/i);

    const exists = friendlyError("User already registered");
    expect(exists.message).toMatch(/already associated with an account/i);
    expect(exists.hint).toMatch(/sign in/i);
  });

  it("maps registration RPC errors to plain-language messages with hints", () => {
    const name = friendlyError('duplicate key value violates unique constraint "teams_name_key"');
    expect(name.message).toMatch(/team name is already taken/i);
    expect(name.hint).toMatch(/unique/i);

    const team = friendlyError("You already belong to a team");
    expect(team.message).toMatch(/already belongs to a team/i);
    expect(team.hint).toMatch(/only one team/i);

    const size = friendlyError("Team size must be between 2 and 5 members");
    expect(size.hint).toMatch(/1.*4 teammate emails/);

    const admin = friendlyError("Admins cannot create teams");
    expect(admin.hint).toMatch(/separate team-leader account/i);
  });

  it("never leaks raw SQL for unknown errors", () => {
    const unknown = friendlyError('permission denied for table public.secret_column');
    expect(unknown.message).not.toContain("public.secret_column");
    expect(unknown.hint).toBeTruthy();
    expect(friendlyError(undefined).message).toMatch(/couldn't complete/i);
  });
});
