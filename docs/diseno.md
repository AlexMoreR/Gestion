# Guía de diseño de Gestión

Guía de las pantallas de Gestión: el panel `/admin` y las páginas públicas de magilus.com. Alexander y las asesoras
usan Gestión desde el celular.

## Las cinco reglas fijas

Reglas de Alexander (13-dic-2026). Están escritas **una sola vez**, aquí, con el mismo texto en `docs/diseno.md` de
Gestión y de AgenteLite. Las leen el constructor, el revisor de diseño y el de experiencia de la fábrica, y los revisores
del Coordinador. Aplican a **toda pantalla nueva o cambiada**.

1. **Primero el celular.** Se diseña y se revisa a **390 px** de ancho y después en computador (**1280 px**). Sin prefijo
   = celular; `sm:`, `md:`, `lg:` agrandan. Nada se mueve de lado ni se corta (`truncate` o `break-words` en nombres
   largos). Botones de al menos 44 px de alto. Una columna en el celular; más columnas desde `md:`.
2. **Solo lo que ya existe.** Componentes shadcn que ya están en `src/components/ui/` y Tailwind con los colores del
   tema (`bg-card`, `text-muted-foreground`, `bg-primary`, `text-destructive`…). Sin librerías nuevas, sin CSS suelto, sin
   estilos en línea y sin colores escritos a mano.
3. **Cero texto explicativo.** Solo título, botones, interruptores y los campos necesarios con etiqueta corta.
   - **Pantalla con texto explicativo = diseño RECHAZADO.** Cuenta como explicativo: párrafos, descripciones, subtítulos
     que explican, textos de ayuda bajo un título, campo o interruptor (de una línea también), y avisos que cuentan cómo
     funciona algo.
   - **Sí se queda:** título (1 a 4 palabras), botones con verbo, interruptores, campos con etiqueta corta, los **datos**
     (nombres, cifras, estados, fechas, el texto del mensaje que se enviará a una clienta) y los errores cortos de validación.
   - Estado vacío: máximo 3 o 4 palabras («Aún no hay datos»).
   - Si algo necesita explicación, se rediseña la pantalla o se quita; no se explica en pantalla.
   - Es una regla de las pantallas de la aplicación. **No** aplica al contenido público para Google de magilus.com (guías,
     fichas, bloques SEO, preguntas frecuentes).
   - Español sencillo, sin siglas internas que la asesora no conoce.
4. **Un solo botón principal por pantalla** (variante `default`). Lo demás es `outline`, `ghost` o va en el menú `⋯`
   (`dropdown-menu`).
5. **Abrir la pantalla de verdad antes de aprobar.** Con captura a 390 y a 1280 px y comprobación de que no hay scroll
   horizontal ni texto cortado. Si la pantalla pide sesión o base de datos: la app local, o una maqueta con **datos
   inventados** y el **mismo componente real**; nunca datos de clientes reales ni contraseñas reales. La maqueta no se
   deja en el repo. Si no se puede abrir, no se aprueba.

**Quién revisa.** Dos revisores separados, **diseño** y **experiencia**, contestan APRUEBA o DEVUELVE con motivos.
Antes de cada revisión leen «Decisiones de Magilus» del cerebro; si no pueden leerlas, no aprueban. Un DEVUELVE vuelve al
constructor (mismo PR), corrige y se revisa otra vez. Sin los dos APRUEBA no se une; tras tres devoluciones pasa a
«Necesita humano» con el motivo.

---

## Cómo se hace: botón principal, abajo y fácil de tocar

- En el celular el botón principal va **fijo abajo**, a todo el ancho y con **al menos 44 px de alto** (`h-11`), al alcance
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

## Listas: tarjetas en el celular, tabla en el computador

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

## Estados con `Badge`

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

## `Skeleton` mientras carga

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

## Aviso (Toast) para confirmar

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

## Formularios y filtros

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

- [ ] A **390 px** no hay que mover la pantalla de lado y nada se corta.
- [ ] Un **solo botón principal**, visible sin buscarlo y de al menos 44 px de alto.
- [ ] **Cero texto explicativo** en la pantalla de la aplicación (si hay, se rechaza).
- [ ] Hay `Skeleton` mientras carga, `Badge` en los estados y `toast` al confirmar.
- [ ] Listas: tarjetas en el celular, tabla en el computador.
- [ ] Ninguna librería nueva, ningún CSS suelto.
- [ ] La pantalla se abrió de verdad y se midió a **390 y 1280 px** (captura y comprobación automática; sin guardar la maqueta en el repo).
