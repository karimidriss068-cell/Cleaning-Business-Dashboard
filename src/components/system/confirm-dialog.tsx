"use client";

import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

/**
 * The one confirmation for anything destructive (replaces the browser's own confirm box). The warning sits on the
 * danger tint with an icon and the words, so it never relies on colour alone; the action button is the danger button and
 * says what it does ("Delete draft"), and Cancel is the focused default so Enter can't delete by accident.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  pending = false,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  pending?: boolean;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent role="alertdialog">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="sr-only">{description}</DialogDescription>
        </DialogHeader>
        <div className="flex items-start gap-3 rounded-sm bg-danger-soft p-3 text-[13px] text-danger ring-1 ring-inset ring-danger/25">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p>{description}</p>
        </div>
        <DialogFooter className="-mx-6 -mb-6 rounded-b-lg border-hairline bg-transparent px-6 py-4">
          <Button type="button" variant="secondary" autoFocus onClick={() => onOpenChange(false)} className="h-11 sm:h-9">Cancel</Button>
          <Button type="button" variant="danger" disabled={pending} onClick={() => { onConfirm(); onOpenChange(false); }} className="h-11 sm:h-9">{confirmLabel}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
