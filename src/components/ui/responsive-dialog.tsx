"use client";

import * as React from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

type ResponsiveDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Clases del cuadro en el computador (ancho, alto máximo…). */
  className?: string;
  children: React.ReactNode;
};

// Formulario que en el celular sale desde abajo (Sheet) y en el computador en el centro (Dialog).
// Adentro se usan DialogHeader/DialogTitle/DialogFooter: Sheet y Dialog son el mismo Dialog de base-ui.
export function ResponsiveDialog({ open, onOpenChange, className, children }: ResponsiveDialogProps) {
  const isMobile = useIsMobile();
  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="bottom" className="max-h-[90dvh] gap-4 overflow-y-auto overflow-x-hidden rounded-t-2xl p-4 pt-5 [&_[data-slot=dialog-footer]_button]:h-11 [&_[data-slot=dialog-header]]:pr-8 [&_[data-slot=dialog-header]]:text-left">
          {children}
        </SheetContent>
      </Sheet>
    );
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn("max-h-[88vh] overflow-y-auto", className)}>{children}</DialogContent>
    </Dialog>
  );
}
