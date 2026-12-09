import * as React from "react";

// Celular: botón principal fijo abajo, al alcance del pulgar. En el computador no se ve
// (el botón va en el PageHeader). Deja un espacio al final del contenido para no taparlo.
export function BottomActionBar({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div aria-hidden className="h-20 md:hidden" />
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] md:hidden">
        <div className="p-3 [&_button]:h-11 [&_button]:w-full">{children}</div>
      </div>
    </>
  );
}
