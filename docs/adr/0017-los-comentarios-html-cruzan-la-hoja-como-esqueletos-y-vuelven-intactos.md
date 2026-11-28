# 17. Los comentarios HTML cruzan la hoja como esqueletos y vuelven intactos

Fecha: 2026-11-28 · Estado: aceptado

## Contexto

Un documento puede llevar comentarios HTML (`<!-- … -->`) que no se ven: un
artículo guarda en uno, bajo el título, el número de su entrada, el extracto y
las notas para publicarlo. Al revisarlo en el editor visual y guardar, el
comentario desaparecía del archivo, siempre.

La causa estaba en la vuelta de la hoja al Markdown. Escribir en la hoja rehace
el Markdown con Turndown (`updateMarkdown`), y Turndown solo convierte nodos de
texto y elementos: su recorrido (`process`) devuelve una cadena vacía para
cualquier otro, y un comentario es un nodo de tipo 8. Bastaba una letra en la
hoja para que todos los comentarios del documento se fueran, y como en pantalla
no se ven, nada lo delataba hasta abrir el archivo.

La ida tenía su propio problema. Antes de marked, el Markdown pasa por la
preparación de la hoja —fórmulas (`protectMathSegments`), notas al pie
(`preparePreviewFootnotes`), escapes—, que no sabe qué es un comentario: una
línea `[^1]: …` se sacaba del comentario para hacerla nota, y un `$` de dentro
podía emparejarse con otro de fuera y tomar por fórmula lo que había entre
los dos. Y un `<!--` sin cerrar hacía que el navegador se
tragara todo lo que venía detrás: no se veía, y lo que no se ve se pierde al
editar.

No había ninguna decisión anterior de quitar los comentarios: ni ADR, ni
entrada del historial, ni incidencia. La 2.47.0 conservó el HTML crudo de
audio, vídeo y marcos (`turndownService.keep`), y los comentarios se quedaron
fuera porque `keep` también trabaja solo con elementos.

## Decisión

Los comentarios viven en `html-comments.js`, sin DOM, y cruzan la hoja en los
dos sentidos como un **esqueleto**: otro comentario con su número y, por cada
línea, solo la sangría que la sitúa (y las marcas `>` si el comentario está en
una cita) seguida de `@@`. Nada de su texto pasa por ninguna conversión.

- **Ida** (`updateHtml`): antes que nada, `setAsideMarkdownComments` cambia cada
  comentario por su esqueleto. Tiene las mismas líneas, así que el seguimiento
  entre el editor y la hoja no se desajusta, y marked lo trata igual que al
  original: bloque si abría bloque, en línea si iba dentro de un párrafo. En el
  HTML que sale, `restoreCommentsInHtml` devuelve cada comentario, línea a
  línea con la sangría que haya dejado marked (una lista quita la suya; una
  cita, su `> `). Lo que guarda una nota al pie para volver al Markdown
  (`note.source`) lleva también sus comentarios.
- **Vuelta** (`updateMarkdown`): `setAsideSheetComments` cambia cada nodo de
  comentario de la hoja por un elemento propio, `<edimark-comment>`, y anota si
  estaba entre bloques o dentro de un párrafo. La regla `edimarkComment` de
  Turndown escribe su esqueleto, en un bloque suyo o en línea; así la regla de
  la lista y la de la cita le ponen su sangría y su `> ` como al resto. Al
  final, después de las fórmulas, `restoreSheetComments` devuelve el texto. Lo
  que Turndown deja tal cual (un audio en su figura, una tabla en HTML) sale
  con el elemento dentro, y también se cambia por el comentario.
- Lo que está en un bloque de código cercado o en un código en línea no es un
  comentario; lo que está dentro de un comentario no es código. Se lee de
  izquierda a derecha, como marked.
- Un `<!--` sin cerrar se enseña como texto en la hoja y vuelve igual al
  Markdown: el resto del documento se ve y se puede editar, y el texto avisa
  de que falta cerrarlo.
- Lo pegado de fuera llega sin comentarios (`stripUnsafeHtml`): los de Word
  (`<!--[if !supportLists]-->` en cada viñeta) o los de los fragmentos de una
  web no son del documento. Chromium ya los quitaba al insertar; Firefox los
  metía en la hoja, y ahora la hoja los habría devuelto al Markdown.

## Alternativas descartadas

