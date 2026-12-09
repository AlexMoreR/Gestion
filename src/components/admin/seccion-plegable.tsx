"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

// Sección de la orden que se abre con un toque. El título lleva la cantidad («Notas (3)») para no
// esconder que hay algo; lo que es aviso (devolución abierta, reversa) llega abierto.
export function SeccionPlegable({
  titulo,
  cantidad,
  abierta = false,
  children,
}: {
  titulo: string;
  cantidad?: number;
  abierta?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Collapsible defaultOpen={abierta} className="group/plegable">
      <CollapsibleTrigger
        className={cn(buttonVariants({ variant: "outline" }), "h-11 w-full justify-between bg-card md:h-9")}
      >
        <span className="truncate">
          {titulo}
          {cantidad !== undefined ? ` (${cantidad})` : ""}
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-data-[state=open]/plegable:rotate-180" />
      </CollapsibleTrigger>
      <CollapsibleContent className="pt-2">{children}</CollapsibleContent>
    </Collapsible>
  );
}
