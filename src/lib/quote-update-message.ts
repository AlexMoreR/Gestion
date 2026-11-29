// Mensaje a la clienta cuando se edita su cotización con venta (nov-2026). Gestión no le escribe sola: la
// vendedora toca «Enviar a la clienta por WhatsApp» y WhatsApp abre con este texto ya escrito.
import { displayCode } from "./code-display";
import { whatsAppDigits } from "./order-delivery-info";

const cop = (valor: number) => `$${Math.round(valor).toLocaleString("es-CO")}`;

export function mensajeCotizacionActualizada(datos: {
  code: string;
  total: number;
  abonado: number;
  linkCotizacion: string;
  linkFactura: string;
}): string {
  const saldo = Math.round((datos.total - datos.abonado) * 100) / 100;
  const saldoTexto = saldo >= 0 ? `Saldo pendiente: ${cop(saldo)}` : `Saldo a tu favor: ${cop(-saldo)}`;
  return [
    `Hola, actualizamos tu pedido ${displayCode(datos.code)}.`,
    `Nuevo total: ${cop(datos.total)}`,
    `Abonado: ${cop(datos.abonado)}`,
    saldoTexto,
    `Tu cotización: ${datos.linkCotizacion}`,
    `Tu factura (desde ahí descargas el PDF): ${datos.linkFactura}`,
  ].join("\n");
}

/** Enlace wa.me al celular de la clienta con el mensaje; sin celular, null (no hay a quién mandarlo). */
export function enlaceWhatsAppClienta(telefono: string | null | undefined, mensaje: string): string | null {
  const digitos = whatsAppDigits(telefono);
  if (digitos.length < 10) return null;
  return `https://wa.me/${digitos}?text=${encodeURIComponent(mensaje)}`;
}
