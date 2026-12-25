"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { getSupabaseServer } from "@/lib/supabase/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { SUPABASE_NOT_CONFIGURED_MESSAGE } from "@/lib/supabase/config";
import { EVENT } from "@/lib/config";
import { canSubmitForTeam, submitProjectSchema } from "@/lib/rules";
import { getAuthContext } from "@/lib/data/auth";
import { getAdminSettings } from "@/lib/data/settings";
import { getMembersForTeam, getTeamById } from "@/lib/data/teams";
import type { ActionState } from "./types";
import { friendlyActionState } from "./types";

const MAX_FILE_BYTES = 20 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set([".ppt", ".pptx"]);

export async function submitProjectAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const ctx = await getAuthContext();
  if (!ctx) return { ok: false, error: "Please sign in to submit." };
  const supabase = await getSupabaseServer();
  if (!supabase) return { ok: false, error: SUPABASE_NOT_CONFIGURED_MESSAGE };

  const settings = await getAdminSettings();
  if (!settings) return { ok: false, error: "Event settings are not configured." };
  if (!ctx.profile.team_id) return { ok: false, error: "Create or join a team before submitting." };

  const team = await getTeamById(ctx.profile.team_id);
  if (!team) return { ok: false, error: "Team not found." };

  const members = await getMembersForTeam(team.id);
  // Server clock (Date.now()) + DB trigger now() — never client time.
  const check = canSubmitForTeam(
    ctx.profile.role,
    team.leader_id === ctx.userId,
    settings,
    members.length,
    Date.now(),
  );
  if (!check.allowed) return { ok: false, error: check.reason ?? "Submission is not permitted." };

  const file = formData.get("presentationFile");
  const parsed = submitProjectSchema.safeParse({
    presentationType: formData.get("presentationType"),
    presentationUrl: String(formData.get("presentationUrl") ?? "") || null,
    presentationFileName: file instanceof File && file.name ? file.name : null,
    // PowerPoint path is generated after upload; temporarily satisfy schema with a placeholder.
    presentationStoragePath:
      formData.get("presentationType") === "powerpoint" ? "pending-upload" : null,
    repositoryUrl: formData.get("repositoryUrl"),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid submission." };
  }

  let storagePath: string | null = null;
  try {
    if (parsed.data.presentationType === "powerpoint") {
      if (!(file instanceof File) || file.size === 0) {
        return { ok: false, error: "Upload a PowerPoint (.ppt or .pptx) file." };
      }
      if (file.size > MAX_FILE_BYTES) {
        return { ok: false, error: "PowerPoint file must be 20 MB or smaller." };
      }
      const ext = file.name.toLowerCase().slice(file.name.lastIndexOf("."));
      if (!ALLOWED_EXTENSIONS.has(ext)) {
        return { ok: false, error: "Only .ppt and .pptx files are accepted." };
      }
      storagePath = `${team.id}/${randomUUID()}${ext}`;
      const admin = getSupabaseAdmin();
      const { error: uploadError } = await admin.storage
        .from(EVENT.storageBucket)
        .upload(storagePath, await file.arrayBuffer(), {
          contentType: file.type || "application/vnd.openxmlformats-officedocument.presentationml.presentation",
          upsert: false,
        });
      if (uploadError) return { ok: false, error: `Upload failed: ${uploadError.message}` };
    }

    const { error } = await supabase.rpc("submit_project", {
      p_team_id: team.id,
      p_presentation_type: parsed.data.presentationType,
      p_presentation_url: parsed.data.presentationType === "powerpoint" ? null : parsed.data.presentationUrl,
      p_presentation_storage_path: storagePath,
      p_presentation_file_name: parsed.data.presentationType === "powerpoint" ? parsed.data.presentationFileName : null,
      p_repository_url: parsed.data.repositoryUrl,
    });
    if (error) {
      if (storagePath) {
        await getSupabaseAdmin().storage.from(EVENT.storageBucket).remove([storagePath]);
      }
      return friendlyActionState(error);
    }
  } catch (err) {
    if (storagePath) {
      await getSupabaseAdmin().storage.from(EVENT.storageBucket).remove([storagePath]).catch(() => undefined);
    }
    return friendlyActionState(err);
  }

  revalidatePath("/submission");
  revalidatePath("/member/dashboard");
  revalidatePath("/admin/submissions");
  revalidatePath("/admin");
  return { ok: true, message: "Project submitted successfully. You can edit it until the deadline." };
}
