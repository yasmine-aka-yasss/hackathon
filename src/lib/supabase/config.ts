export function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

  const configured =
    Boolean(url && anonKey && serviceRoleKey) &&
    !url.includes("placeholder") &&
    !anonKey.includes("placeholder") &&
    !serviceRoleKey.includes("placeholder");

  return { url, anonKey, serviceRoleKey, configured };
}

export const SUPABASE_NOT_CONFIGURED_MESSAGE =
  "Supabase is not configured. Copy .env.example to .env.local, add your Supabase project credentials, and run the migrations in supabase/migrations.";
