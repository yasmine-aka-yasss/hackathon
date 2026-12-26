import { ErrorState } from "@/components/state-cards";
import { SysWindow } from "@/components/os/window";
import { PixelLabel } from "@/components/os/pixel-label";
import { BlacklistManager } from "@/components/admin/blacklist-manager";
import { listBlacklistAction } from "@/lib/actions/admin";

export const dynamic = "force-dynamic";
export const metadata = { title: "Email Blacklist" };

export default async function AdminBlacklistPage() {
  const result = await listBlacklistAction();
  if (!result.ok) return <ErrorState title="Access denied" message={result.error} />;

  return (
    <div className="space-y-8">
      <div>
        <PixelLabel>{"// admin_blacklist"}</PixelLabel>
        <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Email <span className="text-crimson-400">blacklist</span>
        </h1>
        <p className="mt-2 max-w-2xl font-mono text-sm leading-relaxed text-ash-400">
          Blocked email addresses cannot sign in or register. Admins can add or remove entries at any time.
        </p>
      </div>
      <SysWindow title="blacklist.config">
        <div className="p-5 sm:p-8">
          <BlacklistManager entries={result.data} />
        </div>
      </SysWindow>
    </div>
  );
}
