import { Skeleton } from "@/components/ui/skeleton";

// Carga de Órdenes (y sus subpantallas): tarjetas en el celular, filas en el computador.
export default function OrdenesLoading() {
  return (
    <section className="w-full space-y-4" aria-busy="true" aria-label="Cargando">
      <Skeleton className="h-9 w-full max-w-md rounded-lg" />
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1.5">
          <Skeleton className="h-6 w-28" />
          <Skeleton className="h-4 w-48" />
        </div>
        <Skeleton className="hidden h-8 w-32 rounded-lg md:block" />
      </div>
      <Skeleton className="h-12 w-full rounded-xl" />
      <div className="flex flex-col gap-2 sm:flex-row">
        <Skeleton className="h-9 w-full rounded-lg sm:flex-1" />
        <Skeleton className="h-9 w-full rounded-lg sm:w-64" />
      </div>
      <div className="space-y-2 md:hidden">
        {Array.from({ length: 5 }).map((_, index) => (
          <Skeleton key={index} className="h-24 w-full rounded-xl" />
        ))}
      </div>
      <div className="hidden space-y-2 rounded-xl border border-border p-3 md:block">
        {Array.from({ length: 8 }).map((_, index) => (
          <Skeleton key={index} className="h-10 w-full" />
        ))}
      </div>
    </section>
  );
}
