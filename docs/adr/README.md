# Registro de decisiones (ADR)

Cada archivo recoge una decisión que condiciona el trabajo futuro: su contexto,
las alternativas descartadas y sus consecuencias.

| Nº | Decisión | Estado |
|---|---|---|
| [1](0001-la-ruta-del-menu-de-la-pestana-abre-su-carpeta-con-el-opener-de-tauri.md) | La ruta del menú de la pestaña abre su carpeta con el opener de Tauri | aceptado |
| [2](0002-la-hoja-reparte-columnas-y-tablas-por-paginas-sin-anadir-nada-al-texto.md) | La hoja reparte columnas y tablas por páginas sin añadir nada al texto | aceptado |
| [3](0003-las-columnas-de-un-div-salen-en-docx-y-odt-como-secciones.md) | Las columnas de un div salen en DOCX y ODT como secciones | aceptado |
| [4](0004-los-diagramas-mermaid-se-dibujan-en-la-hoja-salen-como-imagen-y-se-editan-con-sirena.md) | Los diagramas Mermaid se dibujan en la hoja, salen como imagen y se editan con Sirena | aceptado |
| [5](0005-las-pruebas-de-navegador-usan-siempre-el-chromium-de-playwright.md) | Las pruebas de navegador usan siempre el Chromium de Playwright | aceptado |
| [6](0006-las-pruebas-de-navegador-descargan-una-vez-por-tanda-lo-que-viene-de-las-cdn.md) | Las pruebas de navegador descargan una vez por tanda lo que viene de las CDN | aceptado |
| [7](0007-la-web-se-muda-a-edimarkdown-github-io-y-se-lleva-los-documentos-guardados-en-el-navegador.md) | La web se muda a edimarkdown.github.io y se lleva los documentos guardados en el navegador | aceptado |
| [8](0008-el-cambio-de-disposicion-termina-cuando-acaban-sus-animaciones.md) | El cambio de disposición termina cuando acaban sus animaciones | aceptado |
| [9](0009-los-estilos-del-documento-se-aplican-solo-a-la-hoja-y-sin-la-geometria-de-la-pagina.md) | Los estilos del documento se aplican solo a la hoja y sin la geometría de la página | aceptado |
| [10](0010-la-hoja-impresa-puede-llevar-su-propio-pie-con-el-nombre-y-el-numero-de-pagina.md) | La hoja impresa puede llevar su propio pie con el nombre y el número de página | aceptado |
| [11](0011-la-cabecera-impresa-es-una-opcion-del-formato-y-con-cabecera-o-pie-propios-no-salen-los-del-navegador.md) | La cabecera impresa es una opción del formato, y con cabecera o pie propios no salen los del navegador | aceptado |
| [12](0012-la-hoja-compensa-la-escala-de-impresion-de-webkit-midiendo-el-ancho-del-papel.md) | La hoja compensa la escala de impresión de WebKit midiendo el ancho del papel | aceptado |
| [13](0013-el-reparto-en-paginas-deja-un-milimetro-de-holgura-al-final-de-cada-pagina.md) | El reparto en páginas deja un milímetro de holgura al final de cada página | aceptado |
| [14](0014-la-hoja-ensena-la-cabecera-y-el-pie-del-papel-solo-donde-el-motor-los-imprime.md) | La hoja enseña la cabecera y el pie del papel solo donde el motor los imprime | aceptado |
| [15](0015-la-impresion-sale-de-una-copia-de-la-hoja-partida-en-paginas.md) | La impresión sale de una copia de la hoja partida en páginas | propuesto |
| [16](0016-el-documento-recuerda-su-perfil-y-lo-trae-a-los-equipos-que-no-lo-tienen.md) | El documento recuerda su perfil y lo trae a los equipos que no lo tienen | aceptado |
| [17](0017-los-comentarios-html-cruzan-la-hoja-como-esqueletos-y-vuelven-intactos.md) | Los comentarios HTML cruzan la hoja como esqueletos y vuelven intactos | aceptado |
| [18](0018-lo-que-vuelve-de-la-hoja-no-lleva-espacios-que-el-autor-no-escribio.md) | Lo que vuelve de la hoja no lleva espacios que el autor no escribió | aceptado |

Para añadir una: `nuevo-adr "Título de la decisión"` desde la raíz del
repositorio, que copia [la plantilla](0000-plantilla.md) con el número
siguiente, y se anota aquí. Una decisión que deje de valer no se borra: se marca
como «sustituida por» la nueva, para que quede el rastro.
