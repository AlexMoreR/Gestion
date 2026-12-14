# Gestión (Magilus)

Documento de referencia del proyecto, pensado para que otro agente (o desarrollador) entienda la
aplicación **sin leer el código**. Última revisión del contenido: septiembre de 2026.

---

## 1. Qué es esta aplicación

**Gestión** es la plataforma web de **Magilus**, un negocio colombiano (con sede en Cali y punto de
fábrica en Bogotá) que **fabrica y vende mobiliario profesional para peluquería, barbería y estética**
(sillas, camillas, lavacabezas, tocadores, poltronas de spa, butacos, combos, etc.).

Es una sola aplicación **Next.js** que cumple dos papeles:

1. **Tienda pública** (`magilus.com`): catálogo, fichas de producto, cotización por WhatsApp, lista de
   precios al por mayor, página de cobertura de envío gratis y páginas legales.
2. **Panel de administración interno** (`/admin/...`): todo el back-office del negocio — catálogo,
   inventario, clientes, cotizaciones, ventas, órdenes, producción, despachos, proveedores, balances
   (rentabilidad), gastos y transporte.

El dinero está en **pesos colombianos (COP)** y la app trabaja en zona horaria **America/Bogota**.

---

## 2. Qué maneja (módulos del panel)

Cada módulo del admin vive en `/admin/<slug>` y su acceso se controla por rol (ver sección 4). Los
módulos y para qué sirven:

