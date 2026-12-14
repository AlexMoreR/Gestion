# Sistema de interfaz

Esta guía guarda decisiones de diseño para mantener la aplicación consistente en futuras sesiones.

## Principios

- Usar los componentes existentes tipo shadcn de `src/components/ui` antes de crear controles propios.
- No inventar diseños nuevos si ya existe un patrón en la aplicación.
- Mantener las pantallas administrativas compactas, claras y pensadas para trabajo diario.
- Las cinco reglas fijas de diseño (celular a 390 px primero, solo shadcn y colores del tema, cero texto explicativo, un solo botón principal, abrir la pantalla de verdad antes de aprobar) están escritas una sola vez en `docs/diseno.md`; esta guía no las repite.
- No usar textos de ejemplo visibles cuando un placeholder directo resuelve mejor el campo.

## Español visible

- Todo texto visible debe ir en español correcto, con tildes y ñ cuando correspondan.
- Usar `año`, nunca `anio`.
- Usar `inválido`, `límite`, `todavía`, `reparación`, `órdenes`, `línea`, `ítem`.
- Revisar mensajes de error, placeholders, botones y labels antes de cerrar un cambio.

## Formularios

- En móvil, preferir formularios compactos cuando el usuario necesita registrar datos rápido.
- Dentro de un modal, no envolver todo el formulario en otra card; el modal debe ser el contenedor principal.
- En abonos a proveedores, ubicar `Cuenta` debajo de la fecha para evitar campos apretados en móvil.
- Cuando se quiten labels visibles para compactar un formulario, mantener `aria-label` en cada campo.
- Las fotos o comprobantes deben ser pequeños y funcionales, no dominar el formulario.
- Usar iconos de `lucide-react` dentro de botones y labels cuando ya se usa ese patrón.
- Los campos de dinero deben usar `MoneyInput` para mantener el formato de pesos.
- Las fechas deben usar `DatePicker` para mantener el mismo comportamiento visual.

## Proveedores

- El botón `+` de la cuenta del proveedor debe abrir acciones: `Balance`, `Registrar movimiento` y `Registro manual`.
- `Registrar movimiento` es solo para abonos; `Registro manual` debe abrir un modal separado para cargos manuales.
- En abonos a proveedores, mostrar `Debe`, `Abona` y `Queda` solo en el resumen inferior del modal, no dentro de cada card de línea.
- Agregar o editar líneas de abono desde un modal secundario con orden/cargo, monto y saldo calculado.
- Mostrar las líneas guardadas como cards resumidas, editables al hacer clic, con el icono de basura arriba a la derecha.
- Permitir seleccionar orden o cargo antes de abonar.
- Bloquear visualmente y validar en servidor cuando el abono supera el saldo pendiente.
- Mantener la opción de abono general, pero dejar claro que no está ligado a una orden.
- No mostrar avisos inferiores redundantes como `Adjunta el comprobante` o `Selecciona la cuenta`; el botón deshabilitado y los campos ya comunican el estado.

## Cotizaciones

- En el link público y en el PDF de cotización, los combos deben mostrarse como una sola línea.
- Para combos, usar el nombre y código real del producto combo guardado en `comboName` y `comboCode`; no inventar códigos `CMB`.
- Para combos, mostrar la imagen del producto combo real; no usar la imagen de sus componentes internos salvo como último recurso.
- No mostrar los componentes internos del combo como productos separados en tablas visibles al cliente.

## DIAN

- Los topes o datos de DIAN pertenecen a `Mi negocio`.
- No mostrar información de DIAN en balances salvo que el usuario lo pida explícitamente.
