// Textos SEO fijos por enlace de categoría (tarjeta vjcys1pt, Search Console nov-2026).
// Si una categoría está aquí, este texto gana sobre el seoTitle/seoDescription/descripción
// que se escriba en /admin/categorias: para editarlo hay que cambiar este archivo.

import { LASH_CAMILLAS_LINK_TEXT, LASH_CAMILLAS_PATH } from "./lash-camillas-page";

export type CategorySeoSegment = string | { text: string; href: string };

export type CategorySeoContent = {
  /** Título completo en Google (se usa como `absolute`, ya trae la marca). */
  title: string;
  /** Descripción en Google y en la vista previa al compartir (máx. 155 caracteres). */
  description: string;
  h1: string;
  /** Párrafos de arriba de los productos; un segmento con href es un enlace interno. */
  paragraphs: CategorySeoSegment[][];
  /** Se agrega al nombre del producto en el ALT de cada foto. */
  altSuffix: string;
};

const CATEGORY_SEO_CONTENT: Record<string, CategorySeoContent> = {
  esmalteros: {
    title: "Esmalteros de madera para uñas | Fabricantes | Magilus",
    description:
      "Esmalteros de madera y esmalteros modernos: esmaltero de pared, de pie y con cajones. Fábrica en Cali y Bogotá, envío a toda Colombia y garantía de 1 año.",
    h1: "Esmalteros para salón de uñas",
    paragraphs: [
      [
        "En Magilus somos fabricantes de esmalteros de madera para salones de uñas, spas y manicuristas independientes: esmalteros modernos, desde el esmaltero de pared hasta el de pie. Un esmaltero bien ubicado mantiene los esmaltes a la vista, ordenados por color y al alcance de la mano mientras atiendes a tu clienta, y le da a tu salón una imagen limpia y profesional.",
      ],
      [
        "Hacemos varios tipos: el esmaltero de pared, que ahorra espacio y convierte una pared en vitrina de colores; el esmaltero de pie, que puedes mover donde lo necesites; y el esmaltero con cajones, que además guarda limas, removedor y herramientas. El de pared sirve como organizador de esmaltes de pared, y todos se fabrican en madera en Cali y Bogotá.",
      ],
      [
        "Enviamos a toda Colombia y cada esmaltero tiene garantía de 1 año. Si estás armando tu salón, combínalo con una ",
        { text: "mesa de manicura", href: "/mesa-manicura" },
        " y una ",
        { text: "tarima de pedicure", href: "/tarimas-pedicure" },
        " para tener todo el puesto de trabajo a juego. Escríbenos por WhatsApp y te asesoramos en el modelo, el tamaño y el color.",
      ],
    ],
    altSuffix: "organizador de esmaltes para salón de uñas",
  },
  "lavacabezas-fibra-de-vidrio": {
    title: "Lavacabezas en fibra de vidrio | Fabricantes | Magilus",
    description:
      "Lavacabezas en fibra de vidrio para peluquería y barbería: Milenio, Italo Eco, Fredy, Ponti y más. Fabricantes de mobiliario en Cali y Bogotá.",
    h1: "Lavacabezas en fibra de vidrio para peluquería",
    paragraphs: [
      [
        "En Magilus somos fabricantes de lavacabezas en fibra de vidrio para peluquerías, barberías y salones de belleza. Un buen lavacabezas para peluquería le da comodidad a tu clienta mientras le lavas el cabello, te deja trabajar en una postura más cómoda y hace que el puesto de lavado se vea limpio y profesional. La fibra de vidrio es liviana, resistente y fácil de limpiar todos los días.",
      ],
      [
        "Tenemos varios modelos para escoger: el Milenio, en versión Corazón y Master, ideal para salones que empiezan; el Italo Eco; el Fredy, también con brazo de platina; el Ponti con brazos redondeados; el lavacabezas capitoneado en negro, y el lavacabezas con poceta de vidrio, para un puesto de lavado más elegante. Cada lavacabezas en fibra de vidrio se fabrica en nuestros talleres de Cali y Bogotá, y te ayudamos a escoger el color que combine con tu salón.",
      ],
      [
        "Si estás buscando lavacabezas Cali o en cualquier ciudad de Colombia, cuéntanos cómo es tu espacio y cuántos puestos de lavado necesitas. Si prefieres una poceta más pesada y brillante, mira también nuestros ",
        { text: "lavacabezas en porcelana", href: "/lavacabezas-en-porcelana" },
        ". Escríbenos por WhatsApp y te asesoramos.",
      ],
    ],
    altSuffix: "lavacabezas para peluquería",
  },
  camilla: {
    title: "Camillas para spa, masaje y pestañas | Fabricantes | Magilus",
    description:
      "Camillas para spa, masaje y pestañas: camilla fija de madera, camilla hidráulica y camilla curva lashista. Fabricantes en Cali y Bogotá, garantía de 1 año.",
    h1: "Camillas para spa, masaje y estética",
    paragraphs: [
      [
        "En Magilus somos fabricantes de camillas para spa, masaje, estética y pestañas. Una buena camilla le da comodidad a tu clienta durante todo el servicio, te deja trabajar a una altura cómoda sin forzar la espalda y le da a tu cabina una imagen limpia y profesional desde el primer día.",
      ],
      [
        "Tenemos varios tipos. La ",
        { text: "camilla fija de madera", href: "/camilla/camilla-fija-de-madera-con-cajones-cav11" },
        ", con cajones para guardar toallas y productos, es firme y sencilla para el trabajo de todos los días. La ",
        { text: "camilla hidráulica", href: "/camilla/camilla-hidraulica-cav16" },
        " sube y baja para que trabajes a tu altura en masajes y faciales; si buscas camillas hidráulicas, es la más cómoda. Y la ",
        { text: "camilla curva lashista", href: "/camilla/camilla-curva-lashista-cav14" },
        " es la camilla para pestañas pensada para quien hace extensiones. Mira también todas nuestras ",
        { text: LASH_CAMILLAS_LINK_TEXT, href: LASH_CAMILLAS_PATH },
        ".",
      ],
      [
        "Cada camilla se fabrica en nuestros talleres de Cali y Bogotá y tiene garantía de 1 año. Si quieres montar la cabina completa, mira los ",
        { text: "combos de camillas", href: "/combo-de-camillas" },
        ", que traen silla auxiliar, carrito y escalera. Escríbenos por WhatsApp y te asesoramos.",
      ],
    ],
    altSuffix: "camilla para spa y masaje",
  },
  "combo-de-camillas": {
    title: "Combo de camillas para spa y pestañas | Magilus",
    description:
      "Combo de camillas para spa, masaje y pestañas: camilla con silla auxiliar, carrito y escalera. Fabricantes en Cali y Bogotá. Escríbenos por WhatsApp.",
    h1: "Combos de camillas para spa, masaje y pestañas",
    paragraphs: [
      [
        "En Magilus somos fabricantes de camillas y armamos cada combo de camillas para que montes tu cabina de spa, masaje, estética o pestañas de una sola vez. Un combo camilla junta las piezas que usas todos los días, del mismo color y acabado, y le da a tu espacio una imagen ordenada y profesional desde el primer día.",
      ],
      [
        "Tenemos varios modelos. El Combo Camilla Diván trae camilla fija, silla auxiliar giratoria, escalerilla de dos pasos y carrito auxiliar de tres niveles. El Combo Camilla Tres Cuerpos suma camilla de tres cuerpos, silla auxiliar, escalera de un paso y carrito auxiliar. El combo de camilla 3 cuerpos + silla + carrito + escalera es la camilla con silla y carrito más completa para empezar a trabajar. El Combo Camilla Premium lleva camilla de tres cuerpos, silla flor con base araña, carrito auxiliar y escalera de dos pasos. Y el Combo Camilla Lashista, pensado como camilla lashista para extensiones de pestañas, trae camilla, silla auxiliar y carrito.",
      ],
      [
        "Todos se fabrican en Cali y Bogotá. Si solo necesitas la camilla, mira nuestras ",
        { text: "camillas sueltas", href: "/camilla" },
        ". Escríbenos por WhatsApp y te asesoramos.",
      ],
    ],
    altSuffix: "combo de camilla para spa",
  },
  "tarimas-pedicure": {
    title: "Tarimas pedicure de fábrica, envío a toda Colombia | Magilus",
    description:
      "Tarimas para pedicure fabricadas por Magilus en Cali y Bogotá. Envío a toda Colombia y garantía de 1 año. Mira los modelos y cotiza por WhatsApp.",
    h1: "Tarimas para pedicure",
    paragraphs: [
      [
        "En Magilus somos fabricantes de tarimas para pedicure para salones de uñas, spas y manicuristas independientes. Una buena tarima para pedicure pone a tu clienta a una altura cómoda, deja sus pies al alcance de tus manos y te permite trabajar sin forzar la espalda. Además, le da al puesto de pedicure una imagen ordenada y profesional.",
      ],
      [
        "Cada tarima de pedicure se fabrica en nuestros talleres de Cali y Bogotá, y te ayudamos a escoger el modelo y el color que combinen con tu salón. Si buscas una tarima pedicure spa, pensada para que tu clienta se relaje mientras la atiendes, cuéntanos cómo es tu espacio y te mostramos las opciones.",
      ],
      [
        "Para completar el puesto de trabajo, mira también nuestras ",
        { text: "mesas de manicura", href: "/mesa-manicura" },
        ", los ",
        { text: "butacos para mani y pedi", href: "/butacos-mani-y-pedy" },
        " y los ",
        { text: "esmalteros", href: "/esmalteros" },
        ". Escríbenos por WhatsApp y te asesoramos.",
      ],
    ],
    altSuffix: "tarima para pedicure",
  },
  "mesa-manicura": {
    title: "Mesa de manicura de fábrica, envío a toda Colombia | Magilus",
    description:
      "Mesas de manicura fabricadas por Magilus en Cali y Bogotá. Envío a toda Colombia y garantía de 1 año. Mira los modelos y cotiza por WhatsApp.",
    h1: "Mesas de manicura",
    paragraphs: [
      [
        "En Magilus somos fabricantes de mesas de manicura para salones de uñas, spas y manicuristas independientes. Una buena mesa de manicura te deja trabajar con todo a la mano, le da a tu clienta un lugar cómodo para apoyar las manos y le da a tu salón una imagen ordenada y profesional.",
      ],
      [
        "Tenemos varios modelos de mesa manicura, algunos con esmaltero para tener los colores a la vista y ordenados. Si buscas una mesa para manicure que se vea profesional desde el primer día, mira la ",
        { text: "mesa de manicura con doble esmaltero", href: "/mesa-manicura/mesa-manicura-mmv10" },
        ". Cada mesa manicurista se fabrica en nuestros talleres de Cali y Bogotá, y te ayudamos a escoger el modelo y el color que combinen con tu salón.",
      ],
      [
        "Enviamos a toda Colombia y cada mesa tiene garantía de 1 año. Para completar el puesto de trabajo, mira también nuestros ",
        { text: "esmalteros", href: "/esmalteros" },
        " y las ",
        { text: "tarimas para pedicure", href: "/tarimas-pedicure" },
        ". Escríbenos por WhatsApp y te asesoramos.",
      ],
    ],
    altSuffix: "mesa de manicura para salón de uñas",
  },
  "auxiliares-de-peluqueria": {
    title: "Auxiliar de peluquería y barbería: carritos | Magilus",
    description:
      "Auxiliar de peluquería y barbería: carritos auxiliares y escalerillas. Fabricantes en Cali y Bogotá, garantía de 1 año. Cotiza por WhatsApp.",
    h1: "Auxiliar de barbería y peluquería",
    paragraphs: [
      [
        "En Magilus somos fabricantes de muebles auxiliares para salones de belleza, barberías y spas. Un buen auxiliar de peluquería te deja tener a la mano las tijeras, las máquinas, los cepillos y los productos, y le da a tu puesto de trabajo una imagen ordenada y profesional.",
      ],
      [
        "Si buscas un auxiliar de barbería, mira nuestros modelos de carrito auxiliar para tener todo ordenado junto a tu puesto. También tenemos escalerilla y escaleras de uno o dos pasos para que tu clienta suba cómoda a la camilla. Cada mueble se fabrica en nuestros talleres de Cali y Bogotá y tiene garantía de 1 año.",
      ],
      [
        "Para completar tu espacio, mira también nuestras ",
        { text: "camillas", href: "/camilla" },
        " y los ",
        { text: "combos de camillas", href: "/combo-de-camillas" },
        ", que ya traen carrito y escalera. Escríbenos por WhatsApp y te asesoramos.",
      ],
    ],
    altSuffix: "carrito auxiliar para peluquería y barbería",
  },
};

export function getCategorySeoContent(slug: string | null | undefined): CategorySeoContent | null {
  const key = slug?.trim() ?? "";
  return Object.hasOwn(CATEGORY_SEO_CONTENT, key) ? CATEGORY_SEO_CONTENT[key] : null;
}

export function categorySeoParagraphText(paragraph: CategorySeoSegment[]): string {
  return paragraph.map((segment) => (typeof segment === "string" ? segment : segment.text)).join("");
}
