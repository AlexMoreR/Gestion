// Textos SEO fijos por enlace de categoría (tarjeta vjcys1pt, Search Console nov-2026).
// Si una categoría está aquí, este texto gana sobre el seoTitle/seoDescription/descripción
// que se escriba en /admin/categorias: para editarlo hay que cambiar este archivo.

import { GUIA_CAMILLA_SPA_LINK_TEXT, GUIA_CAMILLA_SPA_PATH } from "./guia-camilla-spa";
import { GUIA_TARIMA_PEDICURE_LINK_TEXT, GUIA_TARIMA_PEDICURE_PATH } from "./guia-tarima-pedicure";
import { GUIA_SILLA_HIDRAULICA_LINK_TEXT, GUIA_SILLA_HIDRAULICA_PATH } from "./guia-silla-hidraulica";
import { LASH_CAMILLAS_PATH } from "./lash-camillas-page";
import { SPA_UNAS_LINK_TEXT, SPA_UNAS_PATH } from "./spa-unas-page";
import { BARBERIA_LINK_TEXT, BARBERIA_PATH } from "./barberia-page";
import type { ProductFaqItem } from "./product-landing";

export type CategorySeoSegment = string | { text: string; href: string };

export type CategorySeoContent = {
  /** Título completo en Google (se usa como `absolute`, ya trae la marca). Versión sin precio. */
  title: string;
  /** Descripción en Google y en la vista previa al compartir (máx. 155 caracteres). Versión sin precio. */
  description: string;
  /** Título con la marca `{desde}`: se cambia por el precio más bajo del catálogo; sin precio se usa `title`. */
  titleWithPrice?: string;
  /** Descripción con la marca `{desde}`; sin precio se usa `description`. */
  descriptionWithPrice?: string;
  h1: string;
  /** Párrafos de arriba de los productos; un segmento con href es un enlace interno. */
  paragraphs: CategorySeoSegment[][];
  /** Se agrega al nombre del producto en el ALT de cada foto. */
  altSuffix: string;
  /** Preguntas frecuentes visibles debajo de los productos. */
  faq?: ProductFaqItem[];
  /** true: la página también lleva el JSON-LD FAQPage armado con `faq` (tarjeta rxyfsotm, solo dos categorías). */
  faqJsonLd?: boolean;
  /** Bloques con subtítulo H2 debajo de los productos, antes de las preguntas frecuentes. */
  secciones?: { titulo: string; parrafos: CategorySeoSegment[][] }[];
};

/** Entrada del archivo: sin `title`/`description`, Google usa el título y la descripción automáticos de Gestión. */
export type CategorySeoPage = Omit<CategorySeoContent, "title" | "description"> &
  Partial<Pick<CategorySeoContent, "title" | "description">>;

