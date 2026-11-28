# 18. Lo que vuelve de la hoja no lleva espacios que el autor no escribió

Fecha: 2026-11-28 · Estado: aceptado

## Contexto

Escribir en el editor visual rehace el Markdown con Turndown (`updateMarkdown`),
y tres cosas metían en el archivo espacios que nadie había escrito:

1. **Los espacios duros del navegador.** En HTML, un espacio junto a otro, o al
   principio o al final de una línea, no se ve. Para que lo que se escribe se
   vea, el navegador cambia esos espacios por U+00A0, alternando con espacios
   normales, y el carácter llegaba al Markdown. En Firefox con la ventana
   estrecha bastaba con pulsar «Fin» en un párrafo de varias líneas, que deja
   el cursor tras el espacio en que se parte la línea, y escribir un espacio y
   una letra; en cualquier navegador, con escribir dos espacios seguidos o uno
   al final del párrafo. `sanitizeHtmlForMarkdown` quería cambiar todos los
   U+00A0 por espacios, pero busca el carácter, y el HTML de la hoja
   (`innerHTML`) lo escribe como `&nbsp;`: no cambiaba ninguno. Solo las
   celdas de tabla, que se limpian en el árbol (`cleanWordTables`), los
   perdían todos.
2. **Las líneas en blanco de una cita.** La regla de Turndown pone `> ` delante
   de cada línea, también de las vacías.
3. **Los puntos de lista separados por líneas en blanco.** La regla
   `edimarkListItem` sangraba también el salto que cierra el punto, y la
   sangría se quedaba sola en una línea. Esa línea era, de hecho, la que
   separaba un punto del siguiente.

Ninguno cambiaba el significado del documento, pero el archivo se llenaba de
espacios al final de línea y de caracteres invisibles con solo tocar la hoja,
y las diferencias entre versiones salían donde no se había editado nada.

## Decisión

- **Espacios duros** (`sinEspaciosDurosDeLaEdicion`, antes de Turndown y solo
  si el HTML tiene alguno): un U+00A0 de la hoja se cambia por un espacio
  cuando toca un espacio normal, un salto de línea, o el principio o el final
  de su línea (un bloque o un `<br>`), mirando también el texto vecino de otra
  etiqueta del mismo bloque. Esos son los sitios donde lo pone el navegador.
  El que va entre dos caracteres que no son espacios (`10 km`, `« hola »`)
  es el que escribe el autor, y se queda. Dentro de `pre` y `code` no se toca
  nada.
- **Citas**: una regla propia, `edimarkBlockquote`, igual que la de Turndown
  salvo que las líneas en blanco quedan en `>` (y `> >` en una cita dentro de
  otra). En Markdown, `>` y `> ` significan lo mismo, y una línea con texto que
  acabe en dos espacios, que es un salto visible, no se toca.
- **Listas**: la regla de los puntos deja vacía también la última línea con
  solo sangría y añade el salto que separa un punto del siguiente. Un punto
  separado sigue separado y uno junto sigue junto.

## Alternativas descartadas

- **Quitar todos los U+00A0, como pretendía `sanitizeHtmlForMarkdown`.** Se
  llevaría también los del autor, que en castellano y en francés separan una
  cifra de su unidad o las comillas de su texto. Hoy se conservan, aunque fuera
  por accidente, y quitarlos sería perder algo que se escribió a propósito.
- **Que la hoja no los cree** (`white-space: pre-wrap` en el editor visual):
  los navegadores escriben entonces espacios normales, pero la hoja enseñaría
  los saltos de línea del Markdown y los espacios repetidos tal cual, y dejaría
  de verse como se imprime.
- **Comparar con el Markdown anterior** para saber qué espacios duros son
  nuevos: exige alinear los dos textos y falla justo cuando se edita al lado de
  uno del autor.

## Consecuencias

- Un espacio duro que ya estaba en el archivo en uno de esos sitios (al final
  de un párrafo, junto a un espacio) desaparece la primera vez que se edita la
  hoja. Lo más probable es que lo dejara este mismo fallo en una edición
  anterior: el artículo que lo destapó tenía uno así al final de un párrafo.
- Un espacio duro del autor al principio o al final de una línea se pierde. No
  separa nada que se vea.
- Las citas y las listas vuelven de la hoja igual que entraron, sin espacios al
  final de línea.

## Evidencia

- Turndown 7.1.1 (`node_modules/turndown/lib/turndown.cjs.js`): la regla
  `blockquote` hace `content.replace(/^/gm, '> ')`.
- Las tres pruebas nuevas, escritas antes del arreglo, fallaban en Chromium y
  en Firefox: tres espacios duros del navegador en el Markdown, `> ` en las
  líneas en blanco de las citas y líneas con solo sangría tras los puntos.
- El serializador HTML escribe U+00A0 como `&nbsp;` en el texto y en los
  atributos ([especificación de HTML, «Serializing HTML fragments»](https://html.spec.whatwg.org/multipage/parsing.html#serialising-html-fragments)).

## Riesgos y limitaciones

- La regla mira el carácter vecino, no la intención: un U+00A0 del navegador
  entre dos letras se quedaría. No se ha visto ninguno así.
- Las celdas de tabla siguen perdiendo todos sus espacios duros
  (`cleanWordTables`), también los del autor.
- Un `&nbsp;` escrito como entidad en el Markdown vuelve de la hoja como el
  carácter U+00A0, igual que antes.

## Validación

- Pruebas de navegador en Chromium y Firefox: `escribir en la hoja no deja en
  el Markdown los espacios duros del navegador` (ventana de 390 px, el autor
  conserva su `10 km`) y `las citas y las listas separadas vuelven de la hoja
  sin espacios al final de línea` (cita con cita dentro, lista numerada y de
  viñetas con puntos separados: el Markdown vuelve idéntico). La de los
  comentarios del ADR 17 compara ahora el texto exacto, sin pasar por alto los
  espacios.
- El artículo real, copiado aparte, en Chromium y Firefox de escritorio y de
  móvil: ningún espacio duro nuevo; se queda el del autor entre una palabra y
  un enlace y se va el que había suelto al final de un párrafo.
