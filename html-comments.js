/*
  Los comentarios HTML (`<!-- … -->`) del documento.

  No se ven, pero son del documento: un artículo guarda en ellos sus notas
  internas, el extracto o lo que haya que recordar al publicarlo. Tienen que
  salir de la hoja exactamente como entraron, y por dos caminos los perdían o
  los estropeaban:

  - A la ida, el Markdown pasa por la preparación de la hoja (fórmulas, notas
    al pie, escapes) antes de llegar a marked, y esa preparación no sabe qué
    es un comentario: una línea `[^1]: …` se sacaba de él como nota al pie, y
    un `$` de dentro podía emparejarse con otro de fuera.
  - A la vuelta, Turndown convierte solo texto y elementos, y un comentario no
    es ninguna de las dos cosas: desaparecía del Markdown en cuanto se
    escribía una letra en la hoja, y del archivo al guardar.

  La solución es la misma en los dos sentidos: cada comentario cruza la
  conversión como un «esqueleto», otro comentario con su número y con sus
  mismos saltos de línea y sangrías, y nada más dentro. Marked lo trata igual
  que al original —bloque si era bloque, en línea si iba en línea— y lo que
  añade o quita un contenedor (la sangría de una lista, el `> ` de una cita)
  se lee en el esqueleto para devolver cada línea en su sitio. El texto del
  comentario no pasa por ninguna conversión.

  Un `<!--` sin cerrar no es un comentario: el navegador se tragaría todo lo
  que viene detrás, y lo que no se ve se pierde al editar. Se enseña como
  texto, que es también lo que avisa de que falta cerrarlo, y vuelve igual.

  Sin DOM, para poder probarlo con `node --test`.
*/
(function initHtmlComments(root, factory) {
  const exported = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  } else {
    root.EdiMarkHtmlComments = exported;
  }
}(typeof window !== 'undefined' ? window : globalThis, function htmlCommentsFactory() {
  const OPEN = '<!--';
  const CLOSE = '-->';
  const MARK = '@@';
  const UNCLOSED = '@@EDIMARKUNCLOSEDCOMMENT@@';
  const SKELETON_HEAD = `${OPEN}${MARK}EDIMARKCOMMENT`;

  // Lo que hay delante de `<!--` cuando el comentario abre un bloque: sangría,
  // marcas de cita y de lista. Con cualquier otra cosa va dentro de un párrafo.
  const BLOCK_PREFIX = /^[ \t]*(?:(?:>|[-+*]|\d{1,9}[.)])[ \t]*)*$/;
  const QUOTED_PREFIX = /^[ \t>]*/;
  const PLAIN_PREFIX = /^[ \t]*/;

  const SKELETON_RE = /<!--@@EDIMARKCOMMENT(\d+)@@((?:\n[ \t>]*(?:@@)?)*)-->/g;
  const ESCAPED_SKELETON_RE = /&lt;!--@@EDIMARKCOMMENT(\d+)@@((?:\n(?:[ \t]|&gt;)*(?:@@)?)*)--&gt;/g;
  // Un esqueleto que el Markdown haya partido entre dos elementos.
  const BROKEN_SKELETON_RE = /<!--@@EDIMARKCOMMENT(\d+)@@(?!-->)[\s\S]*?@@-->/g;
  const ESCAPED_BROKEN_SKELETON_RE = /&lt;!--@@EDIMARKCOMMENT(\d+)@@(?!--&gt;)[\s\S]*?@@--&gt;/g;
  const UNCLOSED_RE = /@@EDIMARKUNCLOSEDCOMMENT@@/g;

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /*
    Recorre el Markdown de izquierda a derecha, como lo lee marked: lo que
    está en un bloque de código cercado o en un código en línea no es un
    comentario, y lo que va dentro de un comentario no es código. Devuelve
    cada `<!--` con su cierre, o sin él.
  */
  function findHtmlComments(markdown) {
    const text = String(markdown || '');
    const found = [];
    if (!text.includes(OPEN)) return found;
    const length = text.length;
    let index = 0;
    let lineStart = 0;
    let fence = null;
    while (index < length) {
      if (index === lineStart) {
        let lineEnd = text.indexOf('\n', index);
        if (lineEnd === -1) lineEnd = length;
        const fenceMatch = /^ {0,3}(`{3,}|~{3,})/.exec(text.slice(index, lineEnd));
        if (fenceMatch || fence) {
          if (fenceMatch) {
            const marker = fenceMatch[1][0];
            if (!fence) fence = marker;
            else if (fence === marker) fence = null;
          }
          index = lineEnd + 1;
          lineStart = index;
          continue;
        }
      }
      const char = text[index];
      if (char === '\n') {
        index += 1;
        lineStart = index;
        continue;
      }
      if (char === '\\') {
        index += text[index + 1] === '\n' ? 1 : 2;
        continue;
      }
      if (char === '`') {
        let run = 1;
        while (text[index + run] === '`') run += 1;
        const end = closingBacktickRun(text, index + run, run);
        index = end === -1 ? index + run : end + run;
        lineStart = text.lastIndexOf('\n', index - 1) + 1;
        continue;
      }
      if (char === '<' && text.startsWith(OPEN, index)) {
        // `<!-->` y `<!--->` ya son comentarios vacíos para el navegador.
        const close = text.indexOf(CLOSE, index + 2);
        const prefix = text.slice(lineStart, index);
        if (close === -1) {
          found.push({ start: index, end: index + OPEN.length, closed: false });
          index += OPEN.length;
          continue;
        }
        found.push({
          start: index,
          end: close + CLOSE.length,
          closed: true,
          inline: !BLOCK_PREFIX.test(prefix),
          quoted: QUOTED_PREFIX.exec(prefix)[0].includes('>'),
        });
        index = close + CLOSE.length;
        lineStart = text.lastIndexOf('\n', index - 1) + 1;
        continue;
      }
      index += 1;
    }
    return found;
  }

  // El cierre de un código en línea: otra tanda de las mismas comillas, sin
  // pasar de una línea en blanco, que acaba el párrafo.
  function closingBacktickRun(text, from, run) {
    const fence = '`'.repeat(run);
    const blank = /\n[ \t]*\n/g;
    blank.lastIndex = from;
    const paragraphEnd = blank.test(text) ? blank.lastIndex : text.length;
    let candidate = text.indexOf(fence, from);
    while (candidate !== -1 && candidate < paragraphEnd) {
      let after = candidate + run;
      if (text[after] !== '`') return candidate;
      while (text[after] === '`') after += 1;
      candidate = text.indexOf(fence, after);
    }
    return -1;
  }

  function prefixPattern(quoted) {
    return quoted ? QUOTED_PREFIX : PLAIN_PREFIX;
  }

  /*
    El esqueleto de un comentario: su número y, por cada línea de después de
    la primera, la sangría que la sitúa (y las marcas de cita, si el
    comentario está en una) seguida de `@@` si la línea tiene algo. Las
    líneas en blanco de un comentario que abre bloque se quedan en blanco,
    como en el original; las de uno que va dentro de un párrafo llevan la
    marca, porque una línea en blanco acabaría el párrafo y partiría el
    comentario.
  */
  function commentSkeleton(raw, id, { quoted = false, markBlankLines = false } = {}) {
    const lines = String(raw).split('\n');
    const pattern = prefixPattern(quoted);
    let skeleton = `${SKELETON_HEAD}${id}${MARK}`;
    for (let line = 1; line < lines.length; line += 1) {
      const prefix = pattern.exec(lines[line])[0];
      const rest = lines[line].slice(prefix.length);
      skeleton += `\n${prefix}${rest || markBlankLines ? MARK : ''}`;
    }
    return `${skeleton}${CLOSE}`;
  }

  /*
    Devuelve el comentario a partir de lo que ha quedado de su esqueleto:
    cada línea, con la sangría que trae ahora (la lista o la cita pueden
    haberla cambiado) y el texto que tenía. Si no cuadra el número de líneas,
    el comentario vuelve como era.
  */
  function rebuildComment(entry, lineTail, escape) {
    const raw = entry.raw;
    const lines = raw.split('\n');
    const prefixes = lineTail ? lineTail.split('\n').slice(1) : [];
    const encode = escape ? escapeHtml : text => text;
    if (prefixes.length !== lines.length - 1) return encode(raw);
    const pattern = prefixPattern(entry.quoted);
    let rebuilt = encode(lines[0]);
    prefixes.forEach((current, position) => {
      const original = lines[position + 1];
      const rest = original.slice(pattern.exec(original)[0].length);
      rebuilt += `\n${current.replace(/@@$/, '')}${encode(rest)}`;
    });
    return rebuilt;
  }

  /*
    Cambia cada comentario del Markdown por su esqueleto y cada `<!--` sin
    cerrar por una marca que se enseñará como texto. Lo que devuelve tiene
    las mismas líneas que el original, que es lo que usa el seguimiento entre
    el editor y la hoja.
  */
  function setAsideMarkdownComments(markdown) {
    const text = String(markdown || '');
    const found = findHtmlComments(text);
    const comments = [];
    if (!found.length) return { text, comments };
    let output = '';
    let last = 0;
    found.forEach(item => {
      output += text.slice(last, item.start);
      if (item.closed) {
        const raw = text.slice(item.start, item.end);
        const entry = { raw, quoted: item.quoted };
        output += commentSkeleton(raw, comments.length, { quoted: item.quoted, markBlankLines: item.inline });
        comments.push(entry);
      } else {
        output += UNCLOSED;
      }
      last = item.end;
    });
    return { text: output + text.slice(last), comments };
  }

  function restoreSkeletons(content, comments, { html }) {
    let restored = String(content || '');
    if (!restored.includes(MARK)) return restored;
    const restoreWith = escape => (match, id, tail) => {
      const entry = comments[Number(id)];
      return entry ? rebuildComment(entry, tail === undefined ? null : tail, escape) : '';
    };
    restored = restored.replace(SKELETON_RE, restoreWith(false));
    if (html) {
      restored = restored
        .replace(ESCAPED_SKELETON_RE, restoreWith(true))
        .replace(BROKEN_SKELETON_RE, (match, id) => (comments[Number(id)] || { raw: '' }).raw)
        .replace(ESCAPED_BROKEN_SKELETON_RE, (match, id) => escapeHtml((comments[Number(id)] || { raw: '' }).raw));
    }
    return restored.replace(UNCLOSED_RE, html ? '&lt;!--' : OPEN);
  }

  // En el HTML que ha hecho marked: cada esqueleto vuelve a ser su comentario,
  // o su texto escapado si estaba dentro de un bloque de código sangrado.
  function restoreCommentsInHtml(html, comments) {
    return restoreSkeletons(html, comments, { html: true });
  }

  // En Markdown: el que vuelve de la hoja o el de una nota al pie.
  function restoreCommentsInMarkdown(markdown, comments) {
    return restoreSkeletons(markdown, comments, { html: false });
  }

  return {
    commentSkeleton,
    findHtmlComments,
    restoreCommentsInHtml,
    restoreCommentsInMarkdown,
    setAsideMarkdownComments,
  };
}));
