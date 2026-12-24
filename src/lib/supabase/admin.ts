import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseConfig, SUPABASE_NOT_CONFIGURED_MESSAGE } from "./config";

/**
 * Service-role client. SERVER ONLY — never import from a client component.
 * Bypasses RLS, so every caller must perform explicit role/rule checks first.
 */
export function getSupabaseAdmin(): SupabaseClient {
  const { url, serviceRoleKey } = getSupabaseConfig();
  if (!url || !serviceRoleKey) {
    throw new Error(SUPABASE_NOT_CONFIGURED_MESSAGE);
  }
  return createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export function tryGetSupabaseAdmin(): SupabaseClient | null {
  return getSupabaseConfig().configured ? getSupabaseAdmin() : null;
}