- **Una regla de Turndown sobre el nodo de comentario.** No hay forma: las
  reglas solo se consultan para elementos.
- **Pasar a Turndown un elemento con el texto del comentario dentro.** Turndown
  junta los espacios de todo texto que no esté en un `<pre>` antes de aplicar
  ninguna regla: el comentario de varias líneas volvía en una. Por eso se
  guarda aparte, como los `<style>` (`documentStylesInTransit`).
- **Devolver el comentario entero desde la regla.** Sale bien en el cuerpo,
  pero la regla de la lista sangra cada línea de lo que contiene y la de la
  cita le pone `> `: un comentario de varias líneas dentro de una lista
  perdía su sangría o la duplicaba. Con el esqueleto, esas reglas trabajan
  sobre sus líneas y el texto se pone al final.
- **Proteger los comentarios solo a la vuelta.** Dejaba la ida como estaba: las
  notas al pie y los `$` de dentro se seguían interpretando.
- **Quitar el comentario de la hoja y conservarlo fuera de ella.** La hoja se
  edita: no hay forma fiable de saber dónde volver a ponerlo si se borra o se
  mueve el texto de al lado. En la hoja, el comentario se mueve con lo que lo
  rodea y desaparece si se borra lo que lo contiene, como cualquier otro nodo.

## Consecuencias

- Los comentarios sobreviven a abrir, editar en cualquiera de los dos paneles
  y guardar, en cualquier posición y con cualquier contenido. Exportar no
  cambia: Pandoc ya los recibía tal cual.
- Un comentario dentro de un párrafo que contenga una línea en blanco se trata
  como comentario, que es lo que hacía el navegador, aunque CommonMark lo
  partiría en dos párrafos. Su esqueleto lleva `@@` también en las líneas en
  blanco para no partir el párrafo.
- Borrar en la hoja un trozo que contiene un comentario se lo lleva, como al
  texto que lo rodea.
- Hay un archivo más que cargar (`index.html` y `appFiles` del escritorio).

## Evidencia

- Turndown 7.1.1 (`node_modules/turndown/lib/turndown.cjs.js`): `process`
  convierte solo `nodeType === 3` y `nodeType === 1`; el resto devuelve `''`.
- Reproducción: el artículo que lo destapó, copiado aparte, perdía su
  comentario al escribir una letra en la hoja; la prueba
  `los comentarios HTML sobreviven enteros…`, escrita antes del arreglo,
  fallaba con todos los comentarios del documento perdidos salvo el de la nota
  al pie, que vuelve por su propio atributo.
- Pegar desde Word en Firefox sin `stripUnsafeHtml` dejaba en el Markdown
  `<!--[if !supportLists]-->·<!--[endif]-->`; en Chromium, no.

## Riesgos y limitaciones

- La lectura de bloques de código es la misma sencilla que usan las notas al
  pie: cercas de hasta tres espacios de sangría y comillas invertidas. Un
  comentario dentro de un bloque de código sangrado se protege igual y vuelve
  escapado, como lo pinta marked.
- Si el Markdown parte un esqueleto entre dos elementos (un comentario que
  empieza en un título y acaba en el párrafo siguiente), el comentario vuelve
  entero con su texto original, aunque el HTML de alrededor quede como lo
  arregle el navegador.
- Turndown deja las líneas en blanco de una cita como `> `, con o sin
  comentarios.

## Validación

- `test/html-comments.test.mjs` (`npm run test:comments`, dentro de
  `test:all`): código, `<!--` sin cerrar, `<!-->`, sangría de lista y de cita,
  líneas en blanco en un párrafo, bloque sangrado, esqueleto partido.
- Pruebas de navegador en Chromium y Firefox: un documento con comentarios
  bajo el título, en línea, entre párrafos, en listas, en una cita, en una
  figura con audio, en una celda y en una nota al pie vuelve igual tras dos
  ediciones en la hoja, sin enseñar nada de ellos; un `<!--` sin cerrar no se
  come el resto; los comentarios en código se ven como código; pegar de Word
  no mete los suyos; y el muestrario del perfil Markdown lleva dos comentarios
  que se comprueban en la hoja, a la vuelta y en el HTML exportado.
- El artículo real, copiado aparte, en Chromium y Firefox de escritorio y de
  móvil: comentario intacto, oculto en la hoja y sin errores de JavaScript.
