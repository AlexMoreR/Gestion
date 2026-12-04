// Páginas locales de cada sede (propuesta SEO 2-dic-2026, aprobada por Alexander): /muebles-peluqueria-cali
// y /muebles-peluqueria-bogota. Textos fijos en código, como lash-camillas-page.ts.
// Ojo: el envío gratis vive en /admin/transporte (base). Si ahí cambia Cali, Bogotá, la Sabana o las
// capitales, este texto queda viejo: hay que cambiarlo a mano aquí.

import type { CategorySeoSegment } from "./category-seo-content";
import { FACTORY_POINTS, type FactoryPoint } from "./factory-points";
import type { ProductFaqItem } from "./product-landing";
import { SPA_UNAS_LINK_TEXT, SPA_UNAS_PATH } from "./spa-unas-page";

export type SedeKey = "cali" | "bogota";

export type SedePageContent = {
  point: FactoryPoint;
  /** Título completo en Google (ya trae la marca; va como `absolute`). */
  title: string;
  /** Descripción en Google (máx. 155 caracteres). */
  description: string;
  h1: string;
  /** Un segmento con href es un enlace interno. */
  paragraphs: CategorySeoSegment[][];
  /** Visibles en la página, sin FAQPage (Google ya no lo muestra a tiendas). */
  faq: ProductFaqItem[];
};

/** Las dos sedes atienden igual (dato de Alexander, 2-dic-2026). */
export const SEDE_HOURS_TEXT = "Lunes a sábado de 8 a. m. a 6 p. m. Domingo cerrado.";

export const SEDE_OPENING_HOURS_SCHEMA = [
  {
    "@type": "OpeningHoursSpecification",
    dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    opens: "08:00",
    closes: "18:00",
  },
];

/** Condición del envío gratis: va siempre junto a la palabra "gratis" (lo revisa la prueba). */
export const FREE_SHIPPING_CONDITION = "50 % para fabricar y 50 % antes de despachar, o el total por adelantado";

