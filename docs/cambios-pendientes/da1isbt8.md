## Pantallas

- `inicio_magilus_com`: el inicio `/` de la tienda se arma en `src/components/store/home-hero.tsx`: H1 de Configuración (sin cambio), subtítulo fijo «Fabricantes a nivel nacional · Envío a toda Colombia · 1 año de garantía y 5 años en el sistema hidráulico» (`HOME_HERO_SUBTITLE`), un botón «Cotiza por WhatsApp» y el enlace «Ver catálogo», foto de un salón entregado y 7 tarjetas por tipo de negocio con los mismos enlaces y textos ancla de antes (`HOME_CATEGORY_LINKS` en `src/lib/home-category-links.ts`, con prueba). La foto de cada tarjeta es la portada de una categoría (la misma de «Busca tu categoría»). La tarjeta destacada muestra el nombre completo, foto arriba sobre fondo claro. La meta description del inicio sigue saliendo de Configuración (texto de la portada), ya no se ve en la página.

## Riesgos de operación

- `foto_salon_inicio`: la foto principal del inicio es el archivo `public/inicio/salon-entregado.webp` (horizontal 3:2, ~960×640, < 120 KB). Si no está en el repo, el inicio muestra la tarjeta destacada en su lugar. Se cambia subiendo otro archivo con ese mismo nombre (va en la imagen Docker, no en el volumen de subidas).
