"use client";

import * as React from "react";
import {
  type ColumnDef,
  type SortingState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { pickMobileCardColumns, type MobileCardConfig } from "@/lib/data-table-mobile-card";
import { stripCodeZeros } from "@/lib/code-display";
import { cn } from "@/lib/utils";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export type DataTableProps<TData> = {
  data: TData[];
  columns: ColumnDef<TData, unknown>[];
  /** Titulo opcional mostrado a la izquierda de la barra de controles. */
  title?: string;
  description?: string;
  /** Muestra el buscador global. Por defecto true. */
  searchable?: boolean;
  searchPlaceholder?: string;
  /** Valor inicial del buscador global. */
  initialSearch?: string;
  /** Notifica cambios en el texto del buscador global (para filtros externos). */
  onSearchChange?: (value: string) => void;
  emptyMessage: string;
  pageSize?: number;
  /** Activa el paginado. Por defecto true. */
  paginate?: boolean;
  /** Nodo extra junto al buscador (filtros, botones, etc.). */
  toolbar?: React.ReactNode;
  /** Si es true, el buscador se muestra antes de la toolbar. Por defecto false. */
  searchFirst?: boolean;
  /** Si es true, la barra ocupa todo el ancho y el buscador se estira al espacio que sobre. */
  searchGrow?: boolean;
  onRowClick?: (row: TData) => void;
  /** Clase extra por fila (p. ej. resaltar las atrasadas). */
  getRowClassName?: (row: TData) => string | undefined;
  /** Clase de ancho minimo de la tabla (scroll horizontal). */
  minWidth?: string;
  /** Si se entrega, en movil se ocultan las filas y se renderiza esta tarjeta por fila. */
  renderMobileCard?: (row: TData) => React.ReactNode;
  /**
   * Sin renderMobileCard, en movil cada fila sale como tarjeta automatica: esto elige sus
   * columnas (titulo, etiqueta, datos y menu). Sin esto, las primeras columnas visibles.
   */
  mobileCard?: MobileCardConfig;
  initialSorting?: SortingState;
  /** Muestra una fila de totales (usa el `footer` definido en cada columna). */
  showFooter?: boolean;
  /**
   * Si se entrega, habilita un filtro de rango de fechas (Desde/Hasta) sobre la
   * fecha que retorne esta función. Acepta "yyyy-MM-dd" o un ISO completo.
   */
  getRowDate?: (row: TData) => string | null | undefined;
  /** Valor inicial del rango de fechas "yyyy-MM-dd". */
  initialDateFrom?: string;
  initialDateTo?: string;
};

// Acepta "yyyy-MM-dd" directo o un ISO (UTC) y lo lleva al día en la zona local.
function toLocalDay(value: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function DataTable<TData>({
  data,
  columns,
  title,
  description,
  searchable = true,
  searchPlaceholder = "Buscar",
  initialSearch = "",
  onSearchChange,
  emptyMessage,
  pageSize = 10,
  paginate = true,
  toolbar,
  searchFirst = false,
  searchGrow = false,
  onRowClick,
  getRowClassName,
  minWidth = "min-w-[760px]",
  renderMobileCard,
  mobileCard,
  initialSorting = [],
  showFooter = false,
  getRowDate,
  initialDateFrom = "",
  initialDateTo = "",
}: DataTableProps<TData>) {
  const [sorting, setSorting] = React.useState<SortingState>(initialSorting);
  const [globalFilter, setGlobalFilter] = React.useState(initialSearch);
  const [pagination, setPagination] = React.useState({ pageIndex: 0, pageSize });
  const [dateFrom, setDateFrom] = React.useState(initialDateFrom);
  const [dateTo, setDateTo] = React.useState(initialDateTo);
  // La letra se ve al instante; filtrar la tabla va justo detrás sin trabar el teclado.
  const deferredFilter = React.useDeferredValue(globalFilter);

  // Notifica el texto de busqueda hacia afuera para que el contenedor pueda, por
  // ejemplo, ignorar sus filtros propios (mes/estado) mientras hay una busqueda.
  React.useEffect(() => {
    onSearchChange?.(deferredFilter);
  }, [deferredFilter, onSearchChange]);

  const dateFiltered = React.useMemo(() => {
    if (!getRowDate || (!dateFrom && !dateTo)) {
      return data;
    }
    return data.filter((row) => {
      const raw = getRowDate(row);
      if (!raw) {
        return false;
      }
      const day = toLocalDay(raw);
      if (dateFrom && day < dateFrom) {
        return false;
      }
      if (dateTo && day > dateTo) {
        return false;
      }
      return true;
    });
  }, [data, getRowDate, dateFrom, dateTo]);

  const table = useReactTable({
    data: dateFiltered,
    columns,
    state: { sorting, globalFilter: deferredFilter, pagination },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    onPaginationChange: setPagination,
    globalFilterFn: (row, _columnId, filterValue) => {
      const raw = String(filterValue ?? "").trim();
      if (!raw) {
        return true;
      }
      const query = raw.toLowerCase();
      // "SAL-81" encuentra "SAL-00081" y al revés (solo para buscar; el orden no cambia).
      const shortQuery = stripCodeZeros(raw).toLowerCase();

      return row.getAllCells().some((cell) => {
        const value = String(cell.getValue() ?? "");
        const lower = value.toLowerCase();
        return lower.includes(query) || stripCodeZeros(value).toLowerCase().includes(shortQuery);
      });
    },
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    ...(paginate ? { getPaginationRowModel: getPaginationRowModel() } : {}),
  });

  const rows = table.getRowModel().rows;
  const hasDateFilter = Boolean(getRowDate);
  const hasHeaderBar = Boolean(title) || searchable || Boolean(toolbar) || hasDateFilter;

  // Tarjeta automática del celular: qué columnas van en cada parte.
  const visibleColumns = table.getVisibleLeafColumns();
  const cardColumns = pickMobileCardColumns(
    visibleColumns.map((column) => column.id),
    mobileCard,
  );
  const columnLabel = (id: string) => {
    const header = visibleColumns.find((column) => column.id === id)?.columnDef.header;
    return typeof header === "string" ? header : "";
  };

  const resetDateRange = () => {
    setDateFrom("");
    setDateTo("");
    setPagination((current) => ({ ...current, pageIndex: 0 }));
  };

  return (
    <div className="space-y-3">
      {hasHeaderBar ? (
        <div className="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between">
          {title ? (
            <div className="space-y-1">
              <h2 className="text-sm font-semibold tracking-tight text-foreground">{title}</h2>
              {description ? <p className="text-xs text-muted-foreground">{description}</p> : null}
            </div>
          ) : null}
          <div
            className={
              searchGrow
                ? "flex w-full flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center"
                : "flex w-full flex-col gap-2 sm:flex-row sm:items-center lg:w-auto lg:justify-end"
            }
          >
            {searchFirst ? null : toolbar}
            {searchable ? (
              <div className={searchGrow ? "relative w-full sm:w-auto sm:min-w-64 sm:flex-1" : "relative w-full sm:max-w-sm"}>
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={globalFilter}
                  onChange={(event) => {
                    setGlobalFilter(event.target.value);
                    setPagination((current) => ({ ...current, pageIndex: 0 }));
                  }}
                  placeholder={searchPlaceholder}
                  className="h-9 pl-9 pr-9"
                />
                {globalFilter ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    className="absolute right-1 top-1/2 -translate-y-1/2"
                    onClick={() => setGlobalFilter("")}
                    aria-label="Limpiar busqueda"
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                ) : null}
              </div>
            ) : null}
            {searchFirst ? toolbar : null}
            {hasDateFilter ? (
              <div className="flex w-full items-center gap-1.5 sm:w-auto">
                <DateRangePicker
                  from={dateFrom}
                  to={dateTo}
                  onChange={(range) => {
                    setDateFrom(range.from);
                    setDateTo(range.to);
                    setPagination((current) => ({ ...current, pageIndex: 0 }));
                  }}
                  aria-label="Rango de fechas"
                  className="w-full min-w-0 flex-1 sm:w-64 sm:flex-none"
                  placeholder="Rango de fechas"
                />
                {dateFrom || dateTo ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={resetDateRange}
                    aria-label="Limpiar fechas"
                    title="Limpiar fechas"
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Computador (md+): la tabla de siempre. En el celular van tarjetas. */}
      <div className="hidden overflow-hidden rounded-xl border border-border bg-card md:block">
        <Table className={minWidth}>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="bg-muted/40 hover:bg-muted/40">
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder ? null : header.column.getCanSort() ? (
                      <Button
                        type="button"
                        variant="ghost"
                        className="h-auto gap-1 px-0 py-0 text-xs font-medium text-muted-foreground hover:bg-transparent hover:text-foreground"
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {{
                          asc: <ArrowUp className="h-3.5 w-3.5" />,
                          desc: <ArrowDown className="h-3.5 w-3.5" />,
                        }[header.column.getIsSorted() as string] ?? (
                          <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground" />
                        )}
                      </Button>
                    ) : (
                      flexRender(header.column.columnDef.header, header.getContext())
                    )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="py-10 text-center text-sm text-muted-foreground">
                  {emptyMessage}
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow
                  key={row.id}
                  onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                  className={cn(onRowClick && "cursor-pointer", getRowClassName?.(row.original)) || undefined}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id} className="py-1.5">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
          {showFooter && rows.length > 0 ? (
            <tfoot>
              {table.getFooterGroups().map((footerGroup) => (
                <TableRow key={footerGroup.id} className="border-t-2 border-border bg-muted/50 font-semibold hover:bg-muted/50">
                  {footerGroup.headers.map((header) => (
                    <TableCell key={header.id} className="py-2.5">
                      {header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.footer, header.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </tfoot>
          ) : null}
        </Table>
      </div>

      <div className="space-y-2 md:hidden">
        {rows.length === 0 ? (
          <div className="rounded-xl border border-border bg-card px-3 py-6 text-center text-sm text-muted-foreground">
            {emptyMessage}
          </div>
        ) : renderMobileCard ? (
          rows.map((row) => <React.Fragment key={row.id}>{renderMobileCard(row.original)}</React.Fragment>)
        ) : (
          rows.map((row) => {
            const cellOf = (id: string | null) => {
              const cell = id ? row.getVisibleCells().find((item) => item.column.id === id) : undefined;
              return cell ? flexRender(cell.column.columnDef.cell, cell.getContext()) : null;
            };
            return (
              <Card
                key={row.id}
                size="sm"
                onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                className={cn(onRowClick && "cursor-pointer", getRowClassName?.(row.original))}
              >
                <CardContent className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 break-words font-medium">{cellOf(cardColumns.title)}</div>
                    {cardColumns.badge ? <div className="shrink-0">{cellOf(cardColumns.badge)}</div> : null}
                  </div>
                  {cardColumns.fields.length > 0 ? (
                    <dl className="grid gap-1.5">
                      {cardColumns.fields.map((id) => (
                        <div key={id} className="flex min-w-0 items-baseline justify-between gap-3">
                          <dt className="shrink-0 text-xs text-muted-foreground">{columnLabel(id)}</dt>
                          <dd className="min-w-0 break-words text-right">{cellOf(id)}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : null}
                  {cardColumns.menu ? (
                    // El menú no abre la fila al tocarlo.
                    <div className="flex justify-end" onClick={(event) => event.stopPropagation()}>
                      {cellOf(cardColumns.menu)}
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            );
          })
        )}
        {showFooter && rows.length > 0 && !renderMobileCard ? (
          <Card size="sm" className="bg-muted/50">
            <CardContent className="space-y-1.5">
              <p className="font-semibold">Totales</p>
              {table.getFooterGroups()[0]?.headers
                .filter((header) => !header.isPlaceholder && header.column.columnDef.footer)
                .map((header) => (
                  <div key={header.id} className="flex min-w-0 items-baseline justify-between gap-3">
                    <span className="shrink-0 text-xs text-muted-foreground">{columnLabel(header.column.id)}</span>
                    <span className="min-w-0 break-words text-right font-semibold">
                      {flexRender(header.column.columnDef.footer, header.getContext())}
                    </span>
                  </div>
                ))}
            </CardContent>
          </Card>
        ) : null}
      </div>

      {paginate ? (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            Mostrando {rows.length === 0 ? 0 : table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1}
            -
            {Math.min(
              (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize,
              table.getFilteredRowModel().rows.length,
            )}{" "}
            de {table.getFilteredRowModel().rows.length}
          </p>
          <div className="flex items-center gap-2 self-end sm:self-auto">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              Anterior
            </Button>
            <span className="text-xs text-muted-foreground">
              Página {table.getState().pagination.pageIndex + 1} de {table.getPageCount() || 1}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              Siguiente
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
