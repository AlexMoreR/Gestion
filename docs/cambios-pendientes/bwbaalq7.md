## Pantallas

- `pagar_guias`: `/admin/despachos/pagar-guias` (pestaña «Pagar guías» de Operaciones): se elige la transportadora, se marcan varias guías sin costo de envío (de distintas órdenes), se pone el valor de cada una, el total pagado, una sola cuenta y un solo comprobante.

## Reglas de negocio

- `pago_varias_guias`: un pago por lote crea UN solo pago (`SupplierLedgerEntry` PAYMENT, sin orden) por el total transferido, que es lo único que resta del saldo de la cuenta; cada guía recibe exactamente su valor como cargo a la transportadora, `ShippingCost` en su venta (enlazado a ese pago), tramo y flete del despacho. Si el total no da igual a la suma de las guías, la diferencia no se reparte: queda como «Ajuste por revisar» en la nota del pago y en el saldo de la transportadora (decisión de Alexander, 8-dic-2026). Solo entran envíos sin costo registrado y de esa transportadora (o sin transportadora puesta). Lógica en `src/lib/dispatch-batch-payment.ts` y `adminPayDispatchesBatchAction`.

## Riesgos de operación

- `deshacer_guia_del_lote`: «Deshacer despacho» de una guía pagada por lote anula su flete y su cargo, pero no el pago único (las demás guías siguen pagadas): la transportadora queda con saldo a favor por ese valor y hay que revisarlo en Proveedores.
