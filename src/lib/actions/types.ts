import { friendlyError } from "@/lib/errors";

export interface ActionState {
  ok: boolean;
  error?: string;
  hint?: string;
  message?: string;
}

export const IDLE_STATE: ActionState = { ok: false };

/** Convert a Supabase/Postgres error into a user-facing action error with guidance. */
export function friendlyActionState(error: unknown): {
  ok: false;
  error: string;
  hint?: string;
} {
  const { message, hint } = friendlyError(error);
  return { ok: false, error: message, hint };
}