const CATEGORY_SEO_CONTENT: Record<string, CategorySeoPage> = {
  esmalteros: {
    // Tarjeta tqpkuwqc (Search Console 28 d hasta 10-dic-2026): "esmaltero" y "esmaltero de uñas" en singular.
    // El título va sin precio para que quepan "uñas", "madera", "pared" y "envío gratis"; el precio queda en la descripción.
    title: "Esmaltero de uñas de madera y pared, envío gratis | Magilus",
    // Tarjeta rde7raz5 (Search Console 28 d hasta 5-dic-2026): "esmalteros de madera", "esmalteros de pared"
    // y "esmaltero de uñas" con CTR 0 %. Sin ficha de esmaltero confirmable en el repo: las secciones enlazan a /esmalteros.
    description:
      "Esmaltero de uñas: esmalteros de madera y esmalteros de pared de fábrica, de pie o con cajones. Envío gratis a gran parte de Colombia, garantía de 1 año.",
    descriptionWithPrice:
      "Esmaltero de uñas desde {desde}: esmalteros de madera y esmalteros de pared de fábrica, de pie o con cajones. Envío gratis a gran parte de Colombia.",
    h1: "Esmaltero de madera: de pared, de pie y de uñas",
    paragraphs: [
      [
        "En Magilus somos fabricantes de esmalteros de madera para salones de uñas, spas y manicuristas independientes: esmalteros modernos, desde el esmaltero de pared hasta el de pie. Un esmaltero de madera bien ubicado mantiene los esmaltes a la vista, ordenados por color y al alcance de la mano mientras atiendes a tu clienta, y le da a tu salón una imagen limpia y profesional.",
      ],
      [
        "Hacemos varios tipos: el esmaltero de pared, que ahorra espacio y convierte una pared en vitrina de colores; el esmaltero de pie, que puedes mover donde lo necesites; y el esmaltero con cajones, que además guarda limas, removedor y herramientas. El de pared sirve como organizador de esmaltes de pared, y cualquiera de ellos funciona como esmaltero de uñas en tu puesto de manicure. Todos se fabrican en madera en Cali y Bogotá.",
      ],
      [
        "Enviamos gratis y cada esmaltero tiene garantía de 1 año. Si estás armando tu salón, combínalo con una ",
        { text: "mesa manicura", href: "/mesa-manicura" },
        " y una ",
        { text: "tarima de pedicure", href: "/tarimas-pedicure" },
        " para tener todo el puesto de trabajo a juego. Escríbenos por WhatsApp y te asesoramos en el modelo, el tamaño y el color.",
      ],
    ],
    altSuffix: "organizador de esmaltes para salón de uñas",
    faq: [
      {
        question: "¿De qué material es el esmaltero de madera?",
        answer: "Somos fabricantes a nivel nacional y la hacemos en madera. Pregúntale a la asesora los colores disponibles.",
      },
      {
        question: "¿Cuántos esmaltes caben en un esmaltero de pared?",
        answer: "Depende del modelo: las medidas están en cada ficha. Si no aparecen, pregúntale a la asesora.",
      },
      {
        question: "¿El esmaltero de uñas tiene garantía y envío?",
        answer: "1 año de garantía. Envío gratis; para saber si llegamos a tu ciudad consulta la página de cobertura.",
      },
      {
        question: "¿Esmaltero de pared, de pie o con cajones: cuál elijo?",
        answer:
          "Si tienes poco espacio, el de pared se fija al muro y deja libres el piso y la mesa. El de pie va al lado de la mesa y lo mueves sin instalar nada. El de cajones además guarda limas, removedor y herramientas. Escríbenos por WhatsApp y te asesoramos en el modelo, el tamaño y el color.",
      },
      {
        question: "¿Cómo se limpia el esmaltero de madera?",
        answer: "La madera se limpia con un paño. Si tienes dudas sobre el cuidado de tu modelo, pregúntale a la asesora.",
      },
    ],
    faqJsonLd: true,
    secciones: [
      {
        titulo: "Esmalteros de madera",
        parrafos: [
          [
            "Nuestros esmalteros de madera se fabrican en Magilus, fabricantes a nivel nacional, igual que el resto del mobiliario para tu salón de uñas. La madera es firme, se limpia con un paño y le da al puesto de manicure un aspecto cálido y ordenado. Un esmaltero de madera sirve para tener los esmaltes a la vista y separados por color, para que tu clienta escoja rápido y tú no pierdas tiempo buscando entre cajas. Lo hacemos de pared, de pie o con cajones, según el espacio que tengas, y te ayudamos a escoger el color que combine con tu salón. Mira los ",
            { text: "modelos de esmalteros", href: "/esmalteros" },
            " y, si quieres el puesto completo, combínalo con una ",
            { text: "mesa manicura", href: "/mesa-manicura" },
            " del mismo estilo.",
          ],
        ],
      },
      {
        titulo: "Esmalteros de pared",
        parrafos: [
          [
            "Los esmalteros de pared son la opción para salones donde cada rincón cuenta: se cuelgan en el muro, junto al puesto de manicure, y dejan libres el piso y la mesa. Convierten una pared vacía en una vitrina de colores que tu clienta ve desde que se sienta, y funcionan como organizador de esmaltes de pared para tener todo en orden. Se instalan fijándolos al muro; si tienes dudas sobre tu tipo de pared o sobre dónde conviene colgarlo, pregúntale a la asesora antes de comprar. Las medidas de cada modelo están en su ficha. Revisa los ",
            { text: "esmalteros disponibles", href: "/esmalteros" },
            " y ubica el tuyo cerca de tu ",
            { text: "mesa de manicura", href: "/mesa-manicura" },
            " para trabajar con todo a la mano.",
          ],
        ],
      },
      {
        titulo: "Esmaltero de uñas",
        parrafos: [
          [
            "Un esmaltero de uñas es el mueble que organiza los esmaltes en tu puesto de trabajo, y en Magilus lo hacemos en varios formatos. El esmaltero de pie va en el piso al lado de la mesa y lo puedes mover donde lo necesites, sin instalar nada. El esmaltero con cajones, además de los esmaltes, guarda limas, removedor y herramientas, para que el puesto se vea despejado. El de pared se fija al muro y ahorra espacio. Sirve a manicuristas independientes que atienden en casa, a salones de uñas y a spas que quieren una imagen profesional. Escoge el tuyo entre nuestros ",
            { text: "esmalteros de fábrica", href: "/esmalteros" },
            ", ármalo junto a una ",
            { text: "mesa manicura", href: "/mesa-manicura" },
            " y escríbenos por WhatsApp: te asesoramos en el modelo, el tamaño y el color.",
          ],
        ],
      },
    ],
  },
  "lavacabezas-fibra-de-vidrio": {
    // Tarjeta 3wmzz5q5 (Search Console 28 d hasta 4-dic-2026: posición 6,4, CTR 5,5 %).
    // Sin enlace a la ficha LCF013 ni a /muebles-para-barberia: no se pudo confirmar que existan
    // (viven en la base); va /sillas-de-barberia, que ya enlazan otras categorías.
    title: "Lavacabezas de fibra de vidrio | Envío gratis | Magilus",
    description:
      "Lavacabezas de fibra de vidrio para peluquería y barbería, en el color de tu salón. Fábrica en Cali y Bogotá. Envío gratis.",
    h1: "Lavacabezas de fibra de vidrio para peluquería",
    paragraphs: [
      [
        "En Magilus somos fabricantes de lavacabezas de fibra de vidrio para peluquerías, barberías y salones de belleza. Un buen lavacabezas para peluquería le da comodidad a tu clienta mientras le lavas el cabello, te deja trabajar en una postura más cómoda y hace que el puesto de lavado se vea limpio y profesional. La fibra de vidrio es liviana, resistente y fácil de limpiar todos los días.",
      ],
      [
        "Tenemos varios modelos para escoger: el Milenio, en versión Corazón y Master, ideal para salones que empiezan; el Italo Eco; el Fredy, también con brazo de platina; el Ponti con brazos redondeados; el lavacabezas capitonado en negro, y el lavacabezas con poceta de vidrio, para un puesto de lavado más elegante. Somos fabricantes a nivel nacional: cada lavacabezas en fibra de vidrio lo hacemos a tu gusto y te ayudamos a escoger el color que combine con tu salón.",
      ],
      [
        "Si buscas un lavacabezas para barbería, arma el puesto de lavado junto a tus ",
        { text: "sillas de barbería", href: "/sillas-de-barberia" },
        ". Envío gratis; para saber si llegamos a tu ciudad consulta la página de ",
        { text: "cobertura", href: "/cobertura" },
        ". Si prefieres una poceta más pesada y brillante, mira también nuestros ",
        { text: "lavacabezas en porcelana", href: "/lavacabezas-en-porcelana" },
        ". Escríbenos por WhatsApp y te asesoramos.",
      ],
    ],
    altSuffix: "lavacabezas de fibra de vidrio para peluquería",
  },
  "lavacabezas-en-porcelana": {
    // Tarjeta t9oao72x: "lavacabezas peluqueria" en el autocompletar de Google Colombia (2-dic-2026).
    title: "Lavacabezas para peluquería en porcelana | Magilus",
    description:
      "Lavacabezas para peluquería en porcelana, con poceta brillante y silla apoltronada. Fabricantes de mobiliario para salones en Cali y Bogotá.",
    h1: "Lavacabezas para peluquería en porcelana",
    paragraphs: [
      [
        "En Magilus somos fabricantes de lavacabezas en porcelana para peluquerías, barberías y salones de belleza. Un lavacabezas para peluquería es el puesto donde tu clienta descansa mientras le lavas el cabello, le aplicas un tratamiento o le retiras el tinte, así que tiene que ser cómodo para ella y práctico para ti. Lo pensamos para salones que atienden todo el día y quieren un puesto de lavado elegante.",
      ],
      [
        "¿Porcelana o fibra? La poceta de porcelana es más pesada, brillante y fácil de limpiar: el agua y los productos se retiran con un paño y la superficie conserva su brillo con el uso diario. La silla apoltronada sostiene la espalda y el cuello de tu clienta para que se relaje durante el lavado. Somos fabricantes a nivel nacional: cada lavacabezas en porcelana lo hacemos a tu gusto y te ayudamos a escoger el color del tapizado que combine con tu salón.",
      ],
      [
        "Si buscas algo más liviano y fácil de mover, mira también nuestros ",
        { text: "lavacabezas en fibra de vidrio", href: "/lavacabezas-fibra-de-vidrio" },
        ". Cuéntanos cómo es tu espacio y cuántos puestos de lavado necesitas. Escríbenos por WhatsApp y te asesoramos.",
      ],
    ],
    altSuffix: "lavacabezas para peluquería en porcelana",
  },
  camilla: {
    // Tarjeta ecjeg264 (mapa SEO v2): camilla curva, camillas de madera para spa, con cajones y 3 cuerpos.
    title: "Camillas de madera para spa y masajes | fábrica | Magilus",
    // Con precio no cabe la marca en 60 caracteres (peor caso $1.234.000): se quita "| Magilus".
    titleWithPrice: "Camillas de madera para spa de fábrica desde {desde}",
    description:
      "Camilla curva, camilla fija, camilla tres cuerpos y camilla con cajones, de fábrica en Cali y Bogotá. Hidráulica con 5 años en el sistema hidráulico.",
    // El "desde" es el de la camilla más barata, no el de la hidráulica.
    descriptionWithPrice:
      "Desde {desde}: camilla curva, camilla fija, camilla tres cuerpos y camilla con cajones, de Cali y Bogotá. Hidráulica: 5 años en el sistema hidráulico.",
    h1: "Camilla curva, camilla fija, camilla tres cuerpos y camilla con cajones",
    paragraphs: [
      [
        "En Magilus somos una fábrica de camillas de madera para spa, masajes, estética y pestañas,. Somos fabricantes a nivel nacional. Una buena camilla le da comodidad a tu clienta durante todo el servicio, te deja trabajar a una altura cómoda sin forzar la espalda y le da a tu cabina una imagen limpia y profesional desde el primer día. Estos son los tipos de camilla que fabricamos.",
      ],
      [
        "Si buscas una camilla fija o una camilla con cajones, la ",
        { text: "camilla fija de madera con cajones", href: "/camilla/camilla-fija-de-madera-con-cajones-cav11" },
        " es firme y estable: como no se pliega, se queda en su lugar sesión tras sesión, y sus cajones guardan toallas, aceites y productos. Es la camilla de madera para spa más sencilla para el trabajo de todos los días.",
      ],
      [
        "Si buscas una camilla tres cuerpos, la ",
        { text: "camilla hidráulica de tres cuerpos", href: "/camilla/camilla-hidraulica-cav16" },
        " tiene espaldar y reposapiés ajustables, y sube y baja para que trabajes a tu altura en masajes y faciales. Si buscas camillas hidráulicas o una camilla 3 cuerpos, esta tiene 5 años de garantía en el sistema hidráulico.",
      ],
      [
        "Si buscas una camilla curva, la ",
        { text: "camilla curva lashista", href: "/camilla/camilla-curva-lashista-cav14" },
        " es la que usan las lashistas para extensiones de pestañas. Mira todos los modelos en ",
        { text: "camilla para pestañas curva", href: LASH_CAMILLAS_PATH },
        ".",
      ],
      [
        "Cada camilla tiene garantía de 1 año. Si quieres montar la cabina completa, elige un ",
        { text: "combo de camillas", href: "/combo-de-camillas" },
        ", que trae silla auxiliar, carrito y escalera. Si dudas entre un tipo y otro, lee la guía de ",
        { text: GUIA_CAMILLA_SPA_LINK_TEXT, href: GUIA_CAMILLA_SPA_PATH },
        ". Escríbenos por WhatsApp y te asesoramos.",
      ],
    ],
    altSuffix: "camilla para spa y masaje",
    faq: [
      {
        question: "¿Qué diferencia hay entre la camilla fija y la hidráulica?",
        answer:
          "La fija de madera trae cajones y es firme para el trabajo diario. La hidráulica sube y baja para que trabajes a tu altura.",
      },
      {
        question: "¿Qué garantía tienen?",
        answer: "1 año de garantía en todas. La camilla hidráulica tiene además 5 años en el sistema hidráulico.",
      },
      {
        question: "¿Qué medidas tienen y hacen envíos?",
        answer:
          "Las medidas están en cada ficha. Envío gratis; no llegamos a San Andrés, Leticia, Inírida, Mitú ni Bahía Solano.",
      },
    ],
  },
  "combo-de-camillas": {
    title: "Combo de camilla para spa y silla | Magilus",
    description:
      "Combo de camilla para spa, masaje y pestañas: combo camilla y silla auxiliar, carrito y escalera. Fabricantes en Cali y Bogotá. Escríbenos por WhatsApp.",
    h1: "Combo de camilla para spa, camilla y silla",
    paragraphs: [
      [
        "En Magilus somos fabricantes de camillas y armamos cada combo camilla para spa para que montes tu cabina de masaje, estética o pestañas de una sola vez. Si buscas un combo de camillas para estética o un combo camilla pestañas para tu cabina, aquí encuentras las piezas que usas todos los días, del mismo color y acabado, para que tu espacio se vea ordenado y profesional desde el primer día.",
      ],
      [
        "Tenemos varios modelos. El Combo Camilla Diván trae camilla fija, silla auxiliar giratoria, escalerilla de dos pasos y carrito auxiliar de tres niveles. El Combo Camilla Tres Cuerpos suma camilla de tres cuerpos, silla auxiliar, escalera de un paso y carrito auxiliar. El combo de camilla 3 cuerpos + silla + carrito + escalera es la camilla con silla y carrito más completa para empezar a trabajar. El Combo Camilla Premium lleva camilla de tres cuerpos, silla flor con base araña, carrito auxiliar y escalera de dos pasos. Y el Combo Camilla Lashista, pensado como camilla lashista para extensiones de pestañas, trae camilla, silla auxiliar y carrito.",
      ],
      [
        "Cada combo se arma con piezas del mismo color y acabado, así la camilla, la silla, el carrito y la escalera se ven como un solo conjunto en tu cabina de spa, masaje, estética o pestañas. Escoge el modelo según las piezas que trae: el Diván con camilla fija y escalerilla de dos pasos, el Tres Cuerpos con escalera de un paso, el Premium con silla flor con base araña, o el Lashista con camilla, silla auxiliar y carrito. El color y el tapizado los eliges con la asesora al cotizar.",
      ],
      [
        "Todos se fabrican en Cali y Bogotá. Si solo necesitas la camilla, mira nuestras ",
        { text: "camillas sueltas", href: "/camilla" },
        "; si trabajas pestañas, mira la ",
        { text: "camilla para pestañas curva", href: LASH_CAMILLAS_PATH },
        ". Escríbenos por WhatsApp y te asesoramos.",
      ],
    ],
    altSuffix: "combo de camilla para spa",
    faq: [
      {
        question: "¿Qué incluye un combo de camilla?",
        answer:
          "Depende del modelo. El Diván trae camilla fija, silla auxiliar, escalerilla y carrito; el Tres Cuerpos y el Premium traen camilla de tres cuerpos, silla, carrito y escalera; el Lashista trae camilla, silla auxiliar y carrito.",
      },
      {
        question: "¿Qué medidas tienen las piezas del combo?",
        answer: "Las medidas están en cada ficha. Si falta una, pregúntale a la asesora.",
      },
      {
        question: "¿Puedo elegir el color y el tapizado?",
        answer: "Sí. El color y el tapizado se eligen al cotizar con la asesora.",
      },
    ],
  },
  "tarimas-pedicure": {
    // "Envío gratis" a secas, sin "zonas de cobertura" ni asterisco (decisión de Alexander, 2-dic-2026).
    // Con precio va sin "desde" en el título: con un precio de 7 cifras pasaría de 60 caracteres.
    title: "Tarima para pedicure en madera, envío gratis | Magilus",
    titleWithPrice: "Tarima para pedicure {desde}, envío gratis | Magilus",
    description:
      "Tarima para pedicure de madera, hecha en Cali y Bogotá. Medidas en cada ficha, garantía de 1 año y envío gratis. Cotiza por WhatsApp.",
    descriptionWithPrice:
      "Tarima para pedicure de madera desde {desde}, hecha en Cali y Bogotá. Medidas en cada ficha, garantía de 1 año y envío gratis. Cotiza por WhatsApp.",
    h1: "Tarimas para pedicure de fábrica",
    paragraphs: [
      [
        "En Magilus somos fabricantes de tarimas para pedicure para salones de uñas, spas y manicuristas independientes. Una buena tarima de pedicure pone a tu clienta a una altura cómoda, deja sus pies al alcance de tus manos y te permite trabajar sin forzar la espalda.",
      ],
      [
        "Cada tarima pedicura la hacemos como fabricantes a nivel nacional, así que te ayudamos a escoger el modelo y el color que combinen con tu salón. Antes de comprar, revisa las medidas de cada tarima para pedicura en su ficha y compáralas con el espacio que tienes; si una medida no aparece, pídesela a la asesora. El precio de cada modelo está en su ficha. Para saber qué mirar, lee la guía de ",
        { text: GUIA_TARIMA_PEDICURE_LINK_TEXT, href: GUIA_TARIMA_PEDICURE_PATH },
        ".",
      ],
      [
        "Enviamos gratis y cada tarima tiene garantía de 1 año. Para completar el puesto, mira también nuestras ",
        { text: "mesas de manicura", href: "/mesa-manicura" },
        ", los ",
        { text: "butacos para mani y pedi", href: "/butacos-mani-y-pedy" },
        " y los ",
        { text: "esmalteros", href: "/esmalteros" },
        ", o todos los ",
        { text: SPA_UNAS_LINK_TEXT, href: SPA_UNAS_PATH },
        ". Escríbenos por WhatsApp y te asesoramos.",
      ],
    ],
    altSuffix: "tarima para pedicure",
    faq: [
      {
        question: "¿Qué medidas tiene una tarima para pedicure?",
        answer:
          "Cada modelo tiene sus medidas en su ficha. Si la que buscas no aparece, pregúntale a la asesora por WhatsApp antes de comprar. Para saber qué mirar, lee la guía de medidas de tarima para pedicure.",
      },
      {
        question: "¿Qué garantía tiene?",
        answer: "1 año de garantía. Somos fabricantes a nivel nacional.",
      },
      {
        question: "¿Hacen envíos a mi ciudad?",
        answer:
          "Envío gratis. Consulta la página de cobertura o pregúntale a la asesora. No llegamos a San Andrés, Leticia, Inírida, Mitú ni Bahía Solano.",
      },
      {
        question: "¿Cómo elijo la tarima según mi espacio?",
        answer:
          "Compara las medidas de la ficha con el espacio que tienes en tu salón. Escríbenos por WhatsApp: te ayudamos a escoger el modelo y el color, y ahí mismo haces el pedido.",
      },
      {
        question: "¿Cómo se cuida la tarima de madera?",
        answer:
          "En pedicure hay agua, cremas y productos: límpiala con un paño y mantén el acabado bien sellado. Si tienes dudas, pregúntale a la asesora.",
      },
    ],
    faqJsonLd: true,
  },
  "mesa-manicura": {
    title: "Mesa manicura, mesa para manicure y de uñas | Magilus",
    titleWithPrice: "Mesa manicura y para manicure desde {desde} | Magilus",
    description:
      "Mesa de manicura, mesa manicura, mesa para manicure y mesa de uñas de fábrica, con esmaltero. Cali y Bogotá, garantía de 1 año. Cotiza por WhatsApp.",
    descriptionWithPrice:
      "Mesa de manicura, mesa manicura, mesa para manicure y mesa de uñas de fábrica desde {desde}. Cali y Bogotá, garantía de 1 año. Cotiza por WhatsApp.",
    // Tarjeta fuywp84h: «mesa de manicura», «mesa manicura» y «mesa de uñas» una vez cada una en el H1 y en la descripción.
    h1: "Mesa de manicura: mesa manicura y mesa de uñas",
    paragraphs: [
      [
        "En Magilus somos fabricantes de mesas para uñas para salones, spas y manicuristas independientes. Si buscas una mesa manicura sencilla para empezar o una mesa para manicure en Cali o Bogotá que se vea profesional, aquí la encuentras de fábrica. Una buena mesa de manicura te deja trabajar con todo a la mano, le da a tu clienta un lugar cómodo para apoyar las manos y le da a tu salón una imagen ordenada.",
      ],
      [
        "Tenemos varios modelos de mesa para uñas, algunos con esmaltero para tener los colores a la vista. Si buscas una mesa para manicurista que se vea profesional desde el primer día, mira la ",
        { text: "mesa de manicura con doble esmaltero", href: "/mesa-manicura/mesa-manicura-mmv10" },
        ". Al elegir tu mesa manicurista, fíjate en las medidas de la tabla (están en cada ficha), en cuánto espacio tienes y en si necesitas cajones para limas y herramientas. El precio de cada mesa de manicura está en su ficha.",
      ],
      [
        "Somos fabricantes a nivel nacional, con envío gratis y garantía de 1 año. Para completar el puesto, mira también el ",
        { text: "esmaltero de madera", href: "/esmalteros" },
        ", las ",
        { text: "tarimas para pedicure", href: "/tarimas-pedicure" },
        " y las ",
        { text: "sillas para pedicure y manicure", href: "/butacos-mani-y-pedy" },
        ", o todos los ",
        { text: SPA_UNAS_LINK_TEXT, href: SPA_UNAS_PATH },
        ". Escríbenos por WhatsApp y te asesoramos.",
      ],
    ],
    altSuffix: "mesa de manicura para salón de uñas",
    faq: [
      {
        question: "¿Qué medidas tiene una mesa manicura?",
        answer:
          "Cada modelo tiene sus medidas en su ficha. Mide tu espacio y compáralas; si falta una medida, pregúntale a la asesora.",
      },
      {
        question: "¿La mesa para manicure trae esmaltero?",
        answer:
          "Algunos modelos sí, como la mesa de manicura con doble esmaltero. En la ficha de cada mesa ves si lo trae.",
      },
      {
        question: "¿La mesa de manicura tiene envío gratis y garantía?",
        answer: "Envío gratis y 1 año de garantía. Para saber si llegamos a tu ciudad consulta la página de cobertura.",
      },
      {
        question: "¿La mesa de manicura viene con o sin vidrio?",
        answer:
          "Depende del modelo. En la ficha de cada mesa manicura ves cómo es su superficie; si tienes dudas, pregúntale a la asesora por WhatsApp antes de comprar.",
      },
      {
        question: "¿Cuántos cajones tiene la mesa manicurista?",
        answer:
          "Varía según el modelo: la mesa de manicura con tres cajones y esmaltera guarda limas y herramientas, y otros modelos traen menos. En cada ficha ves los cajones que trae.",
      },
      {
        question: "¿De qué material es y cómo se arma la mesa para manicure?",
        answer:
          "Fabricamos nuestras mesas de manicura en madera. Los materiales y el armado de cada modelo los confirma la asesora por WhatsApp, y ahí mismo haces el pedido.",
      },
    ],
    faqJsonLd: true,
  },
  "auxiliares-de-peluqueria": {
    title: "Auxiliar de peluquería y barbería | Envío gratis | Magilus",
    description:
      "Auxiliar de peluquería y auxiliar de barbería: carro auxiliar para barbería y escalerillas hechos en Cali y Bogotá. Envío gratis.",
    h1: "Auxiliar de peluquería y barbería",
    // Sin materiales, cajones, ruedas ni medidas: no se pudieron confirmar en las fichas (tarjeta lkmqvtb7).
    paragraphs: [
      [
        "En Magilus somos fabricantes de muebles auxiliares para salones de belleza, barberías y spas. Un auxiliar de peluquería es el mueble que pones junto a tu puesto para tener a la mano las tijeras, las máquinas, los cepillos, los peines y los productos mientras atiendes. Así no te levantas a buscar nada y tu espacio se ve ordenado y profesional.",
      ],
      [
        "Si buscas un auxiliar de barbería, mira nuestros modelos de carrito auxiliar para organizar las máquinas de corte y los productos de barba junto a la silla. También tenemos escalerilla y escaleras de uno o dos pasos para que tu clienta suba cómoda a la camilla. Antes de escoger, mira en cada ficha los materiales y las medidas de cada modelo. Somos fabricantes a nivel nacional y cada mueble tiene garantía de 1 año.",
      ],
      [
        "Envío gratis; para saber si llegamos a tu ciudad consulta la página de ",
        { text: "cobertura", href: "/cobertura" },
        ". Para completar tu barbería, mira también las ",
        { text: "sillas de barbería", href: "/sillas-de-barberia" },
        " y los ",
        { text: "tocadores para peluquería", href: "/tocadores-camerino" },
        ". Si tienes cabina de estética, revisa nuestras ",
        { text: "camillas", href: "/camilla" },
        " y los ",
        { text: "combos de camillas", href: "/combo-de-camillas" },
        ", que ya traen carrito auxiliar. Escríbenos por WhatsApp y te asesoramos.",
      ],
    ],
    altSuffix: "carrito auxiliar para peluquería y barbería",
    // Tarjeta v3netmat (Search Console 28 d hasta 5-dic-2026): "auxiliar de barberia" pos. 8,8 y CTR 0 %.
    secciones: [
      {
        titulo: "Auxiliar de barbería: carro auxiliar para tu barbería",
        parrafos: [
          [
            "Un auxiliar de barbería es el carro que va al lado de la silla para que el barbero trabaje sin levantarse. En el carro auxiliar para barbería organizas las máquinas de corte, las tijeras, los peines y los productos de barba, cada cosa en su lugar y a la mano durante el corte y el arreglo de barba. Así el puesto se ve limpio, tu cliente nota el orden y tú ahorras tiempo entre un servicio y otro. Escoge el modelo que combine con tus ",
            { text: "sillas de barbería", href: "/sillas-de-barberia" },
            ". Somos fabricantes a nivel nacional.",
          ],
        ],
      },
    ],
  },
  "sillas-hidraulicas": {
    title: "Silla hidráulica para peluquería y barbería | Magilus",
    description:
      "Sillas hidráulicas para peluquería y barbería: base hidráulica que sube, baja y gira, y tapizado cómodo. Fabricantes en Cali y Bogotá.",
    h1: "Sillas hidráulicas para peluquería y barbería",
    paragraphs: [
      [
        "En Magilus somos fabricantes de sillas hidráulicas para peluquerías, barberías y salones de belleza. Una silla hidráulica para peluquería te deja poner a tu cliente a la altura justa para cortar, peinar o aplicar color sin forzar la espalda, y le da a tu puesto de trabajo una imagen ordenada y profesional.",
      ],
      [
        "La base hidráulica sube, baja y gira, así trabajas alrededor de tu cliente sin pedirle que se mueva. El tapizado es cómodo para quien se sienta y se escoge en el color que combine con tu salón. Mira nuestros modelos HIDRAU y escoge el que mejor se adapte a tu espacio. Somos fabricantes a nivel nacional. Si no sabes cuál escoger, lee la guía de ",
        { text: GUIA_SILLA_HIDRAULICA_LINK_TEXT, href: GUIA_SILLA_HIDRAULICA_PATH },
        ".",
      ],
      [
        "Si tu negocio es una barbería, mira también nuestras ",
        { text: "sillas de barbería", href: "/sillas-de-barberia" },
        "; si buscas una opción más sencilla, las ",
        { text: "sillas neumáticas", href: "/sillas-neumaticas" },
        ". Para cambiar una base o una pieza, revisa ",
        { text: "herrajes y partes", href: "/herrajes-y-partes" },
        ", y completa el puesto con un ",
        { text: "tocador camerino", href: "/tocadores-camerino" },
        ". Escríbenos por WhatsApp y te asesoramos.",
      ],
    ],
    altSuffix: "silla hidráulica para peluquería y barbería",
    faq: [
      {
        question: "¿Qué altura tiene una silla hidráulica para peluquería?",
        answer:
          "La base hidráulica sube y baja con el pedal, así ajustas la altura a cada clienta y a tu estatura. La altura mínima y máxima de cada modelo la ves en su ficha o te la confirma la asesora por WhatsApp.",
      },
      {
        question: "¿Cuánto peso soporta la silla hidráulica?",
        answer:
          "Depende del modelo y de su base. Antes de comprar, pregúntale a la asesora por WhatsApp el peso que aguanta el modelo que te interesa.",
      },
      {
        question: "¿Cómo es la base de la silla hidráulica?",
        answer:
          "Trae un pistón hidráulico que sube, baja y gira. La forma de la base cambia según el modelo; en cada ficha la ves en las fotos. Si no sabes cuál escoger, lee cómo elegir una silla hidráulica para peluquería.",
      },
      {
        question: "¿Puedo escoger el color del tapizado?",
        answer:
          "Sí. El tapizado se escoge en el color que combine con tu salón o barbería. Pregúntale a la asesora los colores disponibles para el modelo que te interesa.",
      },
      {
        question: "¿Cómo se le hace mantenimiento a una silla hidráulica?",
        answer:
          "Límpiala con un paño húmedo y evita los químicos fuertes en el tapizado. Si la silla baja sola o pierde altura, escríbenos por WhatsApp y te ayudamos con la base o la pieza que haga falta.",
      },
    ],
    faqJsonLd: true,
  },
  "tocadores-camerino": {
    title: "Tocador para peluquería: flotante y con espejo | Magilus",
    description:
      "Tocador para peluquería flotante o con espejo, para tu salón o barbería. Fabricantes en Cali y Bogotá, garantía de 1 año. Cotiza por WhatsApp.",
    h1: "Tocador para peluquería y camerino",
    paragraphs: [
      [
        "En Magilus somos fabricantes de tocadores para peluquerías, barberías y salones de belleza. Un buen tocador para peluquería es el centro de cada puesto de trabajo: ahí tu cliente se mira mientras la atiendes y tú tienes a la mano los productos y las herramientas. Además, le da a tu salón una imagen ordenada y profesional.",
      ],
      [
        "Hay varios estilos: el tocador flotante, que va fijo a la pared y deja libre el piso para limpiar y mover la silla; el tocador con espejo grande, que hace ver el salón más amplio; y el tocador camerino, pensado para maquillaje y peinados. Si buscas un tocador Hollywood con luces, escríbenos y te contamos qué modelos tenemos hoy. Somos fabricantes a nivel nacional y cada tocador tiene garantía de 1 año.",
      ],
      [
        "Para armar el puesto completo, combínalo con una ",
        { text: "silla hidráulica", href: "/sillas-hidraulicas" },
        " o una ",
        { text: "silla de barbería", href: "/sillas-de-barberia" },
        ", y con un ",
        { text: "carrito auxiliar", href: "/auxiliares-de-peluqueria" },
        " para tener todo ordenado. Escríbenos por WhatsApp y te asesoramos en el modelo, la medida y el color.",
      ],
    ],
    altSuffix: "tocador para peluquería con espejo",
    faq: [
      {
        question: "¿El tocador trae espejo?",
        answer: "Depende del modelo. Pregúntale a la asesora por WhatsApp cuáles traen espejo y sus medidas.",
      },
      {
        question: "¿Se puede instalar en la pared?",
        answer: "El tocador flotante va fijo a la pared. Pregúntale a la asesora cómo se instala el modelo que te interesa.",
      },
      {
        question: "¿Qué garantía tiene?",
        answer: "1 año de garantía. Somos fabricantes a nivel nacional.",
      },
    ],
  },
  "sillas-de-barberia": {
    title: "Silla de barbería y silla de barbero de fábrica | Magilus",
    description:
      "Silla de barbería hidráulica, con base firme y tapizado cómodo. Fabricantes en Cali y Bogotá, garantía de 1 año. Cotiza por WhatsApp.",
    h1: "Silla de barbería: la silla de barbero de fábrica",
    paragraphs: [
      [
        "En Magilus somos fabricantes de sillas de barbería para barberías, peluquerías y salones de belleza. Una buena silla de barbero le da a tu cliente comodidad durante el corte y el arreglo de barba, y a ti te deja trabajar a la altura correcta sin forzar la espalda. Es lo primero que se ve al entrar, por eso le da a tu barbería una imagen seria y profesional.",
      ],
      [
        "La silla de barbería hidráulica sube, baja y gira, así acomodas a cada cliente sin que se levante. Los modelos reclinables bajan el espaldar para el afeitado y el arreglo de barba, y la base firme mantiene la silla estable mientras trabajas. El tapizado es cómodo y se escoge en el color que combine con tu local. Somos fabricantes a nivel nacional y cada silla tiene garantía de 1 año.",
      ],
      [
        "Si buscas más opciones para tu salón, mira también nuestras ",
        { text: "sillas hidráulicas", href: "/sillas-hidraulicas" },
        " para peluquería. Para cambiar una base o una pieza, revisa ",
        { text: "herrajes y partes", href: "/herrajes-y-partes" },
        ", y completa el puesto con un ",
        { text: "tocador para peluquería", href: "/tocadores-camerino" },
        ". ",
        { text: "Auxiliar de barbería", href: "/auxiliares-de-peluqueria" },
        ": el carrito para tener las máquinas y los productos a la mano junto a la silla. Mira todos los ",
        { text: BARBERIA_LINK_TEXT, href: BARBERIA_PATH },
        ": sillas, tocadores y lavacabezas en un solo lugar. Escríbenos por WhatsApp y te asesoramos en el modelo y el color.",
      ],
    ],
    altSuffix: "silla de barbería para barbero",
    faq: [
      {
        question: "¿La silla de barbero es reclinable?",
        answer: "Depende del modelo. Pregúntale a la asesora por WhatsApp cuáles se reclinan.",
      },
      {
        question: "¿Puedo escoger el color del tapizado?",
        answer: "Sí. Pregúntale a la asesora los colores disponibles para el modelo que te interesa.",
      },
      {
        question: "¿Qué garantía tiene?",
        answer: "1 año de garantía. Somos fabricantes a nivel nacional.",
      },
    ],
  },
  // Tarjeta 13ric542 (mapa SEO v2): las 4 categorías que solo tenían la línea automática.
  // Enlaces entre ellas y a /sillas-hidraulicas; /muebles-para-salon-de-belleza se agrega cuando exista.
  recepciones: {
    title: "Recepción para peluquería y spa, de fábrica | Magilus",
    description:
      "Recepción para peluquería, spa y barbería: el mueble que recibe a tus clientes. Fabricantes en Cali y Bogotá, garantía de 1 año. Cotiza por WhatsApp.",
    h1: "Recepción para peluquería y spa",
    paragraphs: [
      [
        "En Magilus somos fabricantes de muebles de recepción para peluquerías, spas, barberías y salones de belleza. Una recepción para peluquería es lo primero que ve tu cliente al entrar: ahí lo saludas, agendas sus citas y recibes el pago, y desde la puerta le muestra que tu negocio es ordenado y profesional.",
      ],
      [
        "Un buen mueble de recepción te deja tener a la mano la agenda, el datáfono y los productos que vendes, y deja el resto del salón libre para trabajar. Somos fabricantes a nivel nacional, cada recepción tiene garantía de 1 año y te ayudamos a escoger el color que combine con tu espacio.",
      ],
      [
        "Para completar la entrada de tu salón, mira también nuestras ",
        { text: "salas de espera", href: "/salas-de-espera" },
        " y ",
        { text: "vitrinas", href: "/vitrinas" },
        ". Para los puestos de trabajo, revisa las ",
        { text: "sillas hidráulicas", href: "/sillas-hidraulicas" },
        " y las ",
        { text: "sillas neumáticas", href: "/sillas-neumaticas" },
        ". Escríbenos por WhatsApp y te asesoramos en el modelo y la medida.",
      ],
    ],
    altSuffix: "recepción para peluquería y spa",
  },
  "salas-de-espera": {
    title: "Sala de espera para peluquería y spa | Magilus",
    description:
      "Sala de espera para peluquería, barbería y spa: sofás para que tus clientes esperen cómodos su turno. Fabricantes en Cali y Bogotá, garantía de 1 año.",
    h1: "Sala de espera para peluquería",
    paragraphs: [
      [
        "En Magilus somos fabricantes de salas de espera para peluquerías, barberías, spas y salones de belleza. Una sala de espera para peluquería hace que tus clientes esperen su turno cómodos, sin quedarse de pie junto a los puestos de trabajo, y le da a la entrada de tu salón una imagen acogedora y profesional.",
      ],
      [
        "Una sala bien ubicada deja libres los pasillos y ayuda a que tu clienta se sienta bien atendida desde que llega. Te ayudamos a escoger el modelo y el color del tapizado que combine con tu salón. Somos fabricantes a nivel nacional y cada sala de espera tiene garantía de 1 año.",
      ],
      [
        "Para armar la entrada completa, combínala con una ",
        { text: "recepción para peluquería", href: "/recepciones" },
        " y una ",
        { text: "vitrina", href: "/vitrinas" },
        " para mostrar tus productos. Para los puestos de trabajo, mira las ",
        { text: "sillas hidráulicas", href: "/sillas-hidraulicas" },
        " y las ",
        { text: "sillas neumáticas", href: "/sillas-neumaticas" },
        ". Escríbenos por WhatsApp y te asesoramos.",
      ],
    ],
    altSuffix: "sala de espera para peluquería",
  },
  vitrinas: {
    title: "Vitrina para peluquería y salón de belleza | Magilus",
    description:
      "Vitrina para peluquería, barbería y spa: muestra a la vista los productos que vendes. Fabricantes en Cali y Bogotá, garantía de 1 año. Cotiza por WhatsApp.",
    h1: "Vitrina para peluquería y salón de belleza",
    paragraphs: [
      [
        "En Magilus somos fabricantes de vitrinas para peluquerías, barberías, spas y salones de belleza. Una vitrina para peluquería pone a la vista de tus clientes los productos que vendes, como shampoo, tratamientos, ceras o maquillaje, mientras esperan o pagan, y le da a tu salón una imagen ordenada y profesional.",
      ],
      [
        "Ubicada cerca de la recepción o de la sala de espera, la vitrina deja que el cliente vea los productos y pregunte por ellos. Además, los mantiene limpios, en orden y fáciles de encontrar. Somos fabricantes a nivel nacional y cada vitrina tiene garantía de 1 año.",
      ],
      [
        "Para completar la entrada de tu salón, mira también nuestras ",
        { text: "recepciones", href: "/recepciones" },
        " y ",
        { text: "salas de espera", href: "/salas-de-espera" },
        ". Para los puestos de trabajo, revisa las ",
        { text: "sillas hidráulicas", href: "/sillas-hidraulicas" },
        " y las ",
        { text: "sillas neumáticas", href: "/sillas-neumaticas" },
        ". Escríbenos por WhatsApp y te asesoramos en el modelo y la medida.",
      ],
    ],
    altSuffix: "vitrina para peluquería",
  },
  "sillas-neumaticas": {
    title: "Silla neumática para peluquería y barbería | Magilus",
    description:
      "Silla neumática para peluquería y barbería: sube y baja a la altura justa. Fabricantes en Cali y Bogotá, garantía de 1 año. Cotiza por WhatsApp.",
    h1: "Silla neumática para peluquería y barbería",
    paragraphs: [
      [
        "En Magilus somos fabricantes de sillas neumáticas para peluquerías, barberías, spas y salones de belleza. Una silla neumática para peluquería y barbería sube y baja para poner a tu cliente a la altura justa de cada servicio sin forzar la espalda, y le da a tu puesto de trabajo una imagen ordenada y profesional.",
      ],
      [
        "Mira los modelos de esta página y escoge el que mejor se adapte a tu espacio y a los servicios que haces; te ayudamos a escoger el color del tapizado que combine con tu salón. Somos fabricantes a nivel nacional y cada silla tiene garantía de 1 año.",
      ],
      [
        "Si buscas una silla con base hidráulica, mira las ",
        { text: "sillas hidráulicas", href: "/sillas-hidraulicas" },
        ". Para la entrada de tu salón, revisa nuestras ",
        { text: "recepciones", href: "/recepciones" },
        ", ",
        { text: "salas de espera", href: "/salas-de-espera" },
        " y ",
        { text: "vitrinas", href: "/vitrinas" },
        ". Escríbenos por WhatsApp y te asesoramos en el modelo y el color.",
      ],
    ],
    altSuffix: "silla neumática para peluquería y barbería",
  },
  // Tarjeta fm0o0rny: texto propio; título y descripción siguen siendo los automáticos (con el conteo de modelos).
  "poltronas-tipo-spa": {
    h1: "Poltrona spa pedicure y silla para pedicure",
    paragraphs: [
      [
        "En Magilus somos fabricantes de poltronas tipo spa para salones de uñas, spas y manicuristas independientes. Una poltrona spa pedicure le da a tu clienta un asiento amplio y cómodo mientras le haces el pedicure, y a ti te deja trabajar sus pies en una postura cómoda, sin forzar la espalda.",
      ],
      [
        "Si buscas una silla para pedicure, en esta página encuentras varios modelos de poltrona: escoge el que mejor se adapte a tu espacio y al estilo de tu salón, y te ayudamos a escoger el color del tapizado. Somos fabricantes a nivel nacional y cada poltrona tiene garantía de 1 año.",
      ],
      [
        "Para armar el puesto de pedicure completo, súbela a una ",
        { text: "tarima de pedicure", href: "/tarimas-pedicure" },
        " y suma un ",
        { text: "butaco para la manicurista", href: "/butacos-mani-y-pedy" },
        ". Si también haces manos, mira nuestras ",
        { text: "mesas de manicura", href: "/mesa-manicura" },
        " y los ",
        { text: "esmalteros", href: "/esmalteros" },
        " para tener los esmaltes a la vista. Escríbenos por WhatsApp y te asesoramos en el modelo y el color.",
      ],
    ],
    altSuffix: "poltrona spa para pedicure",
    faq: [
      {
        question: "¿De qué colores vienen las poltronas?",
        answer: "Te ayudamos a escoger el color del tapizado que combine con tu salón. Pregúntale a la asesora los colores disponibles.",
      },
      {
        question: "¿Qué medidas tienen?",
        answer: "Depende del modelo: las medidas están en cada ficha. Si no aparecen, pregúntale a la asesora.",
      },
      {
        question: "¿Tienen garantía?",
        answer: "Sí, 1 año de garantía. Somos fabricantes a nivel nacional.",
      },
    ],
  },
  "butacos-mani-y-pedy": {
    // Tarjeta xpke3bux (Search Console 28 d hasta 10-dic-2026: 0 clics con 18 impresiones; "sillas para pedicure"
    // en pos. 10). Título y descripción fijos: el automático decía "25 modelos" y la primera página muestra 24.
    title: "Butaco para manicure y silla para pedicure | Magilus",
    titleWithPrice: "Butaco para manicure y silla para pedicure desde {desde} | Magilus",
    description:
      "Butaco para manicure, silla para pedicure y silla para manicurista: butacos para uñas de fábrica en Cali y Bogotá. Garantía de 1 año.",
    descriptionWithPrice:
      "Butaco para manicure, silla para pedicure y silla para manicurista desde {desde}: butacos para uñas de fábrica en Cali y Bogotá. Garantía de 1 año.",
    // Tarjeta hebh2je2: «sillas para pedicure» y «sillas para manicure» en el H1 y el primer párrafo.
    h1: "Sillas para pedicure y manicure: silla para manicurista y butaco para manicure",
    paragraphs: [
      [
        "En Magilus somos fabricantes de butacos, sillas para pedicure y sillas para manicure. Una buena silla para manicurista te deja trabajar a la altura justa de las manos o los pies de tu clienta, moverte alrededor del puesto y terminar el día sin dolor de espalda.",
      ],
      [
        "Aquí encuentras varios modelos de butacos para uñas: el butaco para manicure, para trabajar sentada junto a la mesa; la silla para pedicure, para atender frente a la poltrona, y la silla flor, que le da un toque distinto a tu salón. Te ayudamos a escoger el color del tapizado, y como somos fabricantes a nivel nacional cada butaco tiene garantía de 1 año.",
      ],
      [
        "Para el puesto de manos, combínalo con una de nuestras ",
        { text: "mesas para uñas", href: "/mesa-manicura" },
        " y un ",
        { text: "esmaltero", href: "/esmalteros" },
        ". Para el puesto de pies, mira las ",
        { text: "poltronas tipo spa", href: "/poltronas-tipo-spa" },
        " y las ",
        { text: "tarimas de pedicure", href: "/tarimas-pedicure" },
        ". Escríbenos por WhatsApp y te asesoramos en el modelo y el color.",
      ],
    ],
    altSuffix: "butaco para manicure y silla para pedicure",
    faq: [
      {
        question: "¿Qué butaco me sirve para manicure y para pedicure?",
        answer: "Depende de la altura de tu mesa o de tu poltrona. Cuéntale a la asesora cómo es tu puesto y te ayuda a escoger.",
      },
      {
        question: "¿De qué colores vienen?",
        answer: "Te ayudamos a escoger el color del tapizado que combine con tu salón. Pregúntale a la asesora los colores disponibles.",
      },
      {
        question: "¿Tienen garantía?",
        answer: "Sí, 1 año de garantía. Somos fabricantes a nivel nacional.",
      },
    ],
  },
};

