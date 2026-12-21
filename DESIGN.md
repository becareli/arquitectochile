# DESIGN.md — ArquitectoChile.com

Fuente: Manual de Marca v1.0 (nov-2026), con una excepción: los colores del sitio siguen siendo los actuales (ver sección Color). Esta es la guía visual que Claude y Impeccable deben seguir al editar el sitio.

## Regla base: mobile first (Patricio, 10-dic-2026)
- La mayoría de los visitantes llega desde el celular. Todo se diseña primero para celular y después se amplía a computador.
- Antes de publicar, revisar cada cambio en 360 px de ancho: la página no puede desbordarse hacia los lados (el ancho de la página tiene que ser igual al de la pantalla).
- En celular, las filas con texto y botón se apilan en columna y el botón ocupa todo el ancho (`flex-col sm:flex-row`, botón `w-full sm:w-auto`).

## Esencia
- Promesa: rigor normativo con trato cercano. "Reviso como revisa la DOM, porque lo fui."
- Valores: profesionalismo, confianza, cercanía. No es marca de lujo ni de sostenibilidad.
- Públicos: (1) arquitectos colegas que necesitan revisor independiente; (2) propietarios que necesitan permisos, recepción final, regularización, fusión o diseño.

## Color (decisión de Patricio, 30-nov-2026)
Se mantienen los colores ACTUALES del sitio web. No aplicar los del manual de marca al sitio: se probó en una rama y se descartó porque se ve mejor como está.

| Rol | Hex | Uso |
|---|---|---|
| Azul oscuro (navy) | #0F172A | Fondos oscuros, títulos y bloques destacados |
| Naranjo | #F97316 | Botones y llamados a la acción. Texto encima: blanco |
| Naranjo hover | orange-600 (Tailwind) | Estado al pasar el mouse |
| Texto | gris oscuro / gris medio | Texto corrido y secundario |
| Fondos | blanco y grises claros | Páginas, tarjetas y secciones alternas |

Reglas:
- Predominan los fondos claros; el azul oscuro da contraste y el naranjo se reserva para llamados a la acción.
- Botones naranjos con texto blanco (como están hoy). No cambiarlos a texto azul.
- No usar #1D2530 ni #F97015 del manual en el sitio.
- Prohibido: morado, índigo y degradados de moda.
- El logo mantiene sus propios colores (azul y verde) y no se recolorea.
- Nombre escrito junto al logo: "ArquitectoChile" en navy y ".com" en gris (gray-400). El ".com" no va en naranjo: el naranjo es solo para acciones y en texto pequeño sobre blanco se lee mal.

## Tipografía
- Inter para todo. Pesos: 800 títulos de impacto, 700 títulos, 600 subtítulos, 400 texto.
- Escala (px): display 56, h1 40, h2 28, h3 20, cuerpo 16, pequeño 14, etiqueta 12.
- No usar texto de 12 px para contenido que se lee (solo etiquetas).
- Inter es decisión de marca: no cambiarla aunque un detector la marque como común.

## Formas y espaciado
- Radio 8 px en botones y tarjetas; 16 px en contenedores grandes.
- Espaciado 8 / 16 / 24 / 48 px. Mucho blanco, alineación a la izquierda.
- Inspiración: planos y líneas técnicas (cotas, grillas finas en logo-blue). Nada de ilustración decorativa.
- Evitar barras de color en el borde lateral de las tarjetas; usar borde completo, fondo surface o un ícono.

## Íconos e imágenes
- Íconos de línea (trazo 1,5–2 px) en navy o logo-blue. Sin 3D ni emojis en piezas formales.
- Fotos reales de obras, expedientes, planos y de Patricio. No usar renders genéricos de casas de lujo ni fotos de stock como prueba de trabajo.
- Diagramas: fondo blanco, líneas logo-blue, destacado orange, texto navy.
- Croquis en páginas de venta (Patricio, 20-dic-2026): nada de esquemas técnicos duros ni genéricos. Escenas con vida a mano alzada: trazo blanco de pluma sobre azul, ventanas encendidas en luz cálida, lo nuevo en naranjo y personas usando la casa. Referencia: `client/public/images/diseno-arquitectura-*.webp`.
- Nunca publicar documentos con RUT, roles o direcciones de clientes sin anonimizar.

## Logo
- No se recolorea, deforma ni lleva efectos. Fondo blanco o surface; sobre navy, usar la versión nocturna.
- Versión nocturna (decisión de Patricio, 20-dic-2026; única excepción a lo anterior): sobre azul oscuro va sin placa blanca, con techos azul y verde luminosos, letras blancas y la ventana encendida en luz cálida. Archivo: `client/public/images/logo-nocturno.webp` (trae 56/895 de margen por lado para el resplandor; se compensa con margen negativo). Nunca usarla sobre fondos claros.
- Pie de página (idea de Patricio, 20-dic-2026): la casa del logo rompe la línea superior del pie y se asoma sobre la sección anterior; la línea del pie es el suelo de la casa. Archivo: `client/public/images/logo-nocturno-casa.webp` (interior azul). La sección anterior lleva 76 px extra de aire para que los techos no tapen contenido. Debe verse igual en todas las páginas, siempre sobre fondo claro (Patricio, 21-dic-2026): si la página termina en una sección oscura, usar `<Footer cielo />`, que agrega una franja clara. No crear pies de página distintos.
- Ancho mínimo 120 px en piezas impresas y documentos. En el encabezado de la web manda la altura: mínimo 44 px de alto en celular.
- Área de respeto: la altura de la ventana del logo por cada lado.
- En la web se usa el archivo recortado al dibujo, sin margen transparente (`client/src/assets/ArquitectoChile_logo_recortado.webp`). El original cuadrado de 1024 px tiene mucho margen y hace que el logo se vea la mitad de grande.
- Encabezado (decisión de Patricio, 10-dic-2026): logo completo (techos + "ARQUITECTO Chile.com") y, al lado, el nombre escrito. Se mantiene así aunque el nombre se repita; en celular se ve solo el logo.

## Tono de los textos
- Trato de usted, de colega a colega. Frases cortas, un verbo de acción por llamado ("Envíe su expediente").
- Toda afirmación normativa cita su fuente (OGUC, LGUC, DDU, ley).
- Evitar superlativos vacíos, promesas de plazo que dependen de la DOM y emojis.
- Un solo nombre de marca: "ArquitectoChile.com – Arquitecto Patricio Becar". Experiencia: 27 años (desde 1999).

## Animación
- Sutil y con propósito. Entradas suaves (ease-out), sin rebotes ni efectos que distraigan.
- Máximo un efecto destacado por pantalla (por ejemplo, en el hero).

## Para Claude / Impeccable
- Antes de cambiar estilos, leer este archivo.
- Colores: respetar los actuales del sitio; no reemplazar por los del manual.
- No tocar lógica, formularios ni rutas al hacer cambios visuales.
