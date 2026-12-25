import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/data/auth";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "admin") {
    redirect("/admin/login");
  }
  redirect("/admin");
}
