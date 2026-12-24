import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const dir = path.resolve(process.cwd(), "supabase/migrations");
const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
const sql = files.map((f) => readFileSync(path.join(dir, f), "utf8")).join("\n");

describe("Supabase migrations enforce the rules at the database layer", () => {
  it("enforces one leader, unique team code, unique QR token and unique participant team", () => {
    expect(sql).toMatch(/leader_id uuid NOT NULL UNIQUE/);
    expect(sql).toMatch(/team_code text NOT NULL UNIQUE/);
    expect(sql).toMatch(/qr_token text NOT NULL UNIQUE CHECK \(qr_token ~ '\^\[a-f0-9\]\{64\}\$'\)/);
    expect(sql).toMatch(/profile_id uuid NOT NULL UNIQUE/);
    expect(sql).toMatch(/CONSTRAINT admin_has_no_team/);
    expect(sql).toMatch(/CONSTRAINT leader_has_team/);
  });

  it("generates cryptographically random 64-hex-char QR tokens", () => {
    expect(sql).toMatch(/gen_random_bytes\(32\)/);
    expect(sql).toMatch(/secure_random_token\(\)/);
  });

  it("caps team size at 5 in a trigger and enforces 2-5 in RPCs", () => {
    expect(sql).toMatch(/trg_enforce_team_size_cap/);
    expect(sql).toMatch(/Team size cannot exceed 5 members/);
    expect(sql).toMatch(/Team size must be between 2 and 5 members/);
    expect(sql).toMatch(/Team size must be at least 2 members/);
  });

  it("enforces one submission per team and server-time deadline in a trigger", () => {
    expect(sql).toMatch(/team_id uuid NOT NULL UNIQUE REFERENCES public\.teams/);
    expect(sql).toMatch(/trg_enforce_submission_rules/);
    expect(sql).toMatch(/now\(\) >= v_settings\.deadline_at/);
    expect(sql).toMatch(/Submission deadline has passed/);
  });

  it("never grants direct event_settings reads to non-admins and exposes a sanitized view", () => {
    expect(sql).toMatch(/CREATE OR REPLACE VIEW public\.public_project_settings AS/);
    expect(sql).toMatch(/REVOKE ALL ON TABLE public\.event_settings FROM anon, authenticated/);
    expect(sql).toMatch(/FOR ALL TO authenticated\s+USING \(public\.is_admin\(\)\)/);
    expect(sql).toMatch(/event_settings_admin_all/);
    // The view contains only scheduling/flags, not topic content.
    const viewBlock = sql.slice(sql.indexOf("CREATE OR REPLACE VIEW public.public_project_settings"), sql.indexOf("-- Enable RLS"));
    expect(viewBlock).not.toContain("topic_title");
    expect(viewBlock).not.toContain("grading_criteria");
    expect(viewBlock).not.toContain("requirements");
    expect(viewBlock).not.toContain("objectives");
  });

  it("restricts schedule, announcements and grading criteria writes to admins", () => {
    expect(sql).toMatch(/announcements_admin_write/);
    expect(sql).toMatch(/schedule_admin_write/);
  });

  it("auto-links invited members on signup and prevents self-registration into teams", () => {
    expect(sql).toMatch(/on_auth_user_created/);
    expect(sql).toMatch(/status = 'pending' AND expires_at > now\(\)/);
    expect(sql).toMatch(/Members cannot self-register/);
  });

  it("creates a private storage bucket for presentations", () => {
    expect(sql).toMatch(/'presentations',\s*'presentations',\s*false/);
  });

  it("guards against missing settings and short generated names", () => {
    expect(sql).toContain('Event settings are not configured');
    expect(sql).toContain("v_name := 'CyberTrace Member'");
    expect(sql).toContain('Team name must be between 2 and 60 characters');
  });
});
