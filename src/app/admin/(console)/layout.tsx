import { redirect } from "next/navigation";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { StatusLED } from "@/components/os/status-bar";
import { getAuthContext } from "@/lib/data/auth";
import { VirusLogo } from "@/components/brand/virus-logo";

export const dynamic = "force-dynamic";

export default async function AdminConsoleLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "admin") {
    redirect("/admin/login");
  }

  return (
    <div className="admin-console admin-shell flex min-h-[100dvh] flex-col lg:h-[100dvh] lg:flex-row lg:overflow-hidden">
      <AdminSidebar adminName={ctx.profile.full_name} />

      <div className="admin-content flex min-w-0 flex-1 flex-col lg:h-[100dvh] lg:overflow-y-auto lg:pl-72">
        <div className="statusbar no-select border-b-2 border-ink-700">
          <div className="mx-auto flex w-full max-w-[1300px] flex-wrap items-center justify-between gap-2 px-4 py-1 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <VirusLogo className="h-5 w-auto shrink-0" />
              <StatusLED on label="ADMIN" />
              <span className="hidden text-ash-400 sm:inline">|</span>
              <span>ROLE:ROOT</span>
            </div>
            <span className="hidden text-ash-400 md:inline">
              {ctx.profile.full_name} / administration console
            </span>
            <span className="hidden text-ash-400 sm:inline">TZ:AFRICA/TUNIS</span>
          </div>
        </div>

        <div className="mx-auto w-full max-w-[1300px] flex-1 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
          {children}
        </div>
      </div>
    </div>
  );
}