export function getCategorySeoContent(slug: string | null | undefined): CategorySeoPage | null {
  const key = slug?.trim() ?? "";
  return Object.hasOwn(CATEGORY_SEO_CONTENT, key) ? CATEGORY_SEO_CONTENT[key] : null;
}

/** true si la entrada trae su propio título y descripción de Google (si no, van los automáticos). */
export function hasFixedSeoMeta(seo: CategorySeoPage): seo is CategorySeoContent {
  return Boolean(seo.title && seo.description);
}

/** Title y description de Google: con precio, la versión `{desde}`; sin precio, la versión fija. */
export function fillCategorySeoPrice(
  seo: CategorySeoContent,
  minPriceLabel: string | null,
): { title: string; description: string } {
  if (!minPriceLabel) {
    return { title: seo.title, description: seo.description };
  }
  // Con función: un "$" del precio no se lee como patrón de replace.
  const fill = (template: string) => template.replace("{desde}", () => minPriceLabel);
  return {
    title: seo.titleWithPrice ? fill(seo.titleWithPrice) : seo.title,
    description: seo.descriptionWithPrice ? fill(seo.descriptionWithPrice) : seo.description,
  };
}

export function categorySeoParagraphText(paragraph: CategorySeoSegment[]): string {
  return paragraph.map((segment) => (typeof segment === "string" ? segment : segment.text)).join("");
}

/** JSON-LD FAQPage con el mismo texto de las preguntas visibles (Google lo ignora si no coincide). */
export function categoryFaqJsonLd(items: ProductFaqItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}
