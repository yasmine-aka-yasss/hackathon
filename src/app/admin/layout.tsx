import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { ErrorState } from "@/components/state-cards";
import { PixelLabel } from "@/components/os/pixel-label";
import { StatusBar, StatusLED } from "@/components/os/status-bar";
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
    <div className="flex min-h-[calc(100vh-8rem)] flex-col lg:flex-row lg:gap-8">
      <div className="border-b-2 border-ink-700 bg-ink-900/80 lg:order-last lg:border-l-2 lg:border-b-0">
        <StatusBar
          left={
            <>
              <StatusLED on label="ADMIN" />
              <span className="hidden text-ash-400 sm:inline">|</span>
              <span>ROLE:ROOT</span>
            </>
          }
          center={<span className="hidden text-ash-400 md:inline">{ctx.profile.full_name} / administration console</span>}
          right={<span className="hidden text-ash-400 sm:inline">TZ:AFRICA/TUNIS</span>}
        />
      </div>
      <AdminSidebar adminName={ctx.profile.full_name} />
      <main className="min-w-0 flex-1 px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
        <PixelLabel>{"// admin_panel"}</PixelLabel>
        <div className="mt-4">{children}</div>
      </main>
    </div>
  );
}
