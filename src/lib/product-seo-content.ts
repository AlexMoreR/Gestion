// Textos SEO fijos por enlace de ficha de producto (tarjetas q5lxmbrr y 1xkd5nop, Search Console nov-2026).
// Si una ficha está aquí, este texto gana sobre el seoTitle/seoDescription que se escriba en
// /admin/productos: para editarlo hay que cambiar este archivo.

import type { CategorySeoSegment } from "./category-seo-content";
import { LASH_CAMILLAS_LINK_TEXT, LASH_CAMILLAS_PATH } from "./lash-camillas-page";

export type ProductSeoContent = {
  /** Título en Google sin la marca (el layout le pega "| Magilus"). */
  title: string;
  /** Descripción en Google y en la vista previa al compartir (máx. 155 caracteres). */
  description: string;
  /** H1 propio; sin él, la ficha deja su título de siempre. */
  h1?: string;
  /** Párrafo de arriba de "Medidas y detalles"; un segmento con href es un enlace interno. */
  paragraph: CategorySeoSegment[];
  /** ALT propio de las fotos de la galería; sin él, el nombre del producto. */
  imageAlt?: string;
};

const PRODUCT_SEO_CONTENT: Record<string, ProductSeoContent> = {
  "camilla-fija-de-madera-con-cajones-cav11": {
    title: "Camilla fija de madera con cajones para masajes",
    description:
      "Camilla fija de madera con cajones, hecha por Magilus en Cali y Bogotá para spa, masajes y estética. Mira fotos, medidas y precio y cotiza por WhatsApp.",
    h1: "Camilla fija de madera con cajones para masajes",
    paragraph: [
      "En Magilus fabricamos esta camilla fija de madera con cajones en nuestros talleres de Cali y Bogotá, pensada para spas, cabinas de masaje, centros de estética y profesionales independientes. Es una camilla de madera firme y estable: como no se pliega, se queda en su lugar sesión tras sesión y le da a tu cabina una imagen sólida y profesional. Como camilla fija para masajes, te deja trabajar con comodidad en masajes relajantes, tratamientos faciales y corporales, depilación o limpieza facial. Y por ser una camilla con cajones, tienes a la mano toallas, aceites, cremas y herramientas sin necesidad de un mueble extra, algo que se agradece en las cabinas pequeñas. Abajo encuentras las fotos y las medidas. Si quieres comparar con otros modelos, mira todas nuestras ",
      { text: "camillas para spa y masaje", href: "/camilla" },
      ". Escríbenos por WhatsApp y te asesoramos para escoger la camilla ideal para tu trabajo.",
    ],
  },
  // Tarjeta 5v4uybzi: la ficha CAV12 subió en Search Console sin texto propio.
  "camilla-para-spa-en-madera-cav12": {
    title: "Camilla para spa en madera para masajes",
    description:
      "Camilla para spa en madera, hecha por Magilus en Cali y Bogotá para masajes, faciales y estética. Mira fotos y medidas y cotiza por WhatsApp.",
    h1: "Camilla para spa en madera",
    paragraph: [
      "En Magilus hacemos esta camilla para spa en madera en nuestros talleres de Cali y Bogotá, pensada para spas, cabinas de masaje, centros de estética y profesionales independientes. Es una camilla de madera que le da a tu cabina un aspecto cálido y natural, ideal si buscas un espacio que transmita calma desde que tu clienta entra. Como camilla para masajes, te acompaña en masajes relajantes, tratamientos faciales y corporales, limpieza facial y depilación, para que trabajes con comodidad en cada sesión. Mira las fotos y las medidas en esta página y compárala con las demás ",
      { text: "camillas para spa y masaje", href: "/camilla" },
      ". Si prefieres ajustar la altura según el tratamiento, mira también la ",
      { text: "camilla hidráulica", href: "/camilla/camilla-hidraulica-cav16" },
      ". Escríbenos por WhatsApp y una asesora te ayuda a escoger la camilla ideal para tu trabajo.",
    ],
  },
  "camilla-hidraulica-cav16": {
    title: "Camilla hidráulica de 3 cuerpos para spa y estética",
    description:
      "Camilla hidráulica de 3 cuerpos con espaldar y reposapiés ajustables, para spa, estética y pestañas. Mira fotos y medidas y cotiza por WhatsApp.",
    h1: "Camilla hidráulica de 3 cuerpos",
    paragraph: [
      "La camilla hidráulica de 3 cuerpos de Magilus sube y baja con su sistema hidráulico, así trabajas a la altura correcta y cuidas tu espalda en cada sesión. Su espaldar y su reposapiés son ajustables, para acomodar a cada clienta según el tratamiento. Está tapizada en cuero sintético y se apoya en una base metálica resistente. Es una camilla hidráulica para spa y estética que sirve para faciales, extensiones de pestañas y depilación. Mira las fotos en esta página y compárala con nuestras ",
      { text: "camillas para spa y masaje", href: "/camilla" },
      ", o si te dedicas a las pestañas, con la ",
      { text: "camilla curva para lashista", href: "/camilla/camilla-curva-lashista-cav14" },
      ". Escríbenos por WhatsApp y una asesora te ayuda a elegir.",
    ],
  },
  // Tarjeta x9f4xy1n: la ficha apunta a "camilla curva"; "camilla para pestañas" es de la página /camilla-para-pestanas.
  // Tarjeta y8n62fr0: CTR 0 % en "camilla curva", "camilla lashista" y "camilla curva para pestañas"; H1 distinto
  // al de /camilla-para-pestanas para que no compitan.
  "camilla-curva-lashista-cav14": {
    title: "Camilla curva lashista para pestañas CAV14",
    description:
      "Camilla curva para pestañas: la camilla lashista CAV14, hecha en Cali y Bogotá. Mira fotos, medidas y precio y cotiza por WhatsApp.",
    h1: "Camilla curva lashista",
    imageAlt: "Camilla curva lashista para pestañas CAV14",
    paragraph: [
      "La camilla curva de Magilus está pensada para lashistas y cabinas de extensiones de pestañas, lifting y diseño de cejas. Su forma curva acompaña el cuerpo de tu clienta, que se queda recostada y relajada durante toda la sesión, mientras tú trabajas cómoda desde la cabecera, cerca de sus ojos y sin forzar la espalda. Es una camilla curva para pestañas de fábrica: la hacemos en nuestros talleres de Cali y Bogotá y te ayudamos a escoger el color que combine con tu estudio. Como camilla lashista, le da a tu espacio una imagen profesional desde el primer día, tanto si estás montando tu primer puesto como si quieres renovar el que ya tienes. Mira las fotos y las medidas en esta página y compárala con las demás ",
      { text: "camillas para spa y masaje", href: "/camilla" },
      ", o mira todas nuestras ",
      { text: LASH_CAMILLAS_LINK_TEXT, href: LASH_CAMILLAS_PATH },
      " en un solo lugar. Si quieres montar tu cabina completa, revisa los ",
      { text: "combos de camillas", href: "/combo-de-camillas" },
      " o el ",
      { text: "combo de camilla curva y silla neumática", href: "/camilla/camilla-curva-silla-neumatica-cmb02" },
      ", pensado para lashistas. Escríbenos por WhatsApp y una asesora te ayuda a elegir.",
    ],
  },
  // Tarjeta 14wn7yep: suma "mesa manicurista", "mesa para manicure" y el enlace a /tarimas-pedicure.
  "mesa-manicura-mmv10": {
    title: "Mesa manicurista: mesa de manicura doble esmaltero",
    description:
      "Mesa para manicure con doble esmaltero, hecha por Magilus en Cali y Bogotá: tu mesa manicurista. Mira fotos, medidas y precio y cotiza por WhatsApp.",
    paragraph: [
      "La mesa de manicura con doble esmaltero de Magilus está pensada para salones de uñas, spas y manicuristas que quieren trabajar con todo a la mano. Sus dos esmalteros dejan los esmaltes a la vista y ordenados por color, así tu clienta escoge rápido y tú no pierdes tiempo buscando entre cajas. Es una mesa manicura de fábrica: la hacemos en nuestros talleres de Cali y Bogotá y te ayudamos a escoger el color que combine con tu salón. Si buscas una mesa manicurista o una mesa para manicure que se vea profesional desde el primer día, esta mesa para uñas sirve tanto para montar tu primer puesto como para renovar el que ya tienes. Mira las fotos y las medidas en esta página y compárala con los demás modelos de nuestras ",
      { text: "mesas de manicura", href: "/mesa-manicura" },
      ". Si quieres más espacio para tu colección de colores, combínala con uno de nuestros ",
      { text: "esmalteros", href: "/esmalteros" },
      ". Si también ofreces pedicure, mira nuestras ",
      { text: "tarimas para pedicure", href: "/tarimas-pedicure" },
      ". Escríbenos por WhatsApp y una asesora te ayuda a elegir.",
    ],
  },
  "mesa-manicura-mmv03": {
    title: "Mesa de manicura sencilla de fábrica",
    description:
      "Mesa de manicura sencilla, hecha por Magilus en Cali y Bogotá para manicuristas y salones de uñas. Mira fotos, medidas y precio y cotiza por WhatsApp.",
    h1: "Mesa de manicura sencilla",
    paragraph: [
      "La mesa de manicura sencilla de Magilus es ideal para empezar o para espacios pequeños: te da un puesto de trabajo cómodo y ordenado sin ocupar mucho lugar en tu salón. Es una mesa para uñas de fábrica, hecha en nuestros talleres de Cali y Bogotá para manicuristas independientes, salones de uñas y spas que quieren atender con buena imagen desde el primer día. Como mesa manicura de diseño sencillo, se acomoda fácil en un local, en una habitación o en un rincón de tu casa, y te ayudamos a escoger el color que combine con tu espacio. Mira las fotos y las medidas en esta página y compárala con los demás modelos de nuestras ",
      { text: "mesas de manicura", href: "/mesa-manicura" },
      "; si quieres tener tus colores a la vista y bien ordenados, combínala con uno de nuestros ",
      { text: "esmalteros", href: "/esmalteros" },
      ". Escríbenos por WhatsApp y una asesora te ayuda a elegir la mesa que mejor se adapta a tu trabajo.",
    ],
  },
  // Tarjeta 4hdnbxvx: "tres" en letras porque los textos SEO de las mesas no llevan cifras.
  "mesa-manicura-mmv004": {
    title: "Mesa de manicura con tres cajones y esmaltera",
    description:
      "Mesa de manicura con tres cajones y esmaltera, hecha por Magilus en Cali y Bogotá para salones de uñas. Mira fotos, medidas y precio y cotiza por WhatsApp.",
    h1: "Mesa de manicura con tres cajones y esmaltera",
    paragraph: [
      "La mesa de manicura con tres cajones y esmaltera de Magilus está pensada para manicuristas, salones de uñas y spas que quieren trabajar con todo a la mano. En sus cajones guardas limas, cutícula, algodón y herramientas, y en la esmaltera dejas tus colores a la vista para que tu clienta escoja rápido. Es una mesa manicura de fábrica: la hacemos en nuestros talleres de Cali y Bogotá y te ayudamos a escoger el color que combine con tu salón. Si buscas una mesa para uñas ordenada y con buena imagen, este modelo sirve tanto para montar tu primer puesto como para renovar el que ya tienes. Mira las fotos y las medidas en esta página y compárala con los demás modelos de nuestras ",
      { text: "mesas de manicura", href: "/mesa-manicura" },
      "; si tu colección de colores crece, combínala con uno de nuestros ",
      { text: "esmalteros", href: "/esmalteros" },
      ". Escríbenos por WhatsApp y una asesora te ayuda a elegir.",
    ],
  },
  "tarima-para-pedicure-tpv01": {
    title: "Tarima para pedicure de 1 puesto con puf, de fábrica",
    description:
      "Tarima para pedicure de 1 puesto con brazos y puf, hecha por Magilus en Cali y Bogotá. Mira fotos, medidas y precio y cotiza por WhatsApp.",
    h1: "Tarima para pedicure de 1 puesto con puf",
    paragraph: [
      "La tarima para pedicure de 1 puesto de Magilus está pensada para salones de uñas, spas y pedicuristas que quieren ofrecer un servicio cómodo y con buena imagen. Tu clienta se sienta en un puesto con brazos, bien apoyada y relajada mientras le atienden los pies, y la pedicurista trabaja sentada en el puf, a la altura de los pies, sin forzar la espalda. Es una tarima de pedicure de fábrica: la hacemos en nuestros talleres de Cali y Bogotá y tú escoges el color que combine con tu salón. Mira las fotos y las medidas en esta página y compárala con las demás ",
      { text: "tarimas para pedicure", href: "/tarimas-pedicure" },
      "; si necesitas más asientos para tu equipo, revisa también nuestros ",
      { text: "butacos mani y pedy", href: "/butacos-mani-y-pedy" },
      ". Escríbenos por WhatsApp y una asesora te ayuda a elegir.",
    ],
  },
  // Tarjeta gvxgzvsy: combos de camilla sin texto propio. La llave es el slug guardado en la ficha, que
  // puede traer el código viejo de 2 dígitos (cmb05, no cmb005): confirmarlo en el sitemap de magilus.com.
  // Propuesta SEO fichas más vendidas, tanda 1 (2-dic-2026): CMB005, CAV003, SNV009 y LCF002.
  "combo-camilla-divan-cmb05": {
    title: "Combo camilla diván con escalerilla y carrito",
    description:
      "Combo camilla diván con silla auxiliar giratoria, escalerilla de 2 pasos y carrito de 3 niveles. Hecho en Cali y Bogotá. Cotiza por WhatsApp.",
    h1: "Combo camilla diván con escalerilla y carrito",
    paragraph: [
      "El combo camilla diván de Magilus trae en una sola compra lo que usas todos los días en tu cabina: camilla fija tipo diván, silla auxiliar giratoria, escalerilla de 2 pasos y carrito auxiliar de 3 niveles, todo del mismo color. Es nuestro combo de camilla más vendido. Lo fabricamos en Cali y Bogotá. Compáralo con los demás ",
      { text: "combos de camillas", href: "/combo-de-camillas" },
      " y escríbenos por WhatsApp.",
    ],
  },
  "camilla-portatil-cav03": {
    title: "Camilla portátil de aluminio tipo maleta",
    description:
      "Camilla portátil en aluminio tipo maleta: 180 cm de largo, 60 cm de ancho y 70 cm de alto. Para spa y masaje. Mira fotos y cotiza por WhatsApp con Magilus.",
    h1: "Camilla portátil de aluminio tipo maleta",
    paragraph: [
      "La camilla portátil de Magilus tiene estructura en aluminio y se lleva como una maleta, así la cargas contigo de un lugar a otro. Mide 180 cm de largo, 60 cm de ancho y 70 cm de alto. Es una camilla de masaje portátil para quienes atienden en varios lugares. Mira las fotos, compárala con las demás ",
      { text: "camillas para spa y masaje", href: "/camilla" },
      " y escríbenos por WhatsApp para cotizarla.",
    ],
  },
  "neut-cuadrada-snv09": {
    title: "Silla neumática reclinable cuadrada grande",
    description:
      "Silla neumática para peluquería y barbería, cuadrada grande, reclinable y con base araña. Hecha por Magilus en Cali y Bogotá. Cotiza por WhatsApp.",
    h1: "Silla neumática reclinable cuadrada grande",
    paragraph: [
      "La silla neumática cuadrada grande de Magilus es reclinable y se apoya en una base araña neumática, para subir y bajar a tu clienta a la altura justa de cada servicio. Su espaldar cuadrado y amplio le da a tu salón una imagen moderna. Es una silla de peluquería de fábrica, hecha en Cali y Bogotá, y escoges el color del tapizado. Compárala con las demás ",
      { text: "sillas neumáticas", href: "/sillas-neumaticas" },
      " y escríbenos por WhatsApp.",
    ],
  },
  "milenio-master-lcf02": {
    title: "Lavacabezas Milenio Master en fibra de vidrio",
    description:
      "Lavacabezas Milenio Master con cuerpo en fibra de vidrio y brazos pico de loro, para peluquería. Se entrega sin grifería. Mira fotos y cotiza por WhatsApp.",
    h1: "Lavacabezas Milenio Master en fibra de vidrio",
    paragraph: [
      "El lavacabezas Milenio Master de Magilus tiene el cuerpo en fibra de vidrio y brazos tipo pico de loro, para lavar el cabello con tu clienta cómoda y bien apoyada. Es un lavacabezas para peluquería de fábrica, hecho en Cali y Bogotá. Ten en cuenta que se entrega sin grifería, así puedes instalar la que ya tienes o la que prefieras. Compáralo con los demás ",
      { text: "lavacabezas en fibra de vidrio", href: "/lavacabezas-fibra-de-vidrio" },
      " y escríbenos por WhatsApp.",
    ],
  },
  "combo-camilla-cmb022": {
    title: "Combo camilla para spa, estética y pestañas",
    description:
      "Combo camilla con sus piezas del mismo color, hecho por Magilus en Cali y Bogotá para spa, estética y pestañas. Mira fotos y cotiza por WhatsApp.",
    h1: "Combo camilla para spa, estética y pestañas",
    paragraph: [
      "Con este combo camilla de Magilus montas tu cabina de una sola vez: la camilla y sus piezas auxiliares llegan del mismo color y acabado, para que tu espacio se vea ordenado y profesional desde el primer día. Es un combo de camilla para spas, centros de estética, cabinas de masaje y lashistas que quieren empezar a trabajar sin buscar cada mueble por separado. Lo fabricamos en nuestros talleres de Cali y Bogotá y te ayudamos a escoger el color que combine con tu estudio. Mira las fotos y los detalles en esta página y compáralo con los demás ",
      { text: "combos de camillas", href: "/combo-de-camillas" },
      ". Escríbenos por WhatsApp y una asesora te explica qué trae y te ayuda a elegir.",
    ],
  },
  "camilla-curva-silla-neumatica-cmb02": {
    title: "Combo camilla curva y silla neumática lashista",
    description:
      "Combo de camilla curva y silla neumática, hecho por Magilus en Cali y Bogotá para lashistas y cabinas de estética. Mira fotos y cotiza por WhatsApp.",
    h1: "Combo camilla curva y silla neumática",
    paragraph: [
      "Este combo de Magilus junta una camilla curva y una silla neumática, la pareja que necesita una lashista para trabajar cómoda. En la camilla curva tu clienta se queda recostada y relajada durante toda la sesión de extensiones de pestañas, lifting o diseño de cejas, y con la silla neumática ajustas tu altura para quedar cerca de sus ojos sin forzar la espalda. Los fabricamos en nuestros talleres de Cali y Bogotá y te ayudamos a escoger el color que combine con tu estudio. Mira las fotos en esta página y compáralo con los demás ",
      { text: "combos de camillas", href: "/combo-de-camillas" },
      ". Escríbenos por WhatsApp y una asesora te ayuda a elegir.",
    ],
  },
};

export function getProductSeoContent(slug: string | null | undefined): ProductSeoContent | null {
  const key = slug?.trim() ?? "";
  return Object.hasOwn(PRODUCT_SEO_CONTENT, key) ? PRODUCT_SEO_CONTENT[key] : null;
}
