# Guía de diseño de Gestión

Regla fija (pedido de Alexander, 9-dic-2026): **toda pantalla nueva o cambiada** de Gestión — el panel
`/admin` y las páginas públicas de magilus.com — sigue esta guía y se entrega con una **captura a 375 px**.
Alexander y las asesoras usan Gestión desde el celular.

**No se agregan librerías nuevas** (nada de otra librería de avisos, otro kit de componentes ni CSS suelto): todo sale de
`src/components/ui/` (shadcn/ui + Tailwind) y de `react-toastify`, que ya están en el repo.

---

## 1. Primero el celular (375 px)

- Se diseña a **375 px de ancho** y después se agranda con `sm:`, `md:`, `lg:`. Sin prefijo = celular.
- A 375 px **nada se mueve de lado**: nada de anchos fijos (`w-[600px]`), tablas anchas sueltas ni textos
  sin cortar (`truncate` o `break-words` en nombres largos).
- Una sola columna en el celular; las columnas aparecen desde `md:`.

## 2. Componentes de Gestión (shadcn/ui + Tailwind)

Solo se usan los que ya existen en `src/components/ui/`: `button`, `card`, `badge`, `skeleton`, `table`,
`data-table`, `sheet`, `dialog`, `input`, `select`, `textarea`, `tabs`, `dropdown-menu`, `money-input`,
`date-picker`, `tooltip`. Colores del tema (`bg-card`, `text-muted-foreground`, `bg-primary`,
`text-destructive`…), nunca colores escritos a mano si ya hay uno del tema.

## 3. Cero texto explicativo (regla dura)

Regla de Alexander (13-dic-2026): **cero texto explicativo en las pantallas.** Solo título, botones, interruptores y
los campos necesarios, cada uno con su etiqueta corta. Nada de párrafos ni descripciones.

- **Pantalla con texto explicativo = diseño RECHAZADO.** Cuenta como explicativo: párrafos, descripciones, subtítulos
  que explican, textos de ayuda bajo un título, campo o interruptor, y avisos que cuentan cómo funciona algo.
- **Sí se queda:** título, botones con verbo, interruptores, campos con
  etiqueta corta y los **datos** (nombres, cifras, estados, fechas, el texto del mensaje que se enviará a una clienta).
- Estado vacío: máximo 3 o 4 palabras («Aún no hay datos»).
- Los errores cortos de validación no son texto explicativo.
- Si algo necesita explicación, se rediseña la pantalla o se quita; no se explica en pantalla.
- La regla es para las pantallas de la aplicación (`/admin` y paneles). **No** aplica al contenido público para Google
  de magilus.com (guías, fichas, bloques SEO, preguntas frecuentes).
- Títulos de 1 a 4 palabras. Botones con verbo: «Guardar», «Registrar abono», «Pasar a venta».
- Español sencillo, sin siglas internas que la asesora no conoce.

## 4. Un botón principal, abajo y fácil de tocar

- **Un solo** botón principal por pantalla (variante `default`). Lo demás es `outline`, `ghost` o va en el
  menú `⋯` (`dropdown-menu`).
- En el celular va **fijo abajo**, a todo el ancho y con **al menos 44 px de alto** (`h-11`), al alcance
  del pulgar. En el computador vuelve a su sitio normal.

```tsx
import { Button } from "@/components/ui/button";

// El contenido deja espacio abajo para que el botón fijo no tape lo último (pb-24 en el celular).
export function PantallaConBotonPrincipal({ guardando }: { guardando: boolean }) {
  return (
    <section className="space-y-4 pb-24 md:pb-0">
      {/* …contenido… */}

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background p-3 md:static md:border-0 md:bg-transparent md:p-0">
        <Button type="submit" className="h-11 w-full md:w-auto" disabled={guardando}>
          {guardando ? "Guardando…" : "Guardar"}
        </Button>
      </div>
    </section>
  );
}
```

## 5. Listas: tarjetas en el celular, tabla en el computador

Mismo dato, dos vistas: `md:hidden` con `Card` para el celular y `hidden md:block` con `Table` (o
`DataTable`) para el computador. Ejemplo real: `src/components/admin/products-data-table.tsx`.

```tsx
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type Fila = { id: string; codigo: string; cliente: string; total: string; estado: string };

export function ListaVentas({ filas }: { filas: Fila[] }) {
  if (filas.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">Aún no hay ventas.</p>;
  }

  return (
    <>
      {/* Celular: una tarjeta por fila */}
      <div className="space-y-2 md:hidden">
        {filas.map((fila) => (
          <Card key={fila.id}>
            <CardContent className="flex items-start justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="truncate font-medium">{fila.cliente}</p>
                <p className="text-sm text-muted-foreground">
                  {fila.codigo} · {fila.total}
                </p>
              </div>
              <Badge variant="secondary">{fila.estado}</Badge>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Computador: tabla */}
      <div className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Código</TableHead>
              <TableHead>Cliente</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead>Estado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filas.map((fila) => (
              <TableRow key={fila.id}>
                <TableCell>{fila.codigo}</TableCell>
                <TableCell>{fila.cliente}</TableCell>
                <TableCell className="text-right">{fila.total}</TableCell>
                <TableCell>
                  <Badge variant="secondary">{fila.estado}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
```

