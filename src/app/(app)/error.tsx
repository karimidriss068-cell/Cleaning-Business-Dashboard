"use client";

import Link from "next/link";
import { useEffect } from "react";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

/** A page failed while the shell is fine: say so inside the shell, keep the way out visible, and offer a retry. */
export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // The id lets the owner find it in the server log; the message may carry customer text, so it stays off the screen.
    console.error("page error", error.digest ?? "no digest");
  }, [error]);
  return (
    <div role="alert" className="mx-auto flex w-full max-w-lg flex-col items-center gap-4 px-4 py-24 text-center">
      <div className="flex size-14 items-center justify-center rounded-full bg-danger-soft ring-1 ring-inset ring-danger/25">
        <TriangleAlert className="size-6 text-danger" aria-hidden />
      </div>
      <div className="space-y-1">
        <h1 className="font-heading text-2xl font-medium text-ink">This page didn&apos;t load</h1>
        <p className="text-sm text-ink-muted">Nothing you entered was lost. Try again, and if it keeps happening, tell the owner{error.digest ? ` and quote ${error.digest}` : ""}.</p>
      </div>
      <div className="flex gap-2">
        <Button onClick={reset}>Try again</Button>
        <Button variant="secondary" render={<Link href="/command-center" />}>Go to Command Center</Button>
      </div>
    </div>
  );
}
