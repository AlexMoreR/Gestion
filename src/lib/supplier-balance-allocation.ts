// Balance público de la proveedora (/proveedores/[token]): cómo se reparte un abono hecho «al pedido» (con orden, sin
// producto) entre los productos de esa orden. Cada producto que el abono cubre completo queda Pagado; lo que sobra
// queda como abono parcial en el primer producto que sigue sin pagar, para que el saldo pendiente sea el real.

export type ProductoDeOrden = { id: string; monto: number; pagado: boolean };

export function repartirAbono(
  productos: ProductoDeOrden[],
  abono: number,
): { pagados: Set<string>; parcial: { id: string; monto: number } | null } {
  const pagados = new Set<string>();
  let resto = abono;
  if (resto <= 0) return { pagados, parcial: null };
  for (const p of productos) {
    if (p.pagado) continue;
    if (p.monto > 0 && resto >= p.monto - 0.5) {
      pagados.add(p.id);
      resto -= p.monto;
    }
  }
  const siguiente = productos.find((p) => !p.pagado && !pagados.has(p.id) && p.monto > 0);
  const monto = Math.round(Math.min(resto, siguiente?.monto ?? 0) * 100) / 100;
  return { pagados, parcial: siguiente && monto > 0.5 ? { id: siguiente.id, monto } : null };
}