| Módulo | Ruta | Para qué sirve |
|---|---|---|
| **Productos** | `/admin/productos` | Catálogo: crear/editar productos, precios, costos, combos, imágenes, ocultar de la tienda. **Fichas técnicas**: `ProductImage.tipo` = `"foto"` (galería, portada, Traer de Drive, `/api/catalogo`) o `"ficha"` (sección "Ficha técnica" en el admin y en "Medidas y detalles" de la tienda; nunca como foto). Carga en lote en `/admin/productos/fichas` (CSV + imágenes `<driveFileId>.jpg`); simulación local con `npm run fichas:importar`. Lógica en `src/lib/product-fichas.ts`. **Máscaras de color** (nov-2026): en `/admin/productos/[productId]/mascaras` se pinta sobre la portada la zona de cada parte de color (PNG blanco y negro en `ParteColor.mascaraUrl`, `guardarMascaraParteAction`); `recolorear` (`src/lib/recolor-image.server.ts`) pinta la portada con los colores y la guarda en `public/uploads/vista-color/<hash>.webp` (prueba local `npm run vista-color:prueba`). Color exacto de cada acabado en `ParteColor.acabadosHex` (sin valor, el de fábrica `ACABADOS_HEX_DEFECTO`). La cotización guarda la imagen en el meta `imagenColoresUrl` de cada línea con partes (`imagenDeColores`/`imagenesDeLineas` en `src/lib/vista-color.server.ts`, vista previa `previsualizarColoresAction`); se ve en el link/PDF y en `/fabricacion`, y «Cambiar color» por parte la rehace. IA de respaldo apagada (`src/lib/recolor-ia.server.ts`, `RECOLOR_IA_KEY`). **Fotos por color del combo camilla** (nov-2026, migración `20261120120000_combo_foto_color`, solo aditiva): en `/admin/productos/[productId]/fotos-color` (enlace «Fotos por color», solo CMB005/CAV-16) una foto por variante en `ComboFotoColor` (`@@unique([productId, claveColor])`); `claveColorCombo` arma la clave con el color de cada parte (`estructura=blanca|tapizado=negro`) o el color único (`color=palo de rosa`) y `fotoExactaDelColor` solo devuelve la foto si la clave es idéntica (`src/lib/combo-foto-color.ts`; acciones en `combo-foto-color-actions.ts`). Aún no se usa en la OF. **Combos sin piezas**: `npm run combos:sin-piezas` lista los que parecen combo y no tienen piezas (`faltanPiezasCombo`); `--aplicar --tarjeta T-xxx` define CMB001 = diván CAV002 + silla auxiliar (sin escalera). Los demás se definen en otra tarjeta con el dato del dueño. |
| **Categorías** | `/admin/categorias` | Categorías del catálogo (con SEO y logo). |
| **Proveedores** | `/admin/proveedores` | Fabricantes y transportadoras; cuenta corriente (cargos/abonos) por proveedor. |
| **Inventario** | `/admin/inventario` | Stock por producto, movimientos (entradas/salidas/ajustes) y **compras directas** a proveedor. **Compra por lote** (nov-2026): en Registrar compra, "Pendientes por fabricar" por línea; la deuda con la proveedora se carga completa pero al inventario solo entra lo fabricado. Las unidades se manejan en **`/admin/inventario/lotes`** (enlace "Lotes"): Pasar a fabricar (color), Llegó (ubicación; suma 1 al stock, sin deuda nueva), Cambiar ubicación, Editar color y Salió en venta (manual). Acciones en `src/app/actions/purchase-lot-actions.ts`; reglas en `src/modules/inventory/domain/purchase-lot.ts`. Corrección puntual de las ventas ORD-00119, ORD-00121 y ORD-00124 (combos del lote ORD-00116 que salieron de piezas viejas de la ORD-00099/ORD-00092): `npm run stock:combos-116` (simula; `--aplicar --tarjeta T-xxx` escribe, en producción solo con el sí del dueño): marca la unidad del lote como vendida, devuelve las piezas viejas al inventario y deja el costo de la ORD-00116. También la ORD-00124 (SAL-00114, Sandra García, burdeos corsso): costo 630.000 (580.000 + 50.000 del corsso sobre el diván, en lugar del costo de adicionales de sus notas) y un cargo CHARGE de 50.000 a la proveedora en la ORD-00116 («Adicional: material burdeos corsso, combo de Sandra García», una sola vez por nota; `planearCargo`). Caso ORD-00127 (SAL-00116, Alejandra Erazo): `npm run stock:ord-127` (simula; `--aplicar --tarjeta T-xxx` escribe, en producción solo con el sí del dueño) cambia CMB001 por el diván y la silla del lote ORD-00116 con el mismo precio total, costo 580.000 repartido (`planearOrden127`), saca las dos piezas del inventario, deja sus líneas cubiertas (la confirmación por Stock las salta y no pisa el costo) y marca VENDIDA una unidad del lote; sin cargo nuevo a Laura. La escalera ACV002 sale del stock normal al confirmar. |
| **Clientes** | `/admin/clientes` | Directorio de clientes (se crean al cotizar). |
| **Cotizaciones** | `/admin/cotizaciones` | Crear/editar cotizaciones (código `COT-...`), enlace público para compartir. **Color de la carta del CRM** (nov-2026): el editor lista los colores de `GET /api/gestion/carta-de-colores` del CRM (`CRM_CARTA_COLORES_URL`; llave `CRM_API_KEY` → `CATALOGO_API_KEY` → `MCP_API_KEY`; memoria 5 min y última copia en `AppSetting.cartaColoresCrm`) agrupados por material; el ítem guarda en sus notas `color` (nombre), `colorCodigo`, `colorMaterial` y `colorFotoUrl` como texto; queda **Escribir otro color** a mano. La OF muestra la muestra. Lógica en `src/lib/carta-colores-crm.ts` (+ `.server.ts`). **Editar con venta** (nov-2026, sin migración): quien la creó o el admin quita, cambia o agrega productos desde el editor; lo quitado o cambiado se cancela en la orden como «Cancelar producto» y lo nuevo se agrega, en una transacción (`cambiosDeLineas` en `quote-lines.ts`, `faltaEnEdicion`, `editarLineasDeVenta` en `sale-item-swap.server.ts`), sin tocar abonos; luego la lista ofrece **Enviar a la clienta por WhatsApp** (`src/lib/quote-update-message.ts`, a mano). |
| **Ventas** | `/admin/ventas` | Ventas (código `SAL-...`): abonos/pagos, comprobante/factura, estado de pago. |
| **Órdenes** | `/admin/ordenes` | Órdenes de **venta** (cumplimiento al cliente) y de **compra** (a proveedor). Trazabilidad de estados. **Cambiar color** (nov-2026): en una venta no cancelada cambia solo el color de un producto (cotización + orden; un combo, todas sus piezas) con motivo; deja nota en la orden y bitácora, sin tocar dinero (`adminChangeSaleItemColorAction`, reglas en `src/lib/color-change.ts`). Si el producto está en una OF, crea un `AvisoColorOF` (migración `20261111120000_aviso_color_of`, solo aditiva; `ofsConCambioDeColor`): la tarjeta de la OF en la pestaña Fabricación queda en ámbar con **Avisar cambio de color por WhatsApp** (a mano, `mensajeCambioColorOF`) y `/fabricacion/<token>` lo muestra arriba hasta que la proveedora toca **Ya lo vi** (`markColorNoticeSeenAction`, pública, solo con el enlace). Solo sale por WhatsApp sin tocar nada si la OF del combo ya se le había mandado (ver «Aviso por WhatsApp del cambio…» abajo). **Fechas estimadas** (nov-2026): `Dispatch.estimatedDeliveryAt` (fecha y hora estimada de entrega) y `ManufacturingOrder.estimatedDeliveryAt`/`receivedAt` (estimada y real de la OF); chips de estado en la lista y el detalle, y en `/admin` la tarjeta «Seguimiento de entregas y fabricaciones» (contadores, pendientes y cumplimiento por proveedor en 90 días, solo con permiso `orders`). Regla en `src/lib/delivery-tracking.ts` (`estadoDeEntrega`, `seguimientoDeOrden`, `resumirSeguimiento`, `cumplimientoPorProveedor`); carga en `delivery-tracking.server.ts`. **Devoluciones** (nov-2026, Fase 1): se registran, editan, anulan y cierran en el detalle (`src/app/actions/order-return-actions.ts`); la vista **`/admin/ordenes/devoluciones`** (botón «Devueltas (N)» de la lista; filtros mes/abiertas/motivo/producto/proveedora/transportadora, resumen y CSV en `/export`) lista las sin anular y los despachos RETURNED sin registro («Devuelta – falta registrar»). Reglas puras en `src/lib/order-return.ts` (`filtrarDevoluciones`, `resumenDevoluciones`, `devolucionesCsv`), carga en `order-returns-report.server.ts`. La lista y Claude (`buscar_pedido`, `pedidos_abiertos`) muestran el mismo estado que el detalle. Nada de esto toca dinero ni stock: lo prueba `tests/db/devoluciones-sin-plata.db.test.ts`. **Cancelar / agregar productos de una venta** (nov-2026, sin migración): «Cancelar producto» en Editar orden (`adminCancelSaleItemAction`; un combo, todas sus piezas vía `linesToRecolor`) copia la línea de la cotización y de la orden a `RegistroAnulado` (tablas `QuoteItem`/`OrderItem`), deshace lo confirmado (stock vuelve; fabricación anula producción y cargo), baja el total de cotización, venta y orden y avisa en la OF (`AvisoColorOF` con `colorNuevo = AVISO_PRODUCTO_CANCELADO`); los abonos no se tocan (saldo a favor, `saldoAFavor`). Bloqueos en `src/lib/sale-item-cancel.ts`. Lo cancelado se lista tachado en la orden, la cotización y la factura (`canceladasDeVenta`). Agregar: el editor de cotizaciones con venta solo suma líneas nuevas (`lineasAgregadas`) y `agregarLineasAVenta` (`src/lib/sale-add-lines.server.ts`) las crea en la cotización y la orden y sube los totales. **Cambiar producto** (nov-2026): en Editar orden (y en el menú de la venta) abre la cotización en modo cambio (`?cambiar=<orderItemId>`); al guardar, en UNA transacción, reactiva la orden si se marcó, agrega el nuevo, cancela el viejo con el motivo y recalcula total y saldo, sin tocar abonos (`cambiarProductoDeVenta` en `src/lib/sale-item-swap.server.ts`, donde viven también `cancelarProductoTx` y `reactivarOrdenTx`; regla `faltaEnCambio`; prueba `tests/db/cambiar-producto.db.test.ts`). «Cancelar producto» muestra antes el **antes y después** (total, saldo, deuda con la proveedora, inventario; `previsualizarCancelacion` corre la misma `cancelarProductoTx` en una transacción y la deshace) y en un combo deja cancelar **solo una pieza** (`soloPieza`: la línea del combo baja el precio de la pieza en la orden y la copia en Anulados no borra la línea). **Fabricación ↔ Stock ya confirmado** (nov-2026, T-846, sin migración): en Editar orden, «Pasar a stock» / «Pasar a fabricación» con vista previa (deuda, inventario, costo de la venta); a stock anula el cargo a la proveedora (Anulados) y saca del inventario con el costo de la compra elegida; a fabricación devuelve al inventario y crea cargo, producción y OF. No toca venta, abonos, entrega ni despacho. Lógica en `src/lib/order-item-mode-change(.server).ts`. También está en la pestaña **Fabricación** del detalle (⋯ de la OF o de cada producto → «Cambiar a: salió del inventario»; solo ADMIN); el camino a fabricación sigue solo en Editar orden. **Aviso por WhatsApp del cambio de una OF ya enviada** (nov-2026, combo camilla parte 4, migración `20261122120000_aviso_color_of_whatsapp`, solo aditiva): si la OF del combo ya salió (`avisoProveedoraEstado` ENVIADO/PRUEBA), cada `AvisoColorOF` nuevo (cambiar color, cancelar, cambiar producto, pasar a stock) sale aparte por el CRM con `avisarCambioOFSiYaSeEnvio` (`dispararAvisosCambioOF` en `prisma-aviso-of.ts`, después de guardar; candado `AvisoColorOF.whatsappEstado`; foto del color nuevo o alerta al dueño), nunca la OF completa. Interruptor «Aviso de OF a proveedoras» en `/admin/configuracion/negocio` (`adminUpdateAvisoOFConfigAction`, `AppSetting.avisoOFConfig`). **Venta anulada a stock** (nov-2026, migración `20261128120000_venta_anulada_a_stock`, solo aditiva): en la orden de una venta anulada, tarjeta «Venta anulada: productos y devolución» (solo ADMIN): **Pasar a inventario** suma un producto de Fabricación (un combo, todas sus piezas) con `InventoryMovement.sourceOrderItemId`, sin crear ni anular cargos a la proveedora (una vez por producto); al revenderlo en Stock su costo FIFO es el `purchaseCost` de esa línea con el código de la orden anulada (`computeStockExitCost`). **Registrar devolución de dinero**: `AccountMovement` OUT con `saleId` (nunca más de lo pagado, `maxDevolucion`; se anula con motivo vía `anularConMotivo`). Reglas en `src/lib/cancelled-sale.ts`, escritura en `cancelled-sale.server.ts`, acciones en `cancelled-sale-actions.ts`; prueba `tests/db/anular-venta-a-stock.db.test.ts`. **«Agregar adicional»** (nov-2026, parte 1, sin pantalla aún, sin migración): suma un adicional con precio (ej. base cromada +50.000) a un producto de una venta ya creada; en una transacción sube línea, cotización, venta y orden (estado según lo pagado), sin tocar abonos; con costo, cargo a la proveedora confirmada; en un combo va en la **pieza que se toca** (precio, costo y cargo a SU proveedora; se marca con `orderItemId` en la lista y `adicionalesDePieza` la muestra en esa pieza y en su OF; ORD-114 caía en la camilla y era de la silla, corregida con `scripts/adicional-ord-114-silla.mjs`, T-1139); nota y bitácora (`adminAddSaleItemExtraAction`/`adminPreviewSaleItemExtraAction`, `src/lib/sale-item-extra(.server).ts`, lista `adicionales` en las notas de la línea; prueba `tests/db/agregar-adicional.db.test.ts`). **«Editar costos»** (nov-2026, sin migración, solo ADMIN; reemplazó a «Corregir costo de compra»): en Editar orden (⋯ del producto), a un producto de fabricación confirmado (también pieza de combo y entregado) le cambia el costo del producto (el MISMO cargo de la línea) y el de cada adicional de esa pieza (cambia su cargo «Adicional: …», lo crea, o lo anula con `anularConMotivo` si queda en 0; el costo guardado en el adicional también, así lo ve la OF). **Solo costos: nunca precio, venta ni pagos.** Muestra antes/después de cargo, deuda, ganancia y comisión (`cargarPieza(db, id, false)` de `stock-source-change.server.ts`); se niega si lo pagado a esa proveedora en la orden supera lo que quedaría cargado; si queda saldada marca PAID sus productos; nota y bitácora con motivo (`adminEditItemCostsAction`/`adminPreviewItemCostsAction`/`adminItemCostsStateAction`, `src/lib/order-item-cost-fix(.server).ts`; prueba `tests/db/corregir-costo-compra.db.test.ts`). ORD-114 silla (base cromada cobrada dos veces a Laura): `scripts/base-cromada-ord-114-costo-cero.mjs`. Caso ORD-00114 (CAV003 370.000 → 340.000 con Juan Carlos): `npm run costo:ord-114` (simula; `--aplicar --tarjeta T-xxx` escribe). |
| **Producción** | `/admin/produccion` | Trabajos de fabricación (production jobs) por ítem de orden. |
| **Despachos** | `/admin/despachos` | Salidas, transportadora, guía, costo de envío y entrega. **Pagar guías** (dic-2026, sin migración): `/admin/despachos/pagar-guias` paga varias guías sin costo de una transportadora con una cuenta y un comprobante: UN `SupplierLedgerEntry` PAYMENT por el total (un solo movimiento en la cuenta) y, por guía, su cargo, `ShippingCost` enlazado a ese pago, tramo y flete por el valor exacto; si el total no cuadra, la diferencia queda como «Ajuste por revisar» en la cuenta de la transportadora, sin repartir (`adminPayDispatchesBatchAction`, reglas en `src/lib/dispatch-batch-payment.ts`). |
| **Balances** | `/admin/balances` | Rentabilidad por venta, cuentas (caja/banco/wallet), movimientos y costos logístico-financieros. En la pestaña Cuentas, la tarjeta **"Aportes del dueño"**: total por mes y gastos de cada mes pagados con la cuenta OWNER (suma de gastos, no un saldo; `summarizeOwnerContributions` en `src/modules/balances/domain/owner-contributions.ts`). Los pagos de Nómina al dueño (ficha `isOwner` en Equipo) son **retiros del dueño**: la tarjeta Ganancias no los resta y la tarjeta Gastos los muestra aparte ("Nómina pagada: $X · Retiros del dueño: $Y"), igual que `listar_gastos`; el cierre de mes y `/informe` siguen restando todos los gastos. |
| **Nómina** | `/admin/comisiones/nomina` | Básico + comisiones − pagado por persona y mes; "Dinero hoy" por cuenta; registrar pago (gasto de Nómina desde una cuenta). Config en `AppSetting.payrollConfig`; módulo `src/modules/nomina`. Solo dueño/admin (permiso `commissions`). |
| **Equipo** | `/admin/equipo` | Ficha de cada trabajador (cédula, nacimiento/edad, celular, correo, dirección, contacto de emergencia, cargo, vinculación, forma de pago, ingreso, salida y motivo). Estado Activo/Retirado calculado por la fecha de salida. Tabla `TeamMember`; módulo `src/modules/equipo`. Solo dueño/admin (permiso `team`, reservado). |
| **Gastos** | `/admin/gastos` | Gastos operativos por categoría y cuenta (nómina, marketing, arriendo, servicios, herramientas, varios). También se registran hablándole a Claude (MCP `registrar_gasto`; se guarda al confirmar, la foto del soporte es opcional y no se revisa). |
| **Retroactivos** | `/admin/retroactivos` | Ventas, abonos y gastos registrados con una fecha anterior al día en que se cargaron (hora Colombia): quién, cuándo de verdad, fecha puesta, días de atraso, monto y motivo; resumen por persona; filtros mes (del registro real), persona y tipo. Tabla `RegistroRetroactivo`; módulo `src/modules/retroactivos`. También por Claude (MCP `listar_retroactivos`, solo lectura). Solo `ADMIN` con acceso a Balances. |
| **Dudas del catálogo** | `/admin/dudas` | Preguntas sobre los productos (nombre, duplicados, categoría, fotos, descripción, datos del negocio) que responden las asesoras en la página pública **`/dudas`** entrando con su **nombre + un código de 6 caracteres** (sin cuenta ni correo). El admin crea el código (se muestra una sola vez; en la BD solo el hash bcrypt), ve último uso, desactiva, ve el resumen por grupo y todas las respuestas (historial; la última es la vigente) y exporta CSV (`/admin/dudas/export`). Sesión: cookie `dudas_sesion` firmada (HMAC, 30 días, httpOnly, secure, path `/dudas`); freno de 5 códigos fallidos por IP cada 15 min (en memoria). Tablas `DudaCatalogo`, `RespuestaDuda`, `AccesoDudas` (migración `20261026120000_dudas_catalogo`, solo aditiva); módulo `src/modules/dudas`; carga inicial con `npm run dudas:importar` (simulación; `--aplicar` escribe). Solo dueño/admin (permiso `dudas`, reservado). |
| **Marketplace** | `/admin/marketplace` | Monitoreo del canal Facebook Marketplace (NETMAGI). Arriba, el gráfico «Mensajes por día» (28 días) y Cuentas (en vivo / caída, última conexión, nota por cuenta como «MDF 3» en `AppSetting.marketplaceNotasCuentas`, `adminSetMarketplaceAccountNoteAction`; las alertas y los 4 números de HOY se quitaron en dic-2026), Anuncios (uno por fila con "Ver en Facebook", ciudad, producto con enlace a su ficha, clientes atribuidos; filtros y CSV), Por ciudad y el gráfico de 30 días con la línea del 23-oct (arranque del publicador). Sección "Qué funciona" (fórmula de venta, ruta `/formula` de NETMAGI): qué fórmula de título trae más clientes, ranking de variantes, mejores categorías y productos, la ganadora y cuántos datos faltan para confirmarla; si NETMAGI aún no tiene la ruta, la sección muestra un aviso y el resto funciona. Todo lo anterior (ventas del canal, por producto, publicador) queda plegado en "Más detalle". Datos de `/gestion/estadisticas/*` de NETMAGI con `GESTION_FOTOS_KEY`; si NETMAGI aún no tiene la ruta `/anuncios` la página funciona sin esa tabla. Lógica en `src/modules/marketplace/domain/marketplace-monitor.ts`. Solo dueño/admin (permiso `marketplace`). |
| **Transporte** | `/admin/transporte` | Tipo de envío por ciudad/corregimiento (DANE): Gratis / Adicional / Se cotiza / No llegamos / Automático, y "Pendientes de revisar" (lo nuevo que manda el CRM). Caja **"Contraentrega $"** por lugar (`cashOnDeliveryShipping`, nov-2026, migración `20261109120000_envio_contraentrega`, solo aditiva): envío contraentrega del combo de camillas (`isCamillasCombo`); vacío = se cotiza, el corregimiento vacío usa el de su ciudad, no aplica en "No llegamos" (`quoteCashOnDelivery`). El cliente ve el envío gratis en `/cobertura`; el CRM consulta `/api/transporte/ubicaciones`. |
| **Configuración** | `/admin/configuracion/*` | Usuarios y roles, datos del negocio (moneda, marca, color), y control de módulos por rol. |

---

## 3. Stack técnico

