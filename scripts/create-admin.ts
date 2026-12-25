/**
 * Bootstrap the first (or an additional) admin.
 * Usage:
 *   npm run admin:create -- --email admin@cybertrace.club --password "StrongPassword123" --name "Club Admin"
 * Or set ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_FULL_NAME in the shell.
 */
import { loadEnvConfig } from "@next/env";
import { createClient } from "@supabase/supabase-js";

loadEnvConfig(process.cwd());

function arg(flag: string, envName: string): string {
  const idx = process.argv.indexOf(flag);
  const value = idx >= 0 ? process.argv[idx + 1] : undefined;
  return value ?? process.env[envName] ?? "";
}

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  if (!url || !serviceRoleKey || url.includes("placeholder")) {
    throw new Error("Set real NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local first.");
  }

  const email = arg("--email", "ADMIN_EMAIL").toLowerCase().trim();
  const password = arg("--password", "ADMIN_PASSWORD");
  const fullName = arg("--name", "ADMIN_FULL_NAME") || "CyberTrace Admin";
  if (!email || password.length < 8) {
    throw new Error("Provide --email and --password (8+ characters), or ADMIN_EMAIL and ADMIN_PASSWORD.");
  }

  const admin = createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  let user;
  const { data: existingList } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  user = existingList.users.find((u) => u.email?.toLowerCase() === email);

  if (!user) {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    if (error) throw error;
    user = data.user;
  }

  if (!user) throw new Error("Could not create or find the auth user.");

  let profile = null;
  for (let i = 0; i < 8; i++) {
    const { data } = await admin.from("profiles").select("*").eq("id", user.id).maybeSingle();
    if (data) {
      profile = data;
      break;
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  if (!profile) throw new Error("Profile trigger did not create a profile. Verify migrations were applied.");

  if (profile.team_id) {
    throw new Error(
      "This account already belongs to a team. Admins cannot be team members; use a different email or delete the team first.",
    );
  }

  const { error: updateError } = await admin
    .from("profiles")
    .update({ role: "admin", team_id: null, full_name: fullName })
    .eq("id", user.id);
  if (updateError) throw updateError;

  console.log(`✓ Admin ready: ${email}`);
  console.log("  Sign in at /admin/login, then open /admin.");
}

main().catch((error) => {
  console.error("✗ Failed to create admin:", error instanceof Error ? error.message : error);
  process.exit(1);
});
