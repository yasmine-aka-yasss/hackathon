import { NextResponse, type NextRequest } from "next/server";
import { getAuthContext } from "@/lib/data/auth";
import { getSubmissionByTeam, getPresentationDownloadUrl } from "@/lib/data/submissions";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ teamId: string }> },
) {
  const { teamId } = await params;
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

  const submission = await getSubmissionByTeam(teamId);
  if (!submission) return NextResponse.json({ error: "No submission for this team" }, { status: 404 });

  const url = await getPresentationDownloadUrl(submission, {
    role: ctx.profile.role,
    teamId: ctx.profile.team_id,
  });
  if (!url) return NextResponse.json({ error: "Not allowed to download this file" }, { status: 403 });

  return NextResponse.redirect(url);
}