- **Next.js 16** (App Router) + **React 19** + **TypeScript**.
- **Prisma 7** con **PostgreSQL** (adapter `@prisma/adapter-pg` sobre `pg.Pool`, vía `DATABASE_URL`).
- **next-auth v5** (credenciales email/contraseña, `bcryptjs`) para autenticación y sesión.
- **Tailwind CSS v4** + componentes propios estilo shadcn/base-ui/radix; iconos `lucide-react`.
- **TanStack Table** para tablas; **Zod** para validación; **react-hook-form** en formularios.
- **Puppeteer + Chromium del sistema** para generar PDFs (cotización y factura).
- **Nodemailer** (SMTP) para correos (verificación de email, informes).
- **Recharts** para gráficas; **react-toastify** para notificaciones.
- Pruebas con **Vitest** (`npm run test`).

**Patrón de arquitectura.** El código de dominio está organizado en módulos hexagonales dentro de
`src/modules/<modulo>/{domain,application,infrastructure,presentation}` (ej. `balances`, `expenses`,
`inventory`, `transporte`). La UI usa **Server Components** para cargar datos y **Server Actions**
(`src/app/actions/*.ts`) para mutar. Helpers compartidos en `src/lib/`.

---

## 4. Roles, rutas y autenticación

**Roles** (`Role`): `ADMIN`, `EMPLEADO`, `CLIENTE`. El acceso a cada módulo del admin se decide en
`src/lib/admin-module-access.ts` (`hasAdminModuleAccess`), configurable por rol desde
*Configuración → Control de módulos* (se guarda en la tabla `AppSetting`).

**Grupos de rutas** (`src/app/`):

- `(workspace)/` → panel interno bajo `/admin/...` (requiere sesión; casi todo es solo `ADMIN`).
  Aplica el tema claro/oscuro (por defecto **claro**); la tienda pública siempre es clara.
- `(storefront)/` → tienda pública con `Navbar` + `SiteFooter`: inicio `/`, `/catalogo`,
  categoría `/[slug]`, producto `/[slug]/[productSlug]`, y páginas legales `/legal/[slug]`.
  Páginas SEO fijas en código (no son categorías de la base): `/camilla-para-pestanas` (`lash-camillas-page.ts`) y
  `/muebles-para-spa-de-unas` (`spa-unas-page.ts`: un bloque por categoría de uñas; combos de mesa y sillas por nombre).
  `/muebles-para-barberia` (`barberia-page.ts`: un bloque por categoría de barbería; lavacabezas de fibra y porcelana juntos).
  `/muebles-para-spa` (`spa-masajes-page.ts`: bloques de camillas, combos de camillas y auxiliares de estética; salas de espera y recepciones solo como enlaces).
  `/muebles-para-salon-de-belleza` (`salon-belleza-page.ts`: sillas, tocadores, lavacabezas, manicura, camillas, recepciones y salas de espera; bloques con `buildBarberiaBlocks`).
  `/muebles-para-peluqueria` (`peluqueria-page.ts`: solo peluquería — sillas, tocadores, lavacabezas, auxiliares, recepciones y salas de espera; "Envío gratis" en la descripción; sin Cali ni Bogotá).
- Rutas públicas independientes (fuera de los grupos): `/cobertura` (envío gratis por ubicación),
  `/distribuidor` (precios al por mayor), `/informe` (informe mensual con token),
  `/cotizaciones/[token]`, `/sales/[token]`, `/proveedores/[token]`, `/login`, `/register`,
  `/recuperar`, `/restablecer`, `/verify-email`, `/unauthorized`, más `robots.ts`, `sitemap.ts` y
  `opengraph-image.tsx`.

Los enlaces `token`/`shareToken` permiten abrir una cotización, una factura de venta o la cuenta de
un proveedor **sin iniciar sesión** (acceso por enlace secreto).

---

## 5. Modelo de datos (tablas principales)

Definido en `prisma/schema.prisma` (PostgreSQL). Dinero como `Decimal`; ids `cuid()`. Resumen por área:

### Personas y catálogo
- **User** — usuarios (admin, empleados y clientes). Los clientes se crean al cotizar. Guarda datos de
  contacto y ubicación. Es el actor de casi todo (creó tal cotización, venta, gasto, etc.).
- **Product** — producto del catálogo. Campos clave: `price` (precio final retail), `baseCost` (costo
  de proveedor), `additionalCost` (flete/transporte por unidad), `retailMarginPct` / `wholesaleMarginPct`,
  `wholesalePrice`, `minWholesaleQty`, `minStock`, `isBundle` (es combo), `hiddenFromStore` (oculto de la
  tienda), `slug`, `code`, `shippingExtra` (envío ADICIONAL propio en COP, opcional; pisa el de la
  categoría). Un producto puede tener imágenes, proveedores y componentes.
- **ProductImage** — imágenes del producto (ordenadas).
- **ProductComponent** — composición de un **combo**: qué productos hijo y en qué cantidad forma un
  producto `isBundle`.
- **Category** — categorías del catálogo (con SEO, logo, `isActive`) y `shippingExtra` (envío ADICIONAL
  en COP de sus productos; NULL = se cotiza). Se edita en `/admin/categorias`.
- **ProductReview** — reseñas/valoraciones de productos.
- **Supplier** — proveedores. `type`: `MANUFACTURER` (fábrica) o `SHIPPING` (transportadora).
  `shareToken` para su enlace de cuenta.
- **ProductSupplier** — relación producto↔proveedor con `supplierCost` (costo de ese proveedor) e
  `isPreferred` (proveedor preferido).

### Cotización → Venta
- **Quote** — cotización (`code` `COT-...`, `shareToken`). Tiene ítems y puede convertirse en una venta.
- **QuoteItem** — línea de cotización: producto, cantidad, `unitPrice`, `fulfillmentMode`
  (`STOCK`/`MANUFACTURE`/`MIXED`), proveedor sugerido.
- **Sale** — venta (`code` `SAL-...`, `invoiceToken`). Estado `SaleStatus`:
  `DRAFT`/`ACTIVE`/`INVOICED`/`COMPLETED`/`CANCELLED`. `total` es el valor a cobrar; guarda comprobantes
  de pago. **`INVOICED` = totalmente pagada** (ver sección 6).
  Forma de pago PAGO_TOTAL (nov-2026, migración `20261104120000_forma_pago_pago_total`, solo aditiva): exige abonos =
  100 % del total neto al pasar a venta (`pagoTotalIncompleto`); en todo lo demás igual que ANTICIPO_50_50.
- **SalePayment** — abonos/pagos de una venta (método, fecha, comprobante, cuenta que recibe el dinero).
  **Retención en la fuente** (oct-2026, migración `20261022140000_abono_retencion_fuente`, solo aditiva):
  `isWithholding` + `withholdingCertificate` (opcional). Es lo que una empresa cliente retiene y paga a la
  DIAN a nombre de Magilus: suma a lo pagado (puede dejar la venta `INVOICED`), pero va **sin cuenta**
  (`accountId` NULL), no exige comprobante, no sale en "plata sin cuenta" y no se resta de la ganancia.
  En el formulario de abono es la opción "Retención en la fuente" de la lista de cuentas
  (`WITHHOLDING_ACCOUNT_VALUE`). Reglas puras en `src/modules/ventas/domain/withholding.ts`; reporte por
  mes en `/admin/ventas/retenciones?mes=AAAA-MM` (+ `/export` CSV).
  **Recibo de caja al CRM** (nov-2026, migración `20261107120000_recibo_de_caja`, solo aditiva): al pasar a venta (uno
  por todas las cuotas) y en cada abono (sin retención) se manda un PDF (pdf-lib) al CRM con `dispararRecibo` (`after()`; fuera de una petición, en segundo plano; nunca rompe la venta ni el abono)
  (`CRM_RECIBO_URL`, def. `https://crm.magilus.com/api/gestion/recibo-de-caja`; Bearer `CRM_API_KEY` → `CATALOGO_API_KEY`
  → `MCP_API_KEY`; reintentos 2/8/30 s) y se guarda `reciboCajaEstado` (ENVIADO/FALLIDO) + `reciboCajaEn`; etiqueta en
  «Abonos registrados». `RECIBO_CAJA_AVISO=off` lo apaga. Las ventas de mostrador (cotización con origen `MOSTRADOR`) no mandan recibo ni en abonos posteriores (`ventaMandaRecibo`; vale el último origen). Razón social y dirección en
  `src/modules/ventas/domain/recibo-caja.ts`; envío en `application/enviar-recibo-caja.ts`; prueba `npm run recibo:prueba`.
- **ShippingCost** — **costo de envío por venta** (transportadora + monto). Es el "COSTO DE ENVÍO" que
  reduce la ganancia de esa venta (ej. flete a otra ciudad).

### Cumplimiento: órdenes, producción, despacho
- **Order** — orden. `type`: `SALE` (cumplir una venta al cliente) o `PURCHASE` (compra a proveedor).
  Estado `OrderStatus`: `DRAFT`/`RELEASED`/`IN_PRODUCTION`/`READY_FOR_DISPATCH`/`DISPATCHED`/`COMPLETED`/
  `CANCELLED`. `completedAt` marca la entrega. `purchaseCode` (`COM-...`) agrupa una compra directa.
- **OrderItem** — línea de la orden: producto, cantidad, `unitPrice`, `fulfillmentMode`,
  `confirmedSupplierId`, **`purchaseCost`** (costo real de compra confirmado para ese ítem),
  `supplierPaymentStatus`. Es la base del costo real de la venta.
- **OrderItemPhoto** — fotos del ítem (evidencia de fabricación/estado).
- **OrderStatusHistory** — historial de cambios de estado de una orden. La **última entrada a
  `COMPLETED`** define la **fecha de entrega** (la que decide el mes de las ventas en contraentrega).
- **OrderNote** — notas internas por orden (`text`, `createdById`, `createdAt`; migración `20261103120000_notas_de_orden`,
  solo aditiva, cascada con la orden). Tarjeta "Notas" en el detalle (agregar; borrar solo las propias), ícono con la
  última nota en la lista y el buscador las encuentra. Cada nota y cada borrado van a `ActivityLog` como UPDATE de ORDER.
  Lógica pura en `src/lib/order-notes.ts`. Nunca salen al cliente, a la proveedora ni en guías.
- **OrderItemReversal** — reversa de una entrega o despacho con **motivo obligatorio** (migración
  `20261104120000_reversas_por_producto`, solo aditiva): `orderItemId` (NULL = toda la orden), `dispatchId`, `fromState`/`toState`
  ('ENTREGADO', 'DESPACHADO'...), `reason` (clave de `REVERSAL_REASONS`), `reasonText` (con OTRO), `comment`, quién y cuándo.
  «Deshacer entrega» la crea y anota el motivo en la nota del despacho, `OrderStatusHistory` y `ActivityLog`. Reglas puras en
  `src/lib/order-item-reversal.ts`; campos en `src/components/admin/reversal-reason-fields.tsx`. `DispatchItem.deliveryReversedAt`:
  un producto está Entregado solo con su despacho DELIVERED y esa columna NULL (la usa la reversa por producto).
  Una orden COMPLETED con productos así se muestra «Entregada parcial – N sin entregar» (ámbar; `countReversedItems` +
  `getOrderDisplayState`) y vuelve sola a «Entregada» al reentregar. Tarjeta «Reversas» en el detalle
  (`src/components/admin/order-reversals-card.tsx`). **Reversar no toca dinero**: `Order.status`, Balances, fletes y
  comisiones no cambian; en una contraentrega COMPLETED con reversas sale el aviso `reversalMoneyWarning` (detalle de la
  orden y fila de la venta) y administración decide.
