import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { ErrorState } from "@/components/state-cards";
import { getAuthContext } from "@/lib/data/auth";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getAuthContext();
  if (!ctx) {
    return (
      <ErrorState
        title="Sign in required"
        message="Sign in with an admin account to access the dashboard."
        retryHref="/admin/login"
      />
    );
  }
  if (ctx.profile.role !== "admin") {
    return (
      <ErrorState
        title="Admin access required"
        message="Your account does not have administrator permissions."
        retryHref="/admin/dashboard"
      />
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-8rem)] gap-0 lg:gap-8">
      <AdminSidebar adminName={ctx.profile.full_name} />
      <div className="min-w-0 flex-1 pb-8 lg:pt-2">{children}</div>
    </div>
  );
}