export const SEDE_PAGES: Record<SedeKey, SedePageContent> = {
  cali: {
    point: FACTORY_POINTS[0],
    title: "Muebles para peluquería y barbería en Cali | Magilus",
    description:
      "Fábrica de muebles para peluquería, barbería y spa en Cali: sillas hidráulicas, lavacabezas, tocadores y camillas. Garantía de 1 año. Cotiza por WhatsApp.",
    h1: "Muebles para peluquería y barbería en Cali",
    paragraphs: [
      [
        "En Cali está nuestra sede principal: carrera 27 # 72X-25, barrio Omar Torrijos. Somos fábrica de muebles para peluquería, barbería y spa, y cada pieza se hace sobre pedido, con el color y el tapizado que escojas para tu salón. Nuestro horario de atención es de lunes a sábado de 8 a. m. a 6 p. m.; el domingo está cerrado.",
      ],
      [
        "Si estás montando o renovando una barbería en Cali, empieza por las ",
        { text: "sillas hidráulicas", href: "/sillas-hidraulicas" },
        ": suben, bajan y giran para cortar y afeitar cómodo, y además del año de garantía de fábrica tienen 5 años de garantía en el sistema hidráulico. Para el puesto de lavado tenemos ",
        { text: "lavacabezas en fibra de vidrio", href: "/lavacabezas-fibra-de-vidrio" },
        " y ",
        { text: "lavacabezas en porcelana", href: "/lavacabezas-en-porcelana" },
        ", si prefieres una poceta más pesada. Completa el espacio con ",
        { text: "tocadores para peluquería", href: "/tocadores-camerino" },
        " y ",
        { text: "auxiliares de peluquería", href: "/auxiliares-de-peluqueria" },
        " para tener tijeras, máquinas y cepillos a la mano.",
      ],
      [
        "Si en tu salón también hay una cabina de estética o de pestañas, mira los ",
        { text: "combos de camillas", href: "/combo-de-camillas" },
        " y las ",
        { text: "camillas para pestañas", href: "/camilla-para-pestanas" },
        ".",
      ],
      [
        `El envío dentro de Cali es gratis si pagas ${FREE_SHIPPING_CONDITION}. Con esa misma forma de pago también es gratis a Bogotá, a los municipios de la Sabana y a capitales del interior como Pereira, Armenia, Manizales, Ibagué y Medellín. La Costa Caribe, el Chocó, Urabá y Arauca se cotizan, y no llegamos a San Andrés, Leticia, Inírida, Mitú ni Bahía Solano. Si estás en Jamundí, Palmira, Yumbo u otro municipio del Valle del Cauca, confirma el tuyo en la página de `,
        { text: "cobertura", href: "/cobertura" },
        " antes de comprar.",
      ],
      [
        "Entregamos en 20 días hábiles desde el pago, y la fabricación toma máximo 2 semanas. Para cotizar, escríbenos por WhatsApp con el producto, la cantidad y el color; una asesora te responde con el precio.",
      ],
    ],
    faq: [
      {
        question: "¿Dónde queda la sede de Magilus en Cali?",
        answer:
          "En la carrera 27 # 72X-25, barrio Omar Torrijos. Es nuestra sede principal, con horario de lunes a sábado de 8 a. m. a 6 p. m., y todos los pedidos se cotizan por WhatsApp.",
      },
      {
        question: "¿El envío dentro de Cali es gratis?",
        answer: `Sí, pagando ${FREE_SHIPPING_CONDITION}. Para otros municipios del Valle consulta la página de cobertura.`,
      },
      {
        question: "¿Qué garantía tienen las sillas hidráulicas?",
        answer:
          "1 año de garantía de fábrica y 5 años en el sistema hidráulico. Los muebles sin sistema hidráulico tienen 1 año de garantía.",
      },
    ],
  },
  bogota: {
    point: FACTORY_POINTS[1],
    title: "Muebles para spa y barbería en Bogotá, de fábrica | Magilus",
    description:
      "Punto de fábrica en Bogotá: camillas para spa, poltronas, muebles de manicura, sillas hidráulicas y lavacabezas, hechos sobre pedido. Cotiza por WhatsApp.",
    h1: "Muebles para spa, barbería y peluquería en Bogotá",
    paragraphs: [
      [
        "En Bogotá tenemos punto de fábrica en la Calle 11 # 28-33, piso 3, barrio El Ricaurte, con horario de lunes a sábado de 8 a. m. a 6 p. m. (domingo cerrado). Aquí no manejamos mobiliario de exhibición: todo se fabrica sobre pedido, según lo que necesita cada cliente, así que eliges el modelo del catálogo, el color y el tapizado antes de que empecemos.",
      ],
      [
        "Para spas, cabinas de estética y lashistas fabricamos ",
        { text: "camillas para spa y masaje", href: "/camilla" },
        ". La ",
        { text: "camilla hidráulica", href: "/camilla/camilla-hidraulica-cav16" },
        " sube y baja para que trabajes a tu altura y tiene 5 años de garantía en el sistema hidráulico. Los ",
        { text: "combos de camillas", href: "/combo-de-camillas" },
        " reúnen la camilla con sus auxiliares del mismo color, y para manicure y pedicure tenemos ",
        { text: "poltronas tipo spa", href: "/poltronas-tipo-spa" },
        ". Si tienes salón de uñas, mira las ",
        { text: "mesas de manicura", href: "/mesa-manicura" },
        ", los ",
        { text: "butacos para mani y pedi", href: "/butacos-mani-y-pedy" },
        " y las ",
        { text: "tarimas para pedicure", href: "/tarimas-pedicure" },
        ", o todos los ",
        { text: SPA_UNAS_LINK_TEXT, href: SPA_UNAS_PATH },
        " juntos.",
      ],
      [
        "Para barberías y peluquerías también hacemos ",
        { text: "sillas hidráulicas", href: "/sillas-hidraulicas" },
        " y ",
        { text: "lavacabezas", href: "/lavacabezas-fibra-de-vidrio" },
        ".",
      ],
      [
        `Dentro de Bogotá y en los 13 municipios de la Sabana el envío es gratis pagando ${FREE_SHIPPING_CONDITION}. Con esa forma de pago también es gratis a Cali y a capitales como Tunja, Villavicencio, Bucaramanga y Neiva; la Costa Caribe, el Chocó, Urabá y Arauca se cotizan. Si estás en Soacha, Chía, Mosquera u otro municipio, confirma el tuyo en la página de `,
        { text: "cobertura", href: "/cobertura" },
        ".",
      ],
      [
        "Te entregamos en 20 días hábiles desde el pago, y la fabricación toma máximo 2 semanas. Cada mueble tiene 1 año de garantía de fábrica. Escríbenos por WhatsApp, cuéntanos qué vas a montar y una asesora te arma la cotización.",
      ],
    ],
    faq: [
      {
        question: "¿Puedo ver los muebles en el punto de fábrica de Bogotá?",
        answer:
          "En Bogotá no manejamos mobiliario de exhibición: todo se fabrica sobre pedido. Las fotos, medidas y precios están en cada ficha y la asesora te resuelve dudas por WhatsApp.",
      },
      {
        question: "¿Cuánto se demora mi pedido en Bogotá?",
        answer: "20 días hábiles desde el pago. La fabricación toma máximo 2 semanas.",
      },
      {
        question: "¿Cómo pago para tener el envío gratis en Bogotá?",
        answer: `Pagando ${FREE_SHIPPING_CONDITION}. Confirma tu municipio en la página de cobertura.`,
      },
    ],
  },
};