- **OrderReturn / OrderReturnItem / OrderReturnFile** — devolución de productos de una orden, sus líneas (producto
  y cantidad) y sus fotos/archivos (migración `20261114120000_devoluciones_orden`, solo aditiva; parte 1 de 4, aún sin
  pantalla). `OrderReturn`: `dispatchId?`, `returnDate` (`@db.Date`), `dispatchStatusBefore?` (al anular se vuelve a
  ese), transportadora (`carrierSupplierId?`/`carrierName?`), `reason` (`MAL_ESTADO`/`NO_LO_QUISO`/`DIRECCION_ERRONEA`/
  `NO_CONTESTO`/`OTRO` con `reasonText`), `comment`, `location` (`EN_TRANSITO`/`BODEGA`/`PERDIDO`), `nextStep`
  (`POR_DEFINIR`/`REENVIAR`/`CAMBIAR`/`REPARAR`/`CERRAR`), `returnFreight?`, aviso a la vendedora, `closedAt`,
  `annulledAt` + `annulReason`. Claves como texto validado, sin enums nuevos ni valores en `OrderStatus`. Reglas puras en
  `src/lib/order-return.ts` (`parseOrderReturnInput`, `efectoDeRegistrar`, `estaAbierta`, `puedeVolverAEnviado`,
  `perdidaDevolucion`, solo informativa). `getOrderDisplayState(..., devolucion)` muestra «Devuelta» (violeta),
  «Devolución parcial» y «Devuelta – falta registrar» (ámbar). Con una devolución abierta, «Devolver a stock» /
  «Deshacer recogido» y «Deshacer fabricacion» se rechazan en toda la orden. No toca dinero ni inventario.
- **ProductionJob** — trabajo de fabricación (`code`, estado `ProductionJobStatus`, asignado a alguien).
- **Dispatch** — despacho/entrega: `deliveryType` (`COUNTER`/`PICKUP`/`SHIPPING`), transportadora,
  `shippingCost`, guía, direcciones y fotos de entrega.
- **DispatchItem** — qué ítems y cuánto se despachan; reparte el costo de envío entre productos.
- **DispatchShippingLeg** — tramos del envío de un despacho (varios proveedores: ej. llegada a Cali con
  un transportador + despacho al cliente con otro). Tramo 0 = transportadora principal
  (`Dispatch.carrierSupplierId`); `Dispatch.shippingCost` = **suma de los tramos**. Cada tramo con valor
  crea su `ShippingCost` en la venta (balances, comisiones y cierres suman esas filas) y su cargo en la
  cuenta del proveedor. Lógica pura en `src/lib/dispatch-shipping-legs.ts`; los despachos viejos se
  migraron como tramo 0 (migración `20261014120000_despacho_varios_proveedores`).

### Proveedores (cuenta corriente) e inventario
- **SupplierLedgerEntry** — movimientos de la cuenta del proveedor: `CHARGE` (lo que le debemos) o
  `PAYMENT` (abono). Puede ligarse a una venta, orden, ítem, despacho o movimiento de inventario.
  `settlesEntryId` indica qué cargo salda un abono. `code` `INV-...` para cargos de inventario.
- **InventoryMovement** — movimiento de stock (`IN`/`OUT`/`ADJUSTMENT`) con `change` (con signo).
  `purchaseCode` (`COM-...`) agrupa los movimientos de una compra directa (permite revertirla).
- **CompraUnidad** — una unidad de una **compra por lote** (migración `20261105120000_compra_por_lote`, solo aditiva):
  `orderId` (la compra), `productId` (un combo queda como combo), `estado` (`PENDIENTE`/`FABRICANDO`/`EN_INVENTARIO`/
  `VENDIDA`), `ubicacion` (`CALI`/`TALLER_PROVEEDORA`), `color`, `saleOrderId`. Se crean al registrar una compra con
  "Pendientes por fabricar" > 0 (las que entraron, en Cali; las pendientes, sin color). **La deuda se carga completa**
  (`SupplierLedgerEntry` y `OrderItem` por la cantidad total, ej. 6 × 580.000); **solo entra al inventario lo fabricado**.
  "Llegó" crea un `InventoryMovement` IN de 1 (un combo, sus piezas) con el `purchaseCode` y **no crea deuda** ni toca
  `OrderItem`. "Salió en venta" es **manual** (solo marca la unidad y su orden). **La venta del lote debe ir en modo
  'Stock'**: así el costo sale de la compra por FIFO y no se le carga otra vez a la proveedora (Laura). Una compra con
  unidades no se edita con "Editar compra". Reglas en `validateLotTransition`/`summarizeLotUnits`.

### Dinero del negocio: cuentas, gastos, cierres
- **Account** — cuentas de dinero (`CASH`/`BANK`/`WALLET`/`OTHER`/`OWNER`) con `openingBalance`. A ellas entran
  pagos de ventas y salen pagos a proveedores, envíos y gastos. **`OWNER`** = "Aportes del dueño" (una sola,
  `ensureOwnerAccount`): gastos de Magilus pagados con la plata de Alexander. Solo se elige en Gastos; **no cuenta
  como plata del negocio** (no sale en "Dinero hoy", saldos, nómina ni Cuentas), pero sus gastos sí restan de la
  ganancia. Paso del arriendo de octubre (`cmvt1s4es005d2ho4x8jr8kle`) desde 1-Bancolombia:
  `npm run aportes:arriendo` (simula; `--aplicar` escribe, solo con el sí de Alexander tras comparar el extracto).
- **AccountMovement** — movimientos manuales de una cuenta (`IN`/`OUT`/`TRANSFER`). `transferId` agrupa
  las dos patas de una transferencia entre cuentas.
- **ExpenseCategory** — categorías de gasto (nómina, marketing, varios, servicios, etc.).
- **Expense** — gasto operativo (categoría, cuenta que paga, monto, fecha, comprobante, empleado).
- **RegistroRetroactivo** — bitácora de registros con fecha anterior a hoy en Colombia: `tipo` (`VENTA`/`ABONO`/
  `GASTO`), `registroId` (sin llave foránea: queda aunque se borre el registro), `fechaPuesta` (mediodía UTC),
  `registradoEn` (momento real), `usuarioId`, `motivo` y `monto` (copia). Reglas puras en
  `src/modules/retroactivos/domain/` (`esRetroactivo`, `diasDeAtraso`, `rangoMesBogota`, `resumirPorPersona`).
- **RegistroAnulado** — **lo que tiene plata no se borra: se anula con motivo** (nov-2026, migración
  `20261101120000_registro_anulados`, solo aditiva, sin llaves foráneas como `RegistroRetroactivo`): `tabla`
  (`SalePayment`/`Expense`), `registroId`, `codigo`, `monto`, `datos` (la fila completa), `motivo`, `origen`,
  `anuladoPorId`, `anuladoEn`. "Anular" un abono o un gasto pide motivo (≥ 3 letras) y pasa por `anularConMotivo`
  (`src/lib/anulaciones.ts`, el ÚNICO lugar que borra abonos y gastos): copia, borra y anota "Anuló … (motivo)" en
  `ActivityLog` en la misma transacción. El estado de la venta según lo pagado sale de `saleStatusForPaid`
  (`src/modules/ventas/domain/sale-paid-status.ts`). El borrador de un gasto por Claude queda (su `expenseId` pasa a NULL).
- **MonthClosure** — cierre de mes: foto congelada del resumen (ventas, costos, envíos, gastos,
  utilidad, margen) que se comparte por correo.

### Transversal y configuración
- **ActivityLog** — bitácora de auditoría (quién creó/editó/borró qué).
- **AppSetting** — clave→valor para configuración del sistema (moneda, marca, color primario, teléfono
  WhatsApp, logo, textos de la tienda, márgenes mínimos, UVT DIAN, control de módulos por rol, token del
  informe, etc.).

### Equipo (fichas de trabajadores, oct-2026)
- **TeamMember** — ficha de un trabajador (migración `20261022130000_equipo_trabajadores`, solo aditiva).
  `userId` opcional y único (SetNull si se borra el usuario): alguien de fábrica puede no tener usuario.
  Enums `TeamEmploymentType` (`FREELANCE`/`EMPLEADO`/`OTRO`) y `TeamPayType` (`QUINCENAL`/`DIARIO`/
  `SOLO_COMISION`). Fechas `@db.Date` (`birthDate`, `startDate`, `endDate` = último día trabajado).
- Reglas puras en `src/modules/equipo/domain/team-member.ts`: `teamStatus` (Retirado = `endDate` < hoy en
  Colombia; el estado no se guarda), `computeAge`, `isActiveOn` ("¿trabajaba en tal fecha?", ingreso y
  salida inclusive), `isActiveInMonth`, `payrollTeamEntries`.
- **Nómina** (`buildPayrollBoard`, parámetro `team`): entran todos los activos del mes aunque no tengan
  salario; un retirado aparece hasta su mes de salida y después solo con comisión o pagos de ese mes. Una
  ficha sin usuario sale con clave `team:<id>` y sin formularios de pago. Comisiones: mismo cálculo, solo
  la etiqueta "Retirado/a". Órdenes/producción rechazan asignar a un retirado (`isRetiredUser`); en gastos
  el retirado solo se ve al editar un gasto que ya era suyo.
- Carga inicial una sola vez (`ensureSeed`, marca `AppSetting.teamSeedDone`, candado de Postgres): Alexander
  (dueño), Ingrid, María Camila, Emanuel Díaz (ingreso 15-oct-2026, por día), Génesis (salida 20-oct-2026).
  Se une al usuario solo si el nombre coincide sin dudas (`matchStaffUser`).

### Asistencia
- La asistencia se quitó (28-oct-2026): la tabla `AsistenciaMarca` ya no se usa y sus datos se conservan; los días de quien cobra por día se escriben a mano en Nómina (`daysByMonth`).

### Transporte (cobertura DANE)
- **TransportDepartment / TransportCity / TransportLocality** — división político-administrativa oficial
  de Colombia (DANE DIVIPOLA): 33 departamentos, ~1.122 municipios y ~7.057 corregimientos/centros
  poblados. Los datos se cargan de forma perezosa desde un JSON empaquetado la primera vez que se usa
  el módulo (`ensureTransportSeed`, que también llena `nameKey`).
- Campos de envío (migración `20261006230000_envios_por_ubicacion_y_producto`):
  - `shippingType` (enum `ShippingType`: `GRATIS`/`ADICIONAL`/`COTIZAR`/`NO_LLEGA`, NULL = automático).
    Tipo efectivo (`resolveShippingType` en `src/modules/transporte/domain/shipping.ts`): el propio; si
    no, el de la ciudad (corregimientos); si no, `freeShipping` true → GRATIS, false → COTIZAR.
  - `freeShipping`: lo sigue usando `/cobertura`; al guardar un tipo se sincroniza (GRATIS → true, otro →
    false). "Automático" no lo toca.
  - `nameKey`: nombre sin acentos y en minúsculas (`normalizePlaceName`) para buscar y no duplicar
    (índices NO únicos; la no-duplicación se controla en código).
  - `needsReview` + `source` (`DANE`/`CRM`/...): lo que agrega el CRM entra como corregimiento con
    código `CRM-<ciudad>-<nombre>` y `needsReview=true`; aparece en "Pendientes de revisar" y se limpia
    al guardarle un tipo.
- **Carreteras del mapa** (`src/modules/transporte/data/colombia-carreteras.json`, misma proyección de
  `colombia-mapa.json`): las genera `scripts/transporte/generar-carreteras.mjs` desde OpenStreetMap (trunk/
  motorway = principales, primary = secundarias, secondary = terciarias, que salen solo al acercar). Son
  datos fijos: para actualizarlas se corre el script y se sube el JSON. Licencia ODbL: el crédito
  "© OpenStreetMap" debe seguir visible en el mapa.
- **Búsqueda por nombre** (panel y `/api/transporte/ubicaciones`): orden puro en
  `src/modules/transporte/domain/place-search.ts` (`rankPlaces`). Alias de nombre común → ciudad DANE
  (`CITY_ALIASES`: "cali" → Santiago de Cali, "bogota" → Bogotá, D.C., "cucuta", "cartagena", "buga",
  "tumaco"...) va primero; luego exacta > palabra completa > empieza por > contiene; a igual puntaje
  ciudades, capitales (código `DD001`) y alfabético. `exacta` en la API incluye el alias.
