"use client";

import * as React from "react";
import { MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

type PageHeaderProps = {
  title: string;
  /** Una línea corta debajo del título (opcional). */
  description?: string;
  /** El único botón principal de la pantalla. */
  action?: React.ReactNode;
  /** Acciones secundarias: van en el menú ⋯ (DropdownMenuItem). */
  menu?: React.ReactNode;
};

// Encabezado de pantalla del panel: título, una línea, botón principal y menú ⋯.
export function PageHeader({ title, description, action, menu }: PageHeaderProps) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h1 className="truncate text-lg font-semibold tracking-tight text-foreground">{title}</h1>
        {description ? <p className="truncate text-sm text-muted-foreground">{description}</p> : null}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {action}
        {menu ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="outline" size="icon" className="size-11 md:size-8" aria-label="Más acciones">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">{menu}</DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>
    </div>
  );
}