## 6. Estados con `Badge`

Todo estado (pagada, pendiente, anulada…) es un `Badge`, nunca texto suelto de color. Variantes que existen:
`default`, `secondary`, `destructive`, `outline`.

```tsx
import { Badge } from "@/components/ui/badge";

const VARIANTE_ESTADO = {
  PAGADA: "default",
  PENDIENTE: "secondary",
  ANULADA: "destructive",
  BORRADOR: "outline",
} as const;

const TEXTO_ESTADO: Record<keyof typeof VARIANTE_ESTADO, string> = {
  PAGADA: "Pagada",
  PENDIENTE: "Pendiente",
  ANULADA: "Anulada",
  BORRADOR: "Borrador",
};

export function EstadoBadge({ estado }: { estado: keyof typeof VARIANTE_ESTADO }) {
  return <Badge variant={VARIANTE_ESTADO[estado]}>{TEXTO_ESTADO[estado]}</Badge>;
}
```

## 7. `Skeleton` mientras carga

Cada página que carga datos tiene su `loading.tsx` al lado del `page.tsx`, con la misma forma de la pantalla
(nada de pantallas en blanco ni «Cargando…» suelto). Ejemplo real: `src/app/(workspace)/admin/balances/loading.tsx`.

```tsx
// src/app/(workspace)/admin/<modulo>/loading.tsx
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <section className="w-full space-y-3">
      <Skeleton className="h-6 w-40" />
      {Array.from({ length: 4 }).map((_, i) => (
        <Card key={i}>
          <CardContent className="flex items-center justify-between gap-3 p-4">
            <div className="space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-24" />
            </div>
            <Skeleton className="h-5 w-16 rounded-full" />
          </CardContent>
        </Card>
      ))}
    </section>
  );
}
```

## 8. Aviso (Toast) para confirmar

Al guardar, borrar o fallar, un aviso corto con `toast` de **`react-toastify`** (el `ToastContainer` ya está en
`src/components/providers.tsx`; no se agrega otro). Éxito en 2 a 4 palabras; error que diga qué hacer.

```tsx
"use client";

import { useTransition } from "react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";

export function BotonGuardar({ guardar }: { guardar: () => Promise<{ ok: boolean; error?: string }> }) {
  const [pendiente, startTransition] = useTransition();

  return (
    <Button
      className="h-11 w-full md:w-auto"
      disabled={pendiente}
      onClick={() =>
        startTransition(async () => {
          const res = await guardar();
          if (res.ok) toast.success("Guardado");
          else toast.error(res.error ?? "No se pudo guardar. Intenta de nuevo.");
        })
      }
    >
      {pendiente ? "Guardando…" : "Guardar"}
    </Button>
  );
}
```

## 9. Formularios y filtros

- Formulario en **una columna** en el celular (`grid gap-4 md:grid-cols-2`), campos a todo el ancho y
  etiqueta arriba de cada campo.
- Filtros y menús largos van en un `Sheet` (panel que sale de abajo en el celular), no en una fila de
  10 controles.

```tsx
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

export function Filtros() {
  const [abierto, setAbierto] = useState(false);

  return (
    <>
      <Button variant="outline" className="h-11" onClick={() => setAbierto(true)}>
        Filtros
      </Button>
      <Sheet open={abierto} onOpenChange={setAbierto}>
        <SheetContent side="bottom">
          <SheetHeader>
            <SheetTitle>Filtros</SheetTitle>
          </SheetHeader>
          <div className="grid gap-4 px-4 md:grid-cols-2">
            <label className="grid gap-1 text-sm">
              Cliente
              <Input placeholder="Nombre o teléfono" />
            </label>
          </div>
          <SheetFooter>
            <Button className="h-11 w-full" onClick={() => setAbierto(false)}>
              Aplicar
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </>
  );
}
```

---

## Antes de entregar

- [ ] A **375 px** no hay que mover la pantalla de lado.
- [ ] El **botón principal** se ve sin buscarlo y mide al menos 44 px de alto.
- [ ] **Cero texto explicativo**: solo título, botones, interruptores y campos con etiqueta corta (si hay, se rechaza).
- [ ] Hay `Skeleton` mientras carga, `Badge` en los estados y `toast` al confirmar.
- [ ] Listas: tarjetas en el celular, tabla en el computador.
- [ ] No se agregó ninguna librería nueva.
- [ ] Va la **captura a 375 px** en el resultado de la tarjeta (no se guarda en el repo).