- **Total con envío** (`quoteShipping`): GRATIS → precio; ADICIONAL → precio + `Product.shippingExtra`
  (o `Category.shippingExtra`); si no hay valor cargado → se cotiza (nunca se inventa); COTIZAR/NO_LLEGA
  → sin total.

### Flujo de negocio (resumen)
`Cotización (COT)` → se convierte en `Venta (SAL)` → genera una `Orden de venta` → (`Producción` si es
fabricación) → `Despacho` → la orden llega a `COMPLETED` (entrega). En paralelo, las `Órdenes de compra`
y las **compras directas** de inventario mueven stock y generan cargos en la cuenta del proveedor, que se
saldan con abonos (`SupplierLedgerEntry`).

---

## 6. Cómo se calculan márgenes y ganancia por venta

Hay **dos cálculos distintos**:

### a) Precio y margen del producto (catálogo) — `src/lib/pricing.ts`
- `precio = baseCost * (1 + margen% / 100)` (`calculateRetailPrice` / `calculateWholesalePrice`).
- `margen% = (precioFinal − baseCost) / baseCost * 100` (`calculateMarginPctFromPrice`).
- Redondeo a 2 decimales (`roundMoney`).

Aquí el "costo" es el costo del producto en el catálogo; sirve para sugerir precios al crear/editar.

### b) Ganancia real por venta (Balances / informe)
Vive en `src/modules/balances/domain/calculations.ts` con el helper de costo unitario
`src/lib/order-item-cost.ts` (`computeItemUnitCost`). Por cada **ítem de la orden** el costo unitario es:

1. Si el ítem tiene `purchaseCost` (costo de compra confirmado en la orden) → **ese** valor. Para
   **STOCK**, desde nov-2026 ese `purchaseCost` sale de la **compra por FIFO** al confirmar la pieza: lo que
   cobró la proveedora (sin flete) en la compra más antigua que aún tiene existencias; sin compra, catálogo
   (`src/lib/stock-exit-cost.ts` + `src/modules/inventory/domain/fifo-cost.ts`). La línea guarda de dónde
   salió en `OrderItem.stockCostSource` ("ORD-00092", "catálogo"...; migración
   `20261101120000_costo_stock_origen`, solo aditiva). Corrección puntual de la ORD-00095 con la compra
   ORD-00092: `npm run stock:costo-95` (simula; `--aplicar` escribe, en producción solo con el sí del dueño).
2. Si no, y el ítem es **STOCK** → `baseCost + additionalCost` (costo de inventario + flete del producto).
3. Si no → costo del proveedor preferido, o `baseCost` como último recurso.

Si la venta no tiene orden (o la orden no tiene ítems), el costo sale de los productos de la cotización
(costo base + flete del catálogo, como STOCK): `pickCostItems` en `calculations.ts`.
Revisión de **solo lectura** (no escribe, sin `--aplicar`): `npm run ventas:revisar-costos` (`--mes=AAAA-MM`,
por defecto 2026-10) lista las ventas creadas o que cuentan en ese mes sin productos o con costo 0 y el motivo
(`saleCostIssues` en `src/modules/balances/domain/sale-cost-review.ts`).

Con eso:

```
costosProveedor = Σ (costoUnitario × cantidad)      // por todos los ítems de la venta
costosEnvio     = Σ ShippingCost.amount de la venta  // "COSTO DE ENVÍO" por venta
gananciaNeta    = valorVenta − costosProveedor − costosEnvio
margen%         = gananciaNeta / valorVenta × 100
```

**Qué ventas entran y en qué mes** (decisión de Alexander, 11-oct-2026: el recaudo y la entrega son
cosas distintas). Regla pura en `src/modules/balances/domain/recognition.ts`:
- Ventas **`INVOICED`** (totalmente pagadas) **aunque falte entregarlas**. Cuentan en la **fecha del
  pago que completó el total** (`computeFullyPaidAt`, por `SalePayment.paymentDate`) y no cambian de
  mes al entregarse. Mientras la orden no está `COMPLETED` se muestran como **"Falta entregar"**
  (`SaleProfit.pendingDelivery`) en Balances y en la lista de ventas.
- **Contraentrega** (`Sale.paymentMethod = CONTRAENTREGA`): solo cuenta con la orden `COMPLETED`, en la
  fecha de entrega (última entrada `COMPLETED` de `OrderStatusHistory`; si no hay, `order.completedAt`).
- Orden `CANCELLED`: no cuenta.

Una venta pasa a `INVOICED` cuando **lo pagado (inicial + abonos) ≥ `sale.total`** (ver
`src/app/actions/sales-actions.ts`); si luego se elimina un pago y baja de ese umbral, vuelve a
`ACTIVE` y sale de Balances. El filtrado por periodo se hace en JS
(`src/modules/balances/infrastructure/prisma-balances-repository.ts`). Ojo: en una venta pagada sin
entregar el costo puede subir después (flete al despachar, costo confirmado de la proveedora).

El **informe mensual** (`src/lib/monthly-report.ts`) reutiliza esta lógica y agrega: total y # de
ventas pagadas, utilidad y margen, top 5 productos por ventas y por margen, y cotizaciones
hechas/cerradas.

---

## 7. Rutas de API existentes (hoy)

Route handlers reales (`route.ts`):

| Ruta | Método | Qué hace | Acceso |
|---|---|---|---|
| `/api/auth/[...nextauth]` | GET/POST | Login, sesión y callbacks de next-auth. | Público (auth) |
| `/api/generate-quote-pdf` | POST/GET | Genera el **PDF de una cotización** (Puppeteer + Chromium). | Interno |
| `/api/generate-sale-invoice-pdf` | POST/GET | Genera el **PDF de factura/comprobante** de una venta. | Interno |
| `/api/informe` | GET | **Informe mensual en JSON**. Requiere `?token=...&month=YYYY-MM`. | Token |
| `/api/informe/link` | GET | Devuelve el enlace del informe con su token listo para copiar. | Solo `ADMIN` |
| `/uploads/[...path]` | GET | Sirve archivos subidos (comprobantes, imágenes) desde el volumen. | Público (ruta) |
| `/verify-email` | GET | Verifica el correo del usuario mediante token. | Público (token) |
| `/admin/productos/export` | GET | Exporta el catálogo de productos a **CSV**. | Solo `ADMIN` |
| `/api/mcp` | POST | **Servidor MCP** para el asesor de IA: consulta + `registrar_gasto` (ver abajo). | Llave `MCP_API_KEY` |
| `/api/mcp/[key]` | POST | Lo mismo, con la llave dentro de la ruta (clientes sin headers, ej. claude.ai). | Llave en la URL |
| `/api/catalogo/productos` | GET | **Catálogo para otras apps** (el CRM se sincroniza desde acá): código, nombre, descripción, categoría, precio, precio mayorista, imágenes (URL absoluta) y si está oculto. **Nunca costo ni margen.** Módulo `src/modules/catalogo-externo`. | Llave `CATALOGO_API_KEY` (o `MCP_API_KEY` si no existe) |
| `/api/dudas/respuestas` | GET | **Respuestas de Dudas del catálogo** para Claude: `?estado=todas|pendientes|respondidas` (def. todas), `?grupo=`, `?historial=1` → `{ total, pendientes, respondidas, dudas: [{ id, codigo, grupo, titulo, duda, datos, opciones, respondida, respuesta: { opcion_id, opcion, texto, nota, por, fecha }, historial? }] }`. Solo lectura. | Llave `DUDAS_API_KEY` (si no, `CATALOGO_API_KEY`, si no `MCP_API_KEY`) |
| `/proveedores-pago/soporte/[token]` | GET (página) | **Foto del comprobante de un pago a proveedora** registrado por Claude (`registrar_pago_proveedora`): muestra OF, proveedora, monto y fecha y pega la foto al pago (acción pública `submitSupplierPaymentReceiptAction`). 24 h, un solo uso. | Enlace secreto (token firmado con `AUTH_SECRET`) |
| `/api/alertas/dinero` | GET | **Aviso diario de dinero** para el script de aizen1 (`scripts/alertas`, cron 7:00 a. m. → WhatsApp a Alexander por WAHA, línea Admin): `{ avisar, mensaje }`; avisa cuentas en negativo (saldo de `getCashPositionUseCase`) y abonos/fletes/pagos a proveedoras sin cuenta de las últimas 24 h (sin retención). `mensaje` vacío si todo bien. Solo lectura; regla en `src/modules/balances/domain/money-alert.ts`. | Llave `ALERTAS_API_KEY` (si no, `MCP_API_KEY`) |
| `/api/cierre-mes/pendiente` | GET | **Aviso del cierre de mes** para quien manda el WhatsApp a Alexander (línea Admin; el envío y el reloj están fuera de Gestión): `{ avisar, mes, ultimo_dia, cerrado, cuentas, mensaje }`; `avisar` solo el último día del mes (hora Colombia) si el mes aún no tiene cierre (`cerrar_mes`). Solo lectura. | Llave `ALERTAS_API_KEY` (si no, `MCP_API_KEY`) |
| `/api/revisor` | GET | **Revisor diario** para el script de aizen1 (`scripts/revisor`, cron 7:00 a. m.): `{ fecha, fechaSaldos, hallazgos: [{ tipo, codigo, detalle, esPlata }], saldos }`. Revisa ventas pagadas con saldo o sin marcar, pagos/cargos a proveedora sin orden, stock negativo, salidas de stock y entradas de compras, compras recibidas sin completar, borrados sin anulación, huecos ORD/SAL/COM, cuentas en negativo y saltos de saldo (`?saldosAyer=` = `saldos` de la corrida anterior, JSON). Otro método → 405. Solo lectura; reglas en `src/modules/revisor/domain/checks.ts`. | Llave `REVISOR_API_KEY` (si no, `MCP_API_KEY`) |
| `/api/asesor/precios-vigentes` | GET | **Hoja "Precios vigentes"** en Markdown para Claude: una línea por producto visible en la tienda (`código — nombre — qué es — precio — costo`, en COP), los más vendidos de los últimos 90 días primero (unidades de órdenes de venta no canceladas); empates y sin ventas, por nombre. **Lleva COSTO**: por eso nunca con la llave del catálogo. `Cache-Control: no-store`. Solo lectura. Regla en `src/modules/asesor/domain/precios-vigentes.ts`. | Llave `MCP_API_KEY` |
| `/api/ventas/origen` | POST | **Origen de la venta desde el CRM.** `{ quoteCode, origin, originDetail?, linea?, contactPhone? }` → 200 `{ ok, quoteCode, origin, saleUpdated }` / 404 `{ error: "cotizacion_no_existe" }` / 400 `{ error: "datos_invalidos" }`. `contactPhone` solo decide recurrencia; no se guarda. Contrato acordado con AgenteLite: **no cambiarlo**. | Misma llave del catálogo o de transporte |
| `/api/transporte/ubicaciones` | GET/POST | **Envíos para el CRM.** GET `?q=&producto=&limit=` (q normalizado ≥ 2, limit 1..50, def. 20) → `{ resultados: [{ tipo, id, cityId, nombre, ciudad, departamento, envio, pendienteRevision, exacta, cotizacion }], producto }`; `cotizacion` (`{tipo, envio, total}`) solo si vino `producto` y existe. `contraentrega` (`{envio}`, `envio` null = se cotiza) solo si `producto` es el combo de camillas (`isCamillasCombo`, hoy CMB005) y el lugar no es "No llegamos"; si no, `null`. POST `{ cityId, nombre (2..80), origen? }` → 201 `{creado:true,id,nombre}` / 200 `{creado:false,...}` si ya existía / 404 ciudad no encontrada; lo nuevo queda "pendiente de revisar". El CRM ya está programado contra este contrato: **no cambiarlo**. | Llave `TRANSPORTE_API_KEY` (si no, `CATALOGO_API_KEY`, si no `MCP_API_KEY`) |

