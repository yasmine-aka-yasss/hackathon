import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/data/auth";

export const dynamic = "force-dynamic";

export default async function MemberDashboardPage() {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect("/login");
  }
  if (ctx.profile.role === "admin") {
    redirect("/admin/dashboard");
  }
  redirect("/register");
}
