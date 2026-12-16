import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { financeContext } from "@/lib/finance-auth";

export const metadata: Metadata = { title: "Roast Room" };
export const dynamic = "force-dynamic";

/**
 * Owner and admin only. The Roast Room is the owner's roast-room app, served unchanged from vendor/roast-room
 * at /board-room (see that route). Its own page is shown here inside the shell.
 */
export default async function BoardPage() {
  const ctx = await financeContext();
  if (!ctx) redirect("/login");
  if (!ctx.isAdmin) redirect("/command-center");
  return (
    <div className="h-[calc(100dvh-8.5rem)] min-h-[640px] w-full px-4 py-4 md:px-6">
      <iframe src="/board-room/" title="Roast Room" className="size-full rounded-xl border border-hairline bg-surface" allow="clipboard-write" />
    </div>
  );
}