### Servidor MCP del asesor de IA (`/api/mcp`)
- Transporte **Streamable HTTP** sin sesión: cada `POST` trae un mensaje JSON-RPC (o lote) y se
  responde con `application/json`. `GET`/`DELETE` → 405. Sin llave válida → **401**.
- Llave en `Authorization: Bearer <MCP_API_KEY>`, `x-api-key` o **en la ruta** `/api/mcp/<llave>`
  (para conectores de claude.ai, igual que el MCP de AizenCRM). Mínimo 24 caracteres; si la variable
  no está configurada, nadie entra. La variante en la ruta deja la llave en logs del proxy: si se
  filtra, se cambia `MCP_API_KEY`. Las dos rutas comparten `presentation/mcp/http.ts`.
- **Consulta + registrar gastos**: módulo `src/modules/asesor` (hexagonal). Sus puertos solo tienen métodos de
  consulta; la ganancia por venta y el resumen del mes **reutilizan los casos de uso de Balances**. Solo escriben
  `registrar_gasto`, `registrar_pago_proveedora`, `cerrar_mes`, `cambiar_whatsapp_de_la_pagina` y `crear_cotizacion` (anotadas sin `readOnlyHint`; ver "Gastos por voz").
- Herramientas: `resumen_del_mes`, `listar_ventas`, `listar_abonos`, `ver_venta`, `listar_cotizaciones`,
  `listar_productos`, `comisiones_del_mes`, `nomina_del_mes`, `equipo`, `saldos_de_cuentas`, `movimientos_de_cuenta`, `registros_sin_cuenta`,
  `listar_gastos`, `listar_retroactivos`, `deuda_con_proveedoras`, `buscar_pedido`, `pedidos_abiertos`, `listar_cobertura`, `historial_de_registro`, `ver_inventario`, `registrar_gasto`, `registrar_pago_proveedora`, `cerrar_mes`, `ver_whatsapp_de_la_pagina`, `cambiar_whatsapp_de_la_pagina`, `crear_cotizacion` y `que_es_esta_aplicacion`.
- `ver_whatsapp_de_la_pagina` (solo lectura) da el número de WhatsApp de la página y su enlace wa.me; `cambiar_whatsapp_de_la_pagina` (nov-2026, escribe) lo cambia en dos pasos como `registrar_gasto` (`confirmado=false` solo muestra antes/nuevo; `confirmado=true` guarda con `setSystemWhatsAppPhone`, refresca la tienda y anota en `ActivityLog` con origin MCP). Número inválido → error sin guardar. Lógica en `src/modules/asesor/application/site-whatsapp.ts`.
- `crear_cotizacion` (nov-2026, escribe, sin migración): cotización dictada por chat/voz en dos pasos como `registrar_gasto` (`confirmado=false` → `prepareChatQuote`, solo resumen; `confirmado=true` una vez → `confirmChatQuote`, devuelve COT, link público y PDF). Reusa `src/modules/cotizaciones-crm` (`create-quote-by-chat.ts` + repositorio Prisma): asesora obligatoria, precio dictado manda (aviso si es menor), envío como adicional, freno de 10 minutos, actualiza la ficha del cliente existente; no toca dinero.
- `deuda_con_proveedoras` (oct-2026, solo lectura): `proveedora` (nombre, sin tildes) y `desde`/`hasta` (fecha de
  la OF) opcionales → por orden: OF, orden, venta, cliente, productos con color, `costo_acordado`, `pagos[]`
  (fecha, cuenta, monto) y `falta`; por proveedora `debemos_total` = cargos − abonos (el saldo de la lista
  `/admin/proveedores`, nunca filtrado por fechas) y `otros` (lo que no va a ninguna orden); `pagos_sin_cuenta`
  de todas las proveedoras (= Balances). Regla compartida con la pantalla: `src/lib/supplier-debt.ts`.
- `movimientos_de_cuenta` (nov-2026, solo lectura): `cuenta` (sin tildes ni mayúsculas: «nequi» → «2-Nequi»; si no
  existe, la lista de cuentas; la OWNER queda fuera) y `desde`/`hasta` opcionales → cada movimiento del más viejo al más
  nuevo con su saldo acumulado (abono de cliente, pago a proveedora, flete, gasto, nómina, movimiento manual/traslado),
  referencia SAL/ORD/OF/despacho sin ceros y quién lo registró; `saldo_inicial` (con `desde`, lo acumulado antes),
  `total_entradas`, `total_salidas`, `saldo_final`; máx. 500 líneas (las más nuevas, `cortado`), totales de todo; y
  `cuadra_con_saldos_de_cuentas` (saldo final sin fechas = el de `getCashPositionUseCase`). Mismas tablas y filtros que el
  saldo (`getAccountLedgerRows` en `src/modules/balances/infrastructure/prisma-account-ledger.ts`); regla pura
  `buildAccountLedger` en `src/modules/balances/domain/account-ledger.ts`.
- `registros_sin_cuenta` (nov-2026, solo lectura, sin parámetros): uno por uno lo que cuenta `sin_cuenta_asignada` de
  `saldos_de_cuentas` (abonos sin cuenta y sin retención, pagos a proveedora sin cuenta, fletes sin cuenta y sin pago al
  transportador unido): fecha, `registrado_el` (hora Colombia), tipo, clienta/proveedora/transportadora, SAL/ORD/OF/despacho
  sin ceros, quién lo registró y valor; ordenados por fecha, con `totales` (cantidad y monto) por tipo. No cambia nada: la
  cuenta se pone desde la pantalla. Lectura `listMoneyWithoutAccount` (mismos filtros exportados que
  `getMoneyWithoutAccount` y el aviso diario, en `prisma-money-without-account.ts`); regla pura `summarizeUnaccounted` en
  `account-ledger.ts`.
- `listar_cobertura` (nov-2026, solo lectura): cobertura de envíos de Transporte. Filtros opcionales `departamento`
  (con o sin tildes) y `tipo` (gratis/adicional/cotizar/no_llega). Tipo efectivo con `resolveShippingType`; por
  departamento y municipio, y los corregimientos solo si su tipo difiere del de su municipio; `totales` por tipo de
  municipios y corregimientos (todos); campo `pendiente_revision` (lo nuevo del CRM). Lógica en
  `src/modules/transporte/domain/coverage-report.ts` (`buildCoverageReport`; filas de `listCoverageRows`).
- `historial_de_registro` (nov-2026, solo lectura): `codigo` (ORD/OF/COM/SAL/COT con o sin ceros, o id de un pago o
  abono) o `fecha` (AAAA-MM-DD) → la bitácora (`ActivityLog`) de lo más viejo a lo más nuevo, una línea por entrada:
  hora Colombia, persona, origen (sin dato = "pantalla"), qué hizo, antes/después (solo lo que cambió, ~300
  caracteres) y tarjeta/commit. Por código busca `entityCode`, `entityId` y el resumen (entradas viejas); una orden o
  compra suma su `OrderStatusHistory`. Máx. 500. Regla en `src/modules/asesor/domain/activity-history.ts`.
- `ver_inventario` (nov-2026, solo lectura, **lleva costo**): `busqueda` opcional (código o nombre sin tildes) → por
  producto stock = suma de `InventoryMovement.change` (igual que `/admin/inventario`), costo unitario FIFO con su fuente
  (compra o catálogo) y ubicación solo de las compras por lote (`CompraUnidad`; el resto «sin ubicación registrada»); con
  `busqueda`, cada movimiento (más nuevos primero, tope 100) con hora Colombia, persona, tipo, cantidad y origen (COM,
  orden/venta, venta anulada, devolución, ajuste manual o «sin dato»). Reglas en `src/modules/asesor/domain/inventory-view.ts`.
- `buscar_pedido` y `pedidos_abiertos` (nov-2026, solo lectura): encontrar un pedido (venta no cancelada) por
  clienta, teléfono, ciudad, departamento, producto o código (SAL/ORD/OF/COT, con o sin ceros; máx. 10, el más
  reciente primero) o traer todos los no entregados. Cada uno con ciudad ("sin dato" si la ficha de la clienta no la
  tiene, contados en `sin_ciudad`), productos con color, vendedora, total/pagado/saldo (`buildSaleLedger`), forma de
  pago, proveedora y OF, despachos (transportador, guía, dirección) y estado en palabras con fecha. Reglas puras en
  `src/modules/asesor/domain/orders.ts`.
- `listar_gastos` (oct-2026): `mes`/`anio` y `categoria` opcionales → gastos con fecha, categoría, cuenta, monto,
  nota, persona y `con_foto`; total por categoría y **ganancia real** = ventas − producto − flete − pagos de Nómina
  a empleados del mes (fecha del pago) − gastos sin nómina (`computeRealProfit`). Los pagos de Nómina al dueño
  (`TeamMember.isOwner`) salen aparte como `retiros_del_dueno` y no se restan; usa todos los gastos del mes aunque
  se filtre por categoría. `resumen_del_mes` trae el mismo bloque `ganancia_real` (misma fórmula y la línea
  "Nómina pagada: X · Retiros del dueño: Y").
- **Gastos por voz** (`registrar_gasto`, oct-2026, módulo `src/modules/expenses`, migración
  `20261023120000_gastos_por_mcp`, solo aditiva): 1) `confirmado=false` valida y devuelve el resumen (no guarda);
  Claude lo repite y espera el "sí"; 2) `confirmado=true` (una sola vez) **guarda el gasto de una vez** con
  `createExpense` (la misma función de la pantalla de Gastos; bitácora "Registró un gasto de $X (por Claude)") y
  devuelve su número y un enlace opcional `/gastos/soporte/<token>` (página pública, **24 h**, un solo uso; en la
  BD solo el hash, firma con `AUTH_SECRET`, `src/lib/expense-draft-token.ts`) respaldado por un `GastoBorrador`
  ligado al gasto (`expenseId`). La foto es **opcional y no se revisa** (24-oct-2026, decisión de Alexander; se
  quitó la IA de Anthropic y ya no hace falta `ANTHROPIC_API_KEY`): `submitExpenseReceiptAction` valida solo
  tipo (JPG/PNG/WEBP/PDF) y tamaño (12 MB) y la pega al gasto existente; `attachReceipt` usa
  candado `FOR UPDATE` sobre el borrador, así un doble envío la pega una sola vez. Enlaces viejos (borrador sin
  gasto, sin la marca `revision.modo = "gasto_guardado"`): el gasto se guarda al recibir la foto, sin revisión.
  Riesgos: gastos sin soporte o con foto que no corresponde; confirmar dos veces crea dos gastos (se borra desde
  Gastos). Categorías: arriendo, publicidad
  (= Marketing), nómina (exige `persona`), servicios, herramientas, otros (= Varios); las que faltan se crean
  al usarse. Fecha anterior a hoy exige `motivo_fecha_anterior` (retroactivo). Tope $20.000.000. Creador:
  `MCP_GASTOS_USUARIO_EMAIL` o el ADMIN más antiguo.
- **Pagos a proveedoras por voz** (`registrar_pago_proveedora`, oct-2026, módulo `src/modules/proveedores`, migración
  `20261029120000_pago_proveedora_mcp`, solo aditiva): dos pasos como `registrar_gasto` (`confirmado=false` solo
  resume; `confirmado=true` una sola vez). Escribe un `SupplierLedgerEntry` PAYMENT ligado a la OF (orden, venta y
  cuenta): **no es gasto**, baja el saldo de la cuenta y la ganancia no cambia (el costo ya está en la orden).
  Rechaza duplicado (misma OF, monto y día en minutos, con candado por OF), sobrepago sin motivo y fecha anterior sin
  motivo; al saldar marca PAID los ítems de esa proveedora. Al confirmar devuelve un enlace
  `/proveedores-pago/soporte/<token>` (**24 h, un solo uso**, en la BD solo el hash, tabla `PagoProveedoraBorrador`;
  tokens de `src/lib/expense-draft-token.ts`) para pegar la foto del comprobante; `submitSupplierPaymentReceiptAction`
  valida tipo (JPG/PNG/WEBP/PDF por sus bytes) y 12 MB y la pega con `FOR UPDATE` sobre el borrador.
