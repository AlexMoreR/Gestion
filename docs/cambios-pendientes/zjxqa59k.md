## Reglas de negocio

- `corregir_costo_de_compra`: en «Editar orden» de una venta no cancelada, **Corregir costo de compra** (solo ADMIN) cambia el costo por unidad (`purchaseCost`) de un producto de fabricación ya confirmado y el MISMO cargo de esa línea a la proveedora (nunca crea otro); los pagos y abonos no se tocan. Pide motivo (mínimo 3 letras) y muestra antes y después (costo, cargo, deuda con la proveedora en la orden, cambio de la ganancia). Se niega si lo pagado a esa proveedora en la orden supera lo que quedaría cargado, si la línea no tiene exactamente un cargo de compra, si es pieza de combo o de stock. Con la orden entregada también se puede: mueve la ganancia del mes en que cuenta la venta. Deja nota en la orden y bitácora. Reglas en `src/lib/order-item-cost-fix.ts`.

## Riesgos de operación

- `fabricar_precarga_costo_de_la_preferida`: al dar **Fabricar**, el costo se precarga con el `supplierCost` de la primera proveedora de la ficha (la preferida) o el `baseCost`, aunque se elija otra proveedora en el cuadro. Si la ficha tiene un costo viejo, el costo de compra sale mal (caso ORD-00114: 370.000 en vez de 340.000). Hay que revisar el costo antes de confirmar y mantener al día el costo de cada proveedora en la ficha del producto.
