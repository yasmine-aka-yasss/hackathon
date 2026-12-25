import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

/** Legacy alias — the admin console lives at /admin. */
export default function AdminDashboardPage() {
  redirect("/admin");
}