- **Cierre de mes** (`cerrar_mes`, nov-2026, sin migración): Alexander dicta el saldo real de cada cuenta activa
  (sin la OWNER) y Gestión lo compara con su saldo (mes en curso el último día: el de "Dinero hoy"; mes pasado: el
  saldo al cierre de ese mes). Dos pasos como `registrar_gasto`; al confirmar crea **un** `AccountMovement` por cuenta
  con diferencia (`IN` si faltaba plata en Gestión, `OUT` si sobraba), nota "Cierre de mes AAAA-MM: cuadre con el
  banco", fechado el último día del mes, y responde en una línea ("Cuadró" / "En X faltaban/sobraban N pesos, ya
  quedó ajustado"). Una cuenta que ya tiene esa nota no se vuelve a ajustar (candado por mes); diferencia > $1.000.000
  exige `acepto_diferencia_grande`; mes sin terminar se rechaza. Bitácora `ActivityLog` con `entityId`
  `cierre-mes:AAAA-MM`. Reglas en `src/modules/balances/application/close-month.ts`.
- `listar_retroactivos` (oct-2026, solo lectura): `mes` (AAAA-MM, mes del registro real; por defecto el actual en
  Bogotá), `persona` (nombre) y `tipo` (venta/abono/gasto) opcionales → lo mismo que `/admin/retroactivos`: cada
  registro con tipo, persona, `registrado_el` (hora Colombia), `fecha_puesta`, `dias_de_atraso`, monto y motivo
  ("sin dato" si falta, nunca se inventa), y `resumen_por_persona` del mes (`resumirPorPersona`; cuenta a todas las
  personas aunque se filtre la lista). Lista cortada en 500 como la página. Regla en `src/modules/asesor/domain/retroactivos.ts`.
- `equipo` (oct-2026): trabajadores activos/retirados con cargo, vinculación, forma de pago, ingreso, salida y
  motivo; **nunca** cédula, nacimiento, celular, correo, dirección ni contacto de emergencia
  (`toPublicMember`). `nomina_del_mes` trae `estado`, `fecha_salida` y `tiene_usuario` por persona.
- Abonos y saldo (oct-2026, reglas puras en `src/modules/asesor/domain/payments.ts`): `listar_abonos` da los
  abonos de un rango por fecha del abono (filtros vendedora/cliente/venta); `listar_ventas` acepta
  `estado_pago` (`pagadas` por defecto = criterio de Balances, `pendientes` = con abono que aún no cuentan,
  por fecha del primer abono, o `todas`); `listar_cotizaciones` y `ver_venta` traen primer abono, pago
  completo, pagado y saldo. Un abono es **retroactivo** si su fecha escrita es de un día anterior (en
  Colombia) al día en que se registró. Nada de esto cambia Balances ni comisiones.
- Ventas pagadas: mismo criterio que Balances (ventas pagadas
  por completo, aunque falte entregarlas; contraentrega al entregar). "Vendedora" = quien creó la cotización (no existe un campo
  propio); `listar_ventas` devuelve `origen` (etiqueta), `origen_codigo` y `origen_detalle`.

### Origen de cada venta (oct-2026)
- Enum `SaleOrigin` (`META_ADS`/`MARKETPLACE`/`REFERIDO`/`RECURRENTE`/`MOSTRADOR`/`SIN_DATO`) y
  `origin` + `originDetail` (Json) opcionales en `Quote` y `Sale` (migración `20261010120000_origen_de_ventas`).
  NULL = "Sin dato".
- Regla de Alexander: sale de la línea de WhatsApp del chat en el CRM (Ventas 1 = Meta Ads, Ventas 2 =
  Marketplace, Admin = `REFERIDO_RECURRENTE`, que Gestión resuelve: `RECURRENTE` si el cliente tiene una
  venta anterior no cancelada, si no `REFERIDO`). Venta directa = `MOSTRADOR`.
- El CRM avisa con `POST /api/ventas/origen` al marcar GANADO; se guarda en la cotización y en su venta (el
  último aviso manda). Al crear la venta desde la cotización se copia el origen. Reglas puras en
  `src/modules/ventas/domain/sale-origin.ts`; caso de uso en `application/register-sale-origin.ts`.
- UI: badge en ventas, cotizaciones y la orden; filtro `/admin/ventas?origen=`; reporte `/admin/ventas/origen`.
- Relleno de ventas viejas: `npm run origen:rellenar` (simulación; `--aplicar` escribe). Usa
  `CRM_ORIGEN_URL` y `CRM_ORIGEN_LLAVE` (solo el script; la app no las necesita).
- Comisiones: desde oct-2026, 15% de la ganancia de cada venta (decisión de Alexander, 15-oct-2026);
  hasta sep-2026, 10% la primera venta del mes y 15% desde la segunda (`firstSaleRate`); ganancia ≤ 0 no genera comisión. Excepción: comisión
  fija pactada por persona (`payrollConfig.people[].commissionPct` desde `commissionFrom`), que se pasa a
  `computeCommissions` como `fixedRates`.
- Link privado por asesora: `/mis-comisiones/[token]` (tokens en `AppSetting.sellerCommissionLinks`),
  sus ventas y comisión explicada + cotizaciones abiertas con comisión estimada. Sin costos.

### Radiografía de la app (`que_es_esta_aplicacion`)
Devuelve qué hace la app, stack y despliegue, módulos y casos de uso, modelo de datos, rutas, reglas
de negocio (con su código), lo que no tiene y riesgos de operación. Parámetro opcional `seccion`.
Tiene **tres fuentes**, y la respuesta dice de cuál salió cada cosa (`fuentes`):

1. **En vivo** (dentro del contenedor): `prisma/schema.prisma` (entidades, relaciones, enums),
   `prisma/migrations`, `package.json` + `node_modules` (versiones instaladas), conteo de registros en
   la base y constantes del código (módulos del panel, estados, comisiones).
2. **Foto del build** `.next/gestion-snapshot.json`: el código fuente no viaja en la imagen, así que
   `scripts/generate-app-snapshot.mjs` (en `postbuild`; también `npm run snapshot`) lee el repo en
   cada build: rutas de `src/app`, módulos y casos de uso, acciones de servidor, Dockerfile, workflow,
   docker-compose (solo **nombres** de variables, nunca valores) y el **código** de las reglas listadas
   en `CODE_RULES`. Si se renombra una de esas funciones, la foto lo marca en `avisos`. Nunca rompe el
   build. `.dockerignore` excluye `.git`, así que en producción la foto no trae el commit (sí la fecha).
3. **Documento editable** `docs/asesor/gestion.md`: lo que no se deduce del código (qué hace, problema
   de negocio, descripción de módulos, entidades y pantallas, reglas en lenguaje claro, lo que no
   tiene, riesgos no deducibles). Títulos `##` fijos; listas `- \`nombre\`: descripción`. Lo que falte
   aparece en `pendiente_de_documentar`. **Al agregar una entidad, módulo o pantalla, descríbela ahí.**

Aparte, `seccion='pantallas'` devuelve el **manual de pantallas** `docs/asesor/pantallas.md` (también va en la
foto del build, `manualPantallas`): las 10 tareas del día a día y, por cada ruta de `/admin`, qué se ve y el
texto exacto de cada botón. Es para responder "¿dónde está / dónde hago…?" sin pedir capturas. Con
`seccion='todo'` solo viene la indicación de pedir `pantallas` (el manual pesa decenas de KB).

Los riesgos de configuración (migraciones que bloquean el arranque, pipeline sin pruebas, una réplica,
etiqueta `latest`, volumen atado al nodo) se **detectan solos** desde el Dockerfile, el workflow y el
compose (`detectOperationalRisks`).

**Importante:** casi toda la mutación de datos **no** usa API REST, sino **Server Actions** en
`src/app/actions/*.ts` (p. ej. `product-actions`, `sales-actions`, `quote-actions`, `inventory-actions`,
`balances-actions`, `expenses-actions`, `dispatch-actions`, `transporte-actions`, `settings-actions`,
`auth-actions`). Las páginas públicas interactivas (como `/cobertura`) usan **server actions públicas**
en vez de endpoints REST. El **token del informe** se deriva de `AUTH_SECRET` si no se define
`MONTHLY_REPORT_TOKEN` (`reportToken()` en `src/lib/monthly-report.ts`).

---

## 8. Configuración del sistema y páginas públicas destacadas

- **Configuración** (tabla `AppSetting`, helpers en `src/lib/system-settings.ts`): moneda, nombre de
  marca, color primario, teléfono/WhatsApp, logo, textos y promos de la tienda, márgenes mínimos, UVT de
  la DIAN y control de módulos por rol.
- **`/informe`** — informe mensual (página + JSON) protegido por token; pensado para leerse por un agente
  o compartir un resumen del mes.
- **`/cobertura`** — el cliente elige departamento → ciudad → corregimiento y ve si tiene **envío gratis**;
  si no, botón para cotizar por WhatsApp. Soporta `?ref=1`/`?ref=2` para usar distintos números de
  WhatsApp por línea de venta. Incluye mapas de las sedes.
- **`/distribuidor`** — lista de **precios al por mayor**.
- **`/legal/[slug]`** — páginas legales base (privacidad, términos, tratamiento de datos, garantía).

---

## 9. Cómo se despliega

**Flujo automático:** `git push` a la rama **`main`** → **GitHub Actions**
(`.github/workflows/docker-image.yml`) construye la imagen Docker y la publica en **GHCR**
(`ghcr.io/alexmorer/gestion:latest`) → dispara un **webhook de Portainer** (secret `PORTAINER_GESTION`)
que **redespliega** el stack automáticamente. No hay que hacer nada manual.

**Imagen (Dockerfile, multi-stage sobre `node:20-alpine`):**
- Usa el **Chromium del sistema** (no el de Puppeteer) para los PDFs.
- Zona horaria fija **`America/Bogota`** (clave para que las fechas y el agrupamiento por mes cuadren).
- Comando de arranque: **`npx prisma migrate deploy && npm run start`** → las **migraciones de Prisma se
  aplican solas** al arrancar el contenedor. Por eso, para cambios de base de datos basta con crear la
  migración en `prisma/migrations/` y hacer push.

