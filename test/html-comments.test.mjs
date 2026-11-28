import assert from 'node:assert/strict';
import test from 'node:test';

import htmlComments from '../html-comments.js';

const {
  commentSkeleton,
  findHtmlComments,
  restoreCommentsInHtml,
  restoreCommentsInMarkdown,
  setAsideMarkdownComments,
} = htmlComments;

const lineas = texto => texto.split('\n').length;

test('aparta cada comentario sin cambiar el número de líneas, y lo devuelve igual', () => {
  const md = '# Título\n\n<!--\nEntrada: 1.\n\nPrecio: $5 y $x$, [^1]: no\n    sangrado\n-->\n\nTexto <!-- en línea --> fin.\n';
  const { text, comments } = setAsideMarkdownComments(md);
  assert.equal(comments.length, 2);
  assert.equal(lineas(text), lineas(md));
  assert.doesNotMatch(text, /Entrada|\$|\[\^1\]|en línea/);
  assert.equal(restoreCommentsInMarkdown(text, comments), md);
  // Marked deja el bloque y el comentario en línea tal cual: el HTML los recupera.
  assert.equal(restoreCommentsInHtml(text, comments), md);
});

test('lo que está en código no es un comentario, y lo que está en un comentario no es código', () => {
  const md = 'Uno `<!-- a -->` dos\n\n```\n<!-- b -->\n```\n\n<!-- c `d -->` e\n\n\\<!-- f -->\n';
  const encontrados = findHtmlComments(md).map(({ start, end }) => md.slice(start, end));
  assert.deepEqual(encontrados, ['<!-- c `d -->']);
});

test('un <!-- sin cerrar se enseña como texto y vuelve igual', () => {
  const md = 'Uno <!-- abierto\n\n- dos\n';
  const { text, comments } = setAsideMarkdownComments(md);
  assert.equal(comments.length, 0);
  assert.doesNotMatch(text, /<!--/);
  assert.equal(restoreCommentsInHtml(text, comments), 'Uno &lt;!-- abierto\n\n- dos\n');
  assert.equal(restoreCommentsInMarkdown(text, comments), md);
});

test('<!--> y <!---> son comentarios vacíos, como para el navegador', () => {
  const md = 'a <!--> b <!---> c';
  assert.deepEqual(findHtmlComments(md).map(({ start, end }) => md.slice(start, end)), ['<!-->', '<!--->']);
});

test('la sangría que quita una lista y la que pone al volver se respetan', () => {
  const md = '1. uno\n\n   <!--\n   dentro\n     más\n\n   -->\n';
  const { text, comments } = setAsideMarkdownComments(md);
  // Marked quita los tres espacios del punto al leer su contenido.
  const comoLoDejaMarked = text.replace(/\n {3}/g, '\n');
  assert.equal(restoreCommentsInHtml(comoLoDejaMarked, comments), '1. uno\n\n<!--\ndentro\n  más\n\n-->\n');
  // A la vuelta, la hoja da el comentario sin sangría y la lista se la pone.
  const deLaHoja = [{ raw: '<!--\ndentro\n  más\n\n-->', quoted: false }];
  const esqueleto = commentSkeleton(deLaHoja[0].raw, 0);
  const enLaLista = `1. uno\n\n   ${esqueleto.replace(/\n/g, '\n   ').replace(/\n[ \t]+(?=\n)/g, '\n')}\n`;
  assert.equal(restoreCommentsInMarkdown(enLaLista, deLaHoja), md);
});

test('en una cita, las marcas > de cada línea son de la cita y no del comentario', () => {
  const md = '> cita\n>\n> <!--\n> dentro\n> -->\n';
  const { text, comments } = setAsideMarkdownComments(md);
  assert.equal(comments[0].quoted, true);
  const comoLoDejaMarked = text.replace(/^> ?/gm, '');
  assert.equal(restoreCommentsInHtml(comoLoDejaMarked, comments), 'cita\n\n<!--\ndentro\n-->\n');
  // Fuera de una cita, un > al empezar una línea del comentario es texto suyo.
  const suelto = '<!--\n> no es cita\n-->';
  const aparte = setAsideMarkdownComments(suelto);
  assert.equal(aparte.comments[0].quoted, false);
  assert.equal(restoreCommentsInMarkdown(aparte.text, aparte.comments), suelto);
});

test('un comentario dentro de un párrafo no lo parte aunque lleve líneas en blanco', () => {
  const md = 'Texto <!-- a\n\n# b\n- c --> sigue.';
  const { text, comments } = setAsideMarkdownComments(md);
  assert.equal(lineas(text), lineas(md));
  // Ninguna línea del esqueleto empieza bloque: ni en blanco, ni título, ni lista.
  text.split('\n').slice(1).forEach(linea => assert.match(linea, /^@@/));
  assert.equal(restoreCommentsInMarkdown(text, comments), md);
});

test('dentro de un bloque de código sangrado el comentario vuelve escapado', () => {
  const md = 'Texto.\n\n    <!-- a <b>\n    c -->\n';
  const { text, comments } = setAsideMarkdownComments(md);
  const html = `<pre><code>${text.split('\n').slice(2).map(l => l.slice(4)).join('\n')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</code></pre>`;
  assert.equal(restoreCommentsInHtml(html, comments), '<pre><code>&lt;!-- a &lt;b&gt;\nc --&gt;\n</code></pre>');
});

test('un esqueleto partido entre dos elementos devuelve el comentario entero', () => {
  const comments = [{ raw: '<!-- a\nb -->', quoted: false }];
  const partido = '<h1>T <!--@@EDIMARKCOMMENT0@@</h1>\n<p>@@--> fin</p>';
  assert.equal(restoreCommentsInHtml(partido, comments), '<h1>T <!-- a\nb --> fin</p>');
});

test('sin comentarios, el texto no cambia', () => {
  const md = 'Nada que ver: a --> b, `<!--` en código.\n';
  const { text, comments } = setAsideMarkdownComments(md);
  assert.equal(text, md);
  assert.equal(comments.length, 0);
});
