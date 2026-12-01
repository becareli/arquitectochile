# DESIGN.md — ArquitectoChile.com

Fuente: Manual de Marca v1.0 (nov-2026). Este archivo es la guía visual que Claude y Impeccable deben seguir al editar el sitio. Si algo choca con el manual, gana el manual.

## Esencia
- Promesa: rigor normativo con trato cercano. "Reviso como revisa la DOM, porque lo fui."
- Valores: profesionalismo, confianza, cercanía. No es marca de lujo ni de sostenibilidad.
- Públicos: (1) arquitectos colegas que necesitan revisor independiente; (2) propietarios que necesitan permisos, recepción final, regularización, fusión o diseño.

## Color (tokens)
| Token | Hex | Uso |
|---|---|---|
| navy | #1D2530 | Títulos, encabezados, bloques destacados (30%) |
| orange | #F97015 | Botones y llamados a la acción (10%). Texto encima: navy |
| orange-dark | #C2410C | Enlaces y palabras destacadas sobre fondo claro |
| logo-blue | #1E7DBE | Íconos, líneas de diagramas, detalles |
| logo-green | #38B26A | Solo dentro del logo |
| ink | #263238 | Texto corrido |
| ink-muted | #5B6573 | Bajadas y texto secundario |
| surface | #F4F7FA | Fondos de tarjetas y secciones alternas |
| white | #FFFFFF | Páginas (60% con surface) |

Reglas:
- 60% fondos claros, 30% navy, 10% naranjo. El naranjo nunca es fondo de textos largos.
- Botón naranjo = texto navy (5,3:1). Blanco sobre naranjo NO cumple (2,9:1).
- logo-blue y grises no se usan en texto pequeño.
- Prohibido: morado, índigo, degradados de moda y cualquier color fuera de esta tabla.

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
- Nunca publicar documentos con RUT, roles o direcciones de clientes sin anonimizar.

## Logo
- No se recolorea, deforma ni lleva efectos. Fondo blanco o surface; sobre navy, usar placa blanca con margen.
- Ancho mínimo 120 px. Área de respeto: la altura de la ventana del logo por cada lado.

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
- Tokens de código: usar variables CSS (`--navy`, `--orange`, etc.), no hex sueltos en los componentes.
- No tocar lógica, formularios ni rutas al hacer cambios visuales.