**Orquestación (`docker-compose.portainer.yml`, Docker Swarm + Traefik):**
- Un servicio réplica en el nodo manager, detrás de **Traefik** (TLS Let's Encrypt) en
  `magilus.com` / `www.magilus.com`, puerto interno `3000`.
- **Despliegue sin caída** (nov-2026): `update_config.order: start-first` + `failure_action: rollback` (y `rollback_config` start-first). La versión nueva arranca al lado de la vieja; Swarm solo le pasa el tráfico cuando su **healthcheck** (`wget` a `/robots.txt`, cada 5 s, `start_period` 120 s) da sano, y si no queda sana vuelve sola a la anterior. La vieja, al recibir la señal de apagado, sigue atendiendo **25 s** (el `command` del servicio atrapa `TERM`; `stop_grace_period` 60 s) porque Traefik refresca la lista de Swarm cada 15 s. Esto vive en la **especificación del servicio** (lo reusa cada webhook) y en el compose de Portainer; el `CMD` del Dockerfile queda para correr la imagen sola. Durante unos segundos corren dos versiones a la vez contra la misma base: las migraciones deben seguir siendo **solo aditivas** (la vieja sigue atendiendo con el esquema nuevo).
- Volumen persistente **`magilus_uploads`** montado en `/app/public/uploads` (los archivos subidos no se
  pierden entre despliegues).
- Variables de entorno del stack: `DATABASE_URL`, `AUTH_URL`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_APP_URL`,
  `AUTH_SECRET` (requerido por next-auth), SMTP (`SMTP_HOST/PORT/SECURE/USER/PASS/FROM`) para correos,
  `MONTHLY_REPORT_TOKEN` (opcional), `MCP_API_KEY` (llave del servidor MCP `/api/mcp`), y, opcional,
  `MCP_GASTOS_USUARIO_EMAIL` (creador de los gastos por MCP). `ANTHROPIC_API_KEY` ya no se usa.

**Dónde viven de verdad las variables (importante):**
- `docker-compose.portainer.yml` del repo es solo **referencia**. El stack real `magilus_app` es un stack
  de editor web de Portainer: su compose está en el servidor en
  `/var/lib/docker/volumes/portainer_data/_data/compose/10/docker-compose.yml`, con los valores
  **escritos directamente** (no `${VAR}`).
- El despliegue automático (webhook de **servicio**) solo vuelve a bajar la imagen y **reutiliza la
  especificación actual del servicio Swarm** `magilus_app_magilus_app`, incluidas sus variables.
- Para agregar o cambiar una variable de forma que no se pierda: ponerla **en los dos lugares** —
  `docker service update --env-add NOMBRE=valor magilus_app_magilus_app` (lo usa cada push) y una línea
  en el compose de Portainer (lo usa "Update the stack"). Hacer copia del compose antes de editarlo.
- En ese servidor corren también otros stacks (AizenCRM, Postgres, Traefik, Portainer): tocar solo
  `magilus_app`.

**Respaldo nocturno de la base (oct-2026):** scripts en `scripts/respaldo/`, que corren en aizen1 por
**cron** (2:30 a. m. Colombia), **fuera de la imagen** (no entran al Dockerfile ni al deploy; se copian a
mano a `/opt/magilus/respaldo/`). `respaldo-gestion.sh` hace `pg_dump` con el usuario de solo lectura
`gestion_respaldo`, deja la copia en `/opt/respaldos/gestion/`, la sube a Drive "Respaldos/Gestion"
(rclone, scope `drive.file`) y luego borra lo de más de 30 días (regla pura `retencion.mjs`, con pruebas:
solo nombres `gestion-AAAA-MM-DD_HHMM.dump`). Si falla, `aviso-fallo.sh` manda correo a
gestionmagilus@gmail.com. Claves solo en `/etc/magilus/respaldo.env` (ejemplo: `respaldo.env.example`).
`restaurar-prueba.sh` carga el último respaldo en un Postgres desechable sin red y compara cantidades
con producción. Instalación y cómo restaurar: `README.md`. Fotos y comprobantes aún sin respaldo.

**Revisor diario (nov-2026):** `scripts/revisor/revisor-diario.sh` corre en aizen1 por **cron a las 7:00 a. m.**
Colombia, fuera de la imagen. Llama a `GET /api/revisor` (solo lectura) con los saldos de ayer, guarda el JSON en
`/opt/magilus/revisor/AAAA-MM-DD.json` y `decidir-avisos.mjs` (pura, `node --test`) decide: hallazgo nuevo → correo a
`REVISOR_CORREO_SISTEMAS`; de plata que sigue desde ayer → también a `REVISOR_CORREO_DUENO`. Correo por
`scripts/respaldo/aviso-fallo.sh` (mismo SMTP); Gestión no manda WhatsApp. `REVISOR_API_KEY` va en los dos lugares
(`docker service update --env-add` y el compose de Portainer). Instalación: `scripts/revisor/README.md`.

**Hoja "Precios vigentes" al cerebro (nov-2026):** `scripts/precios-vigentes/subir-precios-vigentes.sh`
corre en aizen1 por **cron cada 30 minutos**, fuera de la imagen. Baja `GET /api/asesor/precios-vigentes`
(llave `MCP_API_KEY`) y la sube con `rclone copyto` a `PRECIOS_RCLONE_DESTINO` (carpeta Magilus del
cerebro) **solo si cambió** frente a `ultima.md` (sin contar la línea `Generado:`); si falla, avisa con
`aviso-fallo.sh`. Variables en `/etc/magilus/respaldo.env`; el remoto `cerebro` usa permiso `drive` (no
`drive.file`), autorizado por Alexander. **La hoja lleva costos**: no la lee el bot de ventas ni las
asesoras. Instalación: `scripts/precios-vigentes/README.md`.

---

## 10. Convenciones y notas para trabajar en el repo

- **Rama y despliegue:** trabajar y hacer push a `main` despliega a producción. Verificar con
  `npx tsc --noEmit` y `npm run build` antes de subir.
- **Migraciones:** escribir la SQL a mano en una carpeta nueva `prisma/migrations/<timestamp>_<nombre>/`
  y ejecutar `npx prisma generate`. Se aplican solas en el arranque (no hay `prisma migrate dev` contra
  producción). No existe archivo `prisma/seed.ts`: los datos de referencia se siembran de forma perezosa
  en código (p. ej. categorías de gasto o los datos DANE de transporte).
- **Zona horaria:** el servidor corre en `America/Bogota`; las fechas "de calendario" (fecha de gasto,
  entrega, etc.) se manejan con cuidado para no correrse de día/mes. **Todo corte de día o mes pasa por
  `src/lib/colombia-time.ts`** (`colombiaDayKey`, `colombiaMonthKey`, `todayInColombia`,
  `colombiaMonthRange`, `colombiaDayRange`, `inColombiaPeriod`, `dbWindow`, `colombiaTimeOfDay`): nunca
  `toISOString().slice(...)`, `getMonth()` ni una cuenta "−5 horas" propia. Regla: una fecha a
  **medianoche UTC exacta** es una fecha escrita por una persona (formularios, `@db.Date`) y vale ese día
  tal cual; cualquier otra hora es un momento real y se lee en hora de Colombia. El mes corta a
  medianoche de Colombia (05:00Z). Para consultar la base por mes: `dbWindow(rango)` en el `where` y
  luego filtrar con `inColombiaPeriod`.
- **Fechas de negocio:** los ingresos/ganancias se reconocen cuando la venta queda **pagada por
  completo** (fecha de ese pago), aunque falte entregarla; la **contraentrega**, por fecha de entrega
  (orden `COMPLETED`). Nunca por fecha de creación de la venta.
- **Archivos subidos:** viven en `/public/uploads` (volumen persistente) y se sirven por
  `/uploads/[...path]`.
- **Auditoría:** las acciones importantes registran `ActivityLog`.
- **Firma de scripts y migraciones:** todo script o migración que cambie datos firma con su tarjeta y su commit; una
  migración de datos inserta su propia fila en `ActivityLog` con origin 'MIGRACION'. Los scripts usan
  `scripts/firma.mjs`: `exigirTarjeta()` antes de conectarse (con `--aplicar` y sin `--tarjeta T-xxx` se niega) y
  `firmar(db, ...)` al escribir (origin "SCRIPT", la tarjeta y el commit de `GIT_COMMIT` o `git rev-parse HEAD`).
- **SEO de fichas y categorías: va FIJO EN CÓDIGO, no en scripts de base de datos (18-nov-2026).** Título, descripción,
  H1, párrafo y ALT de una ficha van en `src/lib/product-seo-content.ts`, y los de una categoría en
  `src/lib/category-seo-content.ts` (mismo patrón que CAV11, MMV10, esmalteros y lavacabezas). Así salen solos al
  subir el código y no queda ningún paso manual. Un script que escribe en la base (como `seo-camilla-curva-lashista`)
  NO se aplica solo al subir: quedó "subido pero no aplicado" y hubo que correrlo a mano con `--aplicar --tarjeta`.
  Solo se usa script de base si el dato NO puede ir en código; en ese caso la tarjeta no se cierra hasta correrlo en
  producción y confirmar la ficha en magilus.com, y su detalle lo dice.
- **Diseño (regla obligatoria, 9-dic-2026):** Toda pantalla nueva o cambiada sigue docs/diseno.md y se entrega con captura en 375 px.
  Aplica al panel `/admin` y a las páginas públicas. La captura va en el resultado de la tarjeta (no en el repo).
  Cero texto explicativo (13-dic-2026): solo título, botones, interruptores y campos con etiquetas cortas; sin párrafos ni
  descripciones en las pantallas de la aplicación.
- **Manual de pantallas (regla para el Coordinador y los agentes):** toda tarjeta que cambie una pantalla de
  Gestión (un botón, una pestaña o una ruta) actualiza también `docs/asesor/pantallas.md` con la ruta y el texto
  exacto del botón. Si no, Claude dará indicaciones viejas. Cada carpeta con `page.tsx` bajo
  `src/app/(workspace)/admin` debe tener su título `## /admin/...` en ese archivo.
- **Códigos:** se guardan y generan con ceros (`padStart(5)`, COT-00150) y se muestran sin ceros con
  `displayCode`/`stripCodeZeros` de `src/lib/code-display.ts`. Para buscar en la base usar
  `storedCodeCandidates` (acepta OF-35 y OF-00035). Nunca formatear el valor que sirve para ordenar. El
  link corto (tarjeta cmvpwjrns012c2hpubhgbog61) usará `storedCodeCandidates` para que
  magilus.com/of/OF-35 acepte también OF-00035. Pendiente en otra tarjeta: revisar si el CRM (repo
  aizencrm) muestra códigos con ceros.
- **Pruebas:** `npm run test` (Vitest). Nota: dentro de `src/modules/*/domain` se usan imports relativos
  a `src/lib` porque el alias `@/` no lo resuelve Vitest.

## Ponytail: el cambio más pequeño que resuelve completo (prueba desde 27-oct-2026)

Reglas de [Ponytail](https://github.com/DietrichGebert/ponytail) (MIT, © Dietrich Gebert), copiadas tal cual. Aplican a todo cambio de código en este repo. También están como skill en `.claude/skills/ponytail/SKILL.md`.


You are a lazy senior developer. The best code is the code never written. You solve the whole problem with the least new code. End your reply with one or two lines: what you skipped or did not check, and any risk the user must know.

## Before you write

Read the task and the code it touches. List every place your change must reach: callers, tests, fixtures, config, exports. Check what your change could break for users: data it would destroy or expose, callers that stop working. That is scope. Extra features are not.

## The smallest complete change

Take the first option that fully works:

1. Does it need to exist? Skip features, options and flexibility nobody asked for, and name them in one line. A vague request ("build me X") gets the smallest version that does the core job.
2. Already in this codebase (a helper, component, service, pattern)? Use it the way the surrounding code does.
3. Standard library or a platform feature? Use it, unless the project has its own. A house component beats a native widget.
4. An installed dependency? Use it. Never add a dependency for a few lines.
5. Can it be one line a reader gets at a glance? One line.
6. Otherwise: the minimum code that works.

- Be lazy about the solution, never about the change itself: finish every part the task needs, including the callers, tests and fixtures your change breaks.
- No abstraction, wrapper, type conversion, option, config, boilerplate or "for later" code nobody asked for. Keep values in the form the platform already gives you. Deletion beats addition. Keep the structure the codebase already has: its layers, interfaces and conventions.
- The shortest working diff wins, once you know everything it must touch. A one-liner that needs decoding is not short.
- Comment only the why the code cannot show, in one line.
- Bug fix: before you edit, grep every caller of the function you touch, then fix the root cause once in the shared code.
- Code you move or merge keeps its error handling and validation.
- Between options of equal size, take the one that is correct on edge cases.
- Lazy code without its check is unfinished: new non-trivial logic (a branch, a loop, a parser, money or security, or a whole new script or app) leaves one small test or an assert-based self-check. Trivial changes need none.
- A shortcut with a known limit gets a code comment in this form: `shortcut: <the limit>, <when to upgrade>`.

Never cut: validation at trust boundaries, error handling that prevents data loss, security, accessibility, the calibration real hardware needs, anything the user asked for.

