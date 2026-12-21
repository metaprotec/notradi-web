# Notradi · web corporativa one-page (notradi.es)

Versión **v4 · 21/12/2026**. Web de una sola página para **Notradi**, la plataforma editorial de app.notradi.es. Está hecha a partir de la plantilla *PROMPT_WEB_ONEPAGE_PLANTILLA* (basada en la web de Metaprotec v5) y rediseñada (v2) con la identidad propia de Notradi para que no se parezca a la de Metaprotec. Desde la v3, **todos los vídeos e imágenes de interfaz son capturas reales** de app.notradi.es, hechas con una cuenta de prueba; en la v4 se repitieron todas con la versión actual de la app (ver [De dónde sale cada contenido](#7-de-dónde-sale-cada-contenido-nada-inventado)).

> **Antes de publicar**, revisa la tabla de [datos por confirmar](#datos-por-confirmar). Hay cuatro cosas que bloquean la puesta en marcha:
> - los textos legales;
> - el buzón del formulario;
> - el titular legal;
> - confirmar que las licencias de **Francy** y **Bagier** permiten usarlas como fuente web (ver [Licencias](#licencias)).

---

## 1. Identidad y referencias

- **Marca Notradi** (material del cliente):
  - logotipo «notradi» en pizarra con el punto de la «i» en bruma;
  - emblema «N» con su punto;
  - fondo de marca con píldoras, círculos y diagonales del emblema en pizarra, bruma y carbón.
- **Paleta.** Sale de los archivos del logotipo y del fondo, no de la app. No usa los azules marino de Metaprotec. El color principal es la pizarra; el carbón sustituye al negro puro en fondos, botones y formas.
- **Tipografía.** Pedida por el cliente:
  - **Francy** para los titulares;
  - **Bagier** para las palabras de acento dentro de los titulares, las palabras que rotan, las cintas y los números grandes;
  - **Raleway** 300, 400 y 700 para el texto.
- **Formas de marca.** Las píldoras, círculos y diagonales del fondo de marca se dibujan en CSS. Aparecen en la portada (entran escalonadas, flotan y se mueven con el scroll y el ratón), en el telón de entrada, en los vídeos de «Cómo funciona», en la imagen para redes y, como emblema en marca de agua, en el pie.
- **Fromanother** (referencia de la plantilla):
  - fondo orgánico en `<canvas>` (¼ de resolución y `blur()`, seis lóbulos que respiran y siguen al cursor), ahora con los colores de cada escena;
  - escenas que se funden en 0,6 s al cruzar el 62 % de la pantalla;
  - titulares enormes revelados por líneas;
  - vídeo dentro del titular de la portada y palabra que rota.
- **Uncommon**: reloj local en la cabecera, capítulos numerados y mucho aire.
- **Sakazuki**: continuidad entre escenas, parallax y entradas con máscara.

## 2. Estructura

| Plantilla | En la web de Notradi | Escena |
|---|---|---|
| Inicio | Portada: «Tu comunicación, [vídeo] *mejor* organizada para *tu ayuntamiento / tu empresa / tu agencia / tu equipo*», con las formas de marca alrededor | clara |
| Quiénes somos | **Qué es Notradi**, con 3 pilares: Crea · Coordina · Mide | carbón |
| Servicios | **Funciones**: rejilla de 9 tarjetas en 3 momentos (Redactar · Coordinar · Difundir y medir), cada una con su ilustración animada y su ficha lateral | clara |
| Soluciones | **Cómo funciona**: las cuatro fases del flujo (se encienden en orden al llegar) y 3 paneles con vídeo (envíos programados, boletín y analíticas) | pizarra |
| Confianza | **Para quién**: públicos, control y seguridad, canales y permisos. El bloque de clientes está preparado, pero oculto | clara |
| Proyectos | **Recorrido**: carrusel de pantallas con ficha lateral y banda «Pide una demo» | carbón |
| Contacto | **Contacto**: formulario | clara |
| Pie | Bloque sólido de color pizarra con llamada a la acción, enlaces y emblema | — |

## 3. Archivos

```
index.html            Estructura y textos fijos (palabras rotatorias en data-words, separadas por |)
css/style.css         Diseño; paleta, tipografías y espaciados en :root
js/render.js          Plantillas de las secciones que salen de los datos
js/main.js            Interacciones y animaciones (módulos mount…/init…, cada uno en try/catch)
data/site-data.js     window.SITE_DATA: vídeos de portada, pilares, funciones, fases, paneles, públicos,
                      permisos, clientes (vacío), recorrido, contacto y redes
data/legal.js         window.SITE_LEGAL: textos legales (pendientes)
legal.html            Textos legales para quien navega sin JavaScript
api/                  Formulario: contacto.php + internos _lib, _mailer, _plantillas (bloqueados)
privado/              cargador de configuración y datos privados (bloqueada al público)
assets/fonts|img|video
tools/prerender.mjs   (opcional) copia el contenido de los datos en index.html para la versión sin JS
tools/capturas/       (opcional) capturas reales de la app y scripts que montan los vídeos (ver su LEEME.md)
.htaccess, robots.txt, sitemap.xml, site.webmanifest, favicon.ico
```

## 4. Cómo cambiar cosas

**Textos fijos** (titulares, entradillas, banda de demo, formulario, pie). Están en `index.html`.
- Los titulares van partidos en líneas: `<span class="line"><span>…</span></span>`.
- La palabra en Bagier de un titular va en `<em>…</em>`.
- Las palabras que rotan van en `data-words="una|otra|…"`.

**Listas y fichas** (pilares, funciones, fases, paneles, públicos, permisos, recorrido, contacto, redes). Están en `data/site-data.js`:
- Para añadir un elemento, copia un bloque `{ … }`.
- Para ocultar un elemento, coméntalo.
- Un campo en `null` o una lista vacía no se muestra.
- En **Funciones**, cada tarjeta tiene además:
  - `beneficio`: la frase de la tarjeta;
  - `visual`: la ilustración (`video`, `nets`, `review`, `cal`, `roles`, `send`, `news`, `chart` o `dash`);
  - `tono`: el color (`slate`, `mist`, `coal` o `white`);
  - `tam`: el tamaño (`xl`, `l` o `m`);
  - `video` / `poster` (opcional): el vídeo (captura real) que se ve en la ficha lateral.
- (Opcional) Después ejecuta `node tools/prerender.mjs`, que actualiza la versión sin JavaScript dentro de `index.html`. Con JavaScript, la web siempre se pinta desde los datos.

**Vídeos.** Están en `assets/video/`. Son MP4 H.264 sin audio y cada uno lleva un póster `.jpg` con el mismo nombre.
- `hero-*.mp4`: los cuatro de la portada (en el mismo orden que las palabras que rotan).
- `ui-*.mp4`: capturas reales de pantallas de la app, con cursor y zoom (pilares, recorrido y fichas). `ui-redes` y `ui-organizacion` solo salen en las fichas de «Publicaciones para redes» y «Organización, roles y permisos».
- `sol-*.mp4`: los tres paneles de «Cómo funciona» (1280×800): la pantalla real dentro de una ventana, sobre el fondo de marca, con piezas reales de la interfaz destacadas.
- Para cambiar uno, súbelo con el mismo nombre o cambia la ruta en los datos. Para regenerarlos, ver `tools/capturas/LEEME.md`.
- Para optimizar un vídeo propio:
  ```
  ffmpeg -i entrada.mov -an -vf "scale=1280:-2" -c:v libx264 -crf 26 -preset veryfast -movflags +faststart salida.mp4
  ffmpeg -ss 3 -i salida.mp4 -frames:v 1 -q:v 4 salida.jpg
  ```

**Imágenes.** Van en WebP en `assets/img/` (las miniaturas del recorrido, en versión `-800`).

**Logotipos.**
- Cabecera, menú y página legal: `notradi-wordmark-fog.webp` (letras claras y punto en bruma, para fondo carbón).
- Telón de entrada e imagen para redes: `notradi-wordmark.webp` (pizarra y bruma, para fondo claro).
- Pie: `notradi-wordmark-ink.webp` (monocromo oscuro, para fondo pizarra).
- Marca de agua del pie: `notra-emblem-mark.webp` (emblema monocromo).
- Correo: `email-emblem.png`.
- Favicons: `favicon.ico`, `favicon-32.png`, `icon-192.png`, `icon-512.png` y `apple-touch-icon.png` (emblema).

Los logotipos se han recortado de las imágenes PNG que envió el cliente, con colores planos de la paleta. Si hay originales en SVG, conviene regenerarlos desde ellos.

**Colores.** Están en `css/style.css`, en `:root`.

| Variable | Valor | Uso |
|---|---|---|
| `--c-slate` | `#7C93A5` | Pizarra: la «N» y las letras del logotipo. Color principal, escena de marca y pie |
| `--c-mist` | `#BBCDD7` | Bruma: el punto del logotipo. Acentos sobre carbón, formas |
| `--c-grey` | `#6E727D` | Gris: variante del punto del logotipo |
| `--c-coal` | `#2F2F37` | Carbón (del fondo de marca): escenas oscuras, cabecera, botones, texto de titulares |
| `--c-black` | `#121318` | Casi negro: texto sobre pizarra y bruma |
| `--c-fog` | `#E8EBF0` | Niebla: fondo claro de la web |
| `--c-slate-ink` | `#4E6476` | Pizarra oscurecida para texto y acentos sobre claro (5,2:1) |
| `--c-soft` | `#50545C` | Texto secundario sobre claro (6,4:1) |
| `--c-soft-dark` | `#B4B8C0` | Texto secundario sobre carbón |
| `--c-soft-slate` | `#1E2228` | Texto secundario sobre pizarra (5:1) |
| `--c-warn` | `#8A5512` | Errores del formulario (sin rojos) |

Los tres primeros y el niebla se han medido en los archivos del logotipo; el carbón, en el fondo de marca. No hay guía de marca oficial con HEX, así que se consideran **provisionales** hasta que el cliente los confirme.

**Fuentes.** Están autoalojadas en `assets/fonts/` y no hay llamadas a Google:
- **Francy** (`francy-latin-400-normal.woff2`) y **Bagier** (`bagier-latin-400-normal.woff2`): subconjuntos (latín y signos del español) generados a partir de las fuentes instaladas en el equipo del diseñador;
- **Raleway** 300, 400 y 700 (latín y latín extendido), de Fontsource.

Para cambiarlas, sustituye los `@font-face` y `--font-display` / `--font-accent` / `--font-text`.

**Reloj.** Se configura en `data/site-data.js` → `reloj: { ciudad, zona }`.

**Versión de los recursos.** Cambia `?v=20261221` en `index.html` en cada subida.

## 5. Formulario de contacto

### Cómo funciona

- El navegador envía `api/contacto.php`. El correo sale por **SMTP autenticado** desde el buzón que configures. «Responder» va a quien escribió.
- No hay base de datos: el correo es la única vía.
- El correo lleva la marca: cabecera carbón con el emblema incrustado por CID (no depende de «descargar imágenes»), barra pizarra, datos de contacto, el mensaje y una versión en texto plano.
- **Antispam:**
  - solo se aceptan peticiones del propio origen;
  - campo trampa y tiempo mínimo de 3 s (al robot se le contesta «recibido» y no se envía nada);
  - límite por IP anonimizada: 5 cada 10 min y 20 al día, en `privado/limites.json`;
  - limpieza de cabeceras: los nombres van siempre codificados.
- **Errores.** La web responde con un 502 y un mensaje honesto. El motivo exacto queda en el registro de errores de PHP, con el prefijo `[notra mail]`.

### Configuración paso a paso

Ahora mismo el proveedor de correo está pendiente. Los pasos son iguales en cualquier proveedor.

1. **Crea un buzón remitente** en el dominio de la web, por ejemplo `web@notradi.es`. Mejor que no sea personal.
2. **Crea un archivo `.env` privado** a partir de `.env.example` y rellena:
   - `NOTRA_SMTP_HOST`, `NOTRA_SMTP_PORT` y `NOTRA_SMTP_SECURITY` (consulta la tabla de abajo);
   - `NOTRA_SMTP_USERNAME` y `NOTRA_SMTP_PASSWORD`;
   - `NOTRA_SENDER_EMAIL` y `NOTRA_RECIPIENTS`.
   La contraseña solo debe existir en el servidor o en el archivo `.env` local, nunca en Git.
   En la VM Flatcar, el despliegue utiliza el archivo local `/home/core/notradi-kit/notradi-web/.env` y lo pasa al contenedor mediante `--env-file`.
3. **Si puedes, mueve la carpeta `privado/`** un nivel por encima de la carpeta pública (`public_html`). `api/_lib.php` la busca en los dos sitios.
4. **Prueba el formulario.** Si falla, busca `[notra mail]` en el registro de errores de PHP del hosting.

| Proveedor | Servidor | Puerto · seguridad |
|---|---|---|
| Hostinger | `smtp.hostinger.com` | 465 · `ssl` |
| Arsys | `smtp.serviciodecorreo.es` | 465 · `ssl` |
| Google Workspace | `smtp.gmail.com` | 465 · `ssl`. Necesita una contraseña de aplicación |
| Microsoft 365 | `smtp.office365.com` | 587 · `tls`. Ojo: el SMTP con usuario y contraseña se está desactivando a finales de 2026. Mejor un buzón de otro proveedor o Microsoft Graph |

### Códigos de error frecuentes (en el registro)

| Código | Qué significa | Qué hacer |
|---|---|---|
| `535` | Credenciales rechazadas | Revisa el usuario (dirección completa) y la contraseña |
| `error de conexión` / `tiempo de espera agotado` | Servidor o puerto incorrectos, o el hosting bloquea la salida | Revisa host, puerto y seguridad (465→`ssl`, 587→`tls`) |
| `550` / `553` | El remitente no coincide con el buzón autenticado | Pon en `remitente.email` la misma dirección que en `smtp.usuario` |
| `SMTP sin configurar` | Falta el host, el usuario o la contraseña | Completa el archivo `.env` del entorno |

### Entregabilidad (DNS del dominio que envía)

- **SPF.** Un único registro TXT que incluya a todos los que envían en nombre del dominio. Por ejemplo, con Hostinger: `v=spf1 include:_spf.mail.hostinger.com ~all`. Si hay varios proveedores, todos van en la misma línea.
- **DKIM.** Actívalo en el panel de correo del proveedor y añade el registro que te dé.
- **DMARC.** Empieza con `v=DMARC1; p=none; rua=mailto:dmarc@notradi.es`. Endurécelo después.

## 6. Pendientes y datos por confirmar

### Datos por confirmar

| Dato | Estado | Dónde se cambia |
|---|---|---|
| Titular legal (razón social, NIF, dirección) | **Pendiente: bloquea la publicación** | `data/legal.js` y `legal.html` |
| Aviso legal, privacidad y cookies | **Pendiente: bloquea la publicación** | `data/legal.js` (`html`, `updated`) y `legal.html` |
| Primera capa de protección de datos bajo el formulario | **Pendiente** | `data/legal.js` → `formulario` |
| Buzón remitente, proveedor y destinatarios del formulario | **Pendiente: bloquea el formulario** | `.env` del entorno |
| Licencias de Francy y Bagier para uso web | **Por confirmar: bloquea la publicación** | `assets/fonts/LICENCIAS-Francy-Bagier.txt` |
| Nombre en los textos: «Notradi» (la app se llama hoy «Notra») | Se ha puesto **Notradi**, por el logotipo | `index.html`, `data/site-data.js` |
| Correo y teléfono públicos | Pendiente (no se publica ninguno) | `data/site-data.js` → `contacto` |
| Redes sociales de Notradi | Pendiente (bloque oculto) | `data/site-data.js` → `redes` |
| Hosting: Apache/LiteSpeed con PHP 8 | Pendiente (se ha supuesto) | Si es nginx, hay que trasladar `.htaccess` y sacar `privado/` de la carpeta pública |
| Ciudad del reloj | Se ha puesto **Sevilla** | `data/site-data.js` → `reloj` |
| Que se ofrecen demos (llamadas «Pide una demo» y banda «¿Lo vemos con tu equipo?») | Por confirmar | `index.html` |
| Mencionar la IA en los textos (el producto usa modelos con Ollama) | Por confirmar | `data/site-data.js` |
| Organizaciones que autorizan mostrar su logo | Pendiente (bloque oculto) | `data/site-data.js` → `clientes` |
| HEX oficiales de marca | Medidos en los archivos del logo (provisionales) | `css/style.css` |
| Logotipo en SVG | No hay; se usan recortes de los PNG del cliente | `assets/img/` |
| Módulos del menú lateral de la app | Resuelto: desde el 21/12/2026 el menú vuelve a mostrarlos todos (Panel, Notas, Envíos, Calendario, Analíticas, Noticias, Revisión editorial, Posts y Organización; Mensajes figura como «próximamente»). La web los mantiene | `data/site-data.js` |
| Importar contactos desde Outlook | La app lo muestra como «No disponible actualmente»; la web solo menciona CSV y Google Contacts | `data/site-data.js` |

### Recursos pendientes

- (Opcional) Más datos de demostración en la cuenta de prueba, si se quieren vídeos más completos. Hoy hay huecos:
  - la bandeja de envíos y el calendario están vacíos;
  - la revisión editorial solo tiene dos notas, y una («Rother adquiere Metaprotec») sale difuminada, también en el «Resumen de notas» del Panel.
  
  Con esos datos se pueden volver a capturar las pantallas y regenerar los vídeos (`tools/capturas`).
- Logotipo y emblema vectoriales (SVG), en versión clara y oscura.
- Textos legales completos.

### Licencias

- **Francy** (© 2023 Catalyst Co.) y **Bagier** (© 2024 Alfinart): **fuentes comerciales**. Su uso incrustado en la web debe estar cubierto por la licencia con la que se adquirieron. Los `.woff2` son subconjuntos y no deben redistribuirse fuera de esta web. Ver `assets/fonts/LICENCIAS-Francy-Bagier.txt`.
- **Raleway**: SIL Open Font License 1.1 (`assets/fonts/OFL-Raleway.txt`).
- **Inter** (solo para la barra de dirección de los vídeos de marca, al regenerarlos con `tools/capturas`; no se usa en la web): SIL OFL 1.1, desde la fuente instalada en el sistema.
- **Sin librerías externas**: desde la v2 la web ya no usa GSAP (servía para la secuencia fija que se ha quitado). No hace ninguna petición a terceros.
- **Vídeos e imágenes de interfaz**: capturas reales de app.notradi.es, que es producto del cliente. Lo indican las notas de la portada, Funciones, Recorrido y pie; desde la v4, a petición del cliente, los vídeos ya no llevan la etiqueta «Captura real» encima.
  - Incluyen datos de la cuenta de prueba (organización Metaprotec) y titulares de medios, que se ven como parte de la interfaz.
  - Las **fotos de los medios están difuminadas**: no se reproduce ninguna imagen de terceros.
- **Logotipo, emblema y fondo de marca**: material del cliente.
- **Nombres de redes sociales** (X, Instagram, Facebook, LinkedIn, Telegram): solo se usan como texto, para indicar compatibilidad. Los iconos para enlazar perfiles son dibujos genéricos propios.
- No hay fotos ni vídeos de stock.

## 7. De dónde sale cada contenido (nada inventado)

| Contenido de la web | Fuente comprobada |
|---|---|
| «Tu comunicación, mejor organizada», «Plataforma editorial» y «Centraliza notas de prensa, publicaciones, envíos y seguimiento editorial en un único espacio de trabajo» | Pantalla de acceso de app.notradi.es |
| Borrador de la nota con IA | README del repositorio (`Ollama`) y `apps/api/src/modules/press-release/service.ts` |
| Escribir o dictar con el micrófono, editor con imágenes, publicar, enviar y PDF | `CreatePressReleasePage.tsx` |
| PDF con la plantilla de la organización | `OrgManage.tsx` («Cambiar Plantilla») |
| Textos para X, Instagram, Facebook, LinkedIn y Telegram a partir de la nota | `PublishPressReleaseDialog` y `/press-releases/generate-social-posts` |
| Revisión: aprobar o rechazar, estados y filtros (en cola, pendientes de firma, aprobadas, rechazadas) | Revisión editorial y Notas de prensa de la app |
| Panel: impactos semanales, notas de prensa e interacción frente a la semana anterior; resumen de notas con «Ver todas» y «Crear nota»; últimas noticias; actividad social por red | Panel de la app (21/12/2026) |
| Envíos inmediatos o programados; contactos desde CSV o Google Contacts | README, componentes de Envíos y ventana «Importar contactos» de la app (Outlook: «No disponible actualmente») |
| Calendario por redes (vista semanal, mensual o personalizada); editor con texto propio por red, avisos y vista previa; imágenes, vídeo, recorte, emojis, hashtags, enlaces, texto alternativo y primer comentario | Calendario de la app y `components/scheduler` |
| Noticias por palabras clave, comunidad, provincia, localidad y fechas; boletín en PDF con resumen por IA | Noticias y `filternews/integrations/pdf.ts` |
| Analíticas: seguidores, crecimiento, mejor día, métricas por publicación; periodos rápidos o a medida | Analíticas de la app |
| Roles (Administrador, Gestor, Editor, Usuario) y 13 permisos | Organización de la app |
| Verificación en dos pasos y recuperación de contraseña | README y Perfil |
| Frases cortas de las tarjetas de Funciones | Reescritura de las descripciones de arriba, sin añadir capacidades |
| «Del borrador al informe, sin cambiar de herramienta» | Resume la frase de la pantalla de acceso («en un único espacio de trabajo») |

**Vídeos (v4): capturas reales.** Se capturaron el 21/12/2026 en app.notradi.es con la cuenta de prueba `pruebaweb@notradi.es` (organización Metaprotec). Sustituyen a las del 18/12/2026, porque la app cambió (menú lateral completo y «Resumen de notas» en el Panel).

- **Lo que se ve es real:** indicadores, noticias encontradas, publicaciones de Meta Protec, analíticas, y miembros y roles de prueba.
- **Textos de ejemplo:** la nota de los talleres juveniles, el correo y la publicación de LinkedIn se escribieron para la grabación.
- **Noticias:** la búsqueda es «señalización turística» en Andalucía › Cádiz, que da noticias municipales sin política, sucesos ni nombres de personas.
- **Lo que generó la IA de la app:** la nota y los textos para redes. Salen tal cual, sin retoques, y no se guardaron.
  - En el vídeo, la espera de la generación (algo más de un minuto real) se acorta.
- **En la plataforma no se guardó, envió, publicó ni programó nada.**
- **Privacidad:** fotos de medios y título de la nota «Rother adquiere Metaprotec» difuminados (ver `tools/capturas/LEEME.md`).

## 8. Comprobaciones

### Hechas en local (21/12/2026, v4)

- **Pruebas automáticas** (`tools/qa.py`) con las capturas y los textos nuevos, en todos los tamaños y pantallas bajas: 0 incidencias. También sin incidencias: fuente de respaldo, cintas, cambios de escena, teclado y movimiento reducido.
- **Etiquetas quitadas:** ningún vídeo lleva ya «Captura real» encima, y los paneles de «Cómo funciona» no llevan «Envío programado», «Resumen con IA» ni «Por periodo y red». Revisado en portada, Funciones, pilares, «Cómo funciona», Recorrido y fichas.
- **Vídeos** revisados fotograma a fotograma: fotos de medios y título de la nota de Rother difuminados (también en el Panel), titulares sin política ni sucesos, bucles sin salto, pósters y miniaturas representativos.
- **En la plataforma** solo se navegó y se abrieron pantallas: no se guardó, envió, publicó ni programó nada (bandeja, calendario y revisión siguen igual).

### Hechas en local (18/12/2026, v3)

- **Pruebas automáticas** (`tools/qa.py`) repetidas con los vídeos y textos nuevos, en todos los tamaños y pantallas bajas: 0 incidencias. También sin incidencias:
  - fuente de respaldo;
  - cintas;
  - cambios de escena;
  - teclado;
  - movimiento reducido.
- **Vídeos** revisados fotograma a fotograma:
  - fotos de medios y título de la nota difuminados;
  - la noticia de sucesos queda difuminada y fuera de plano;
  - bucles sin salto;
  - pósters y miniaturas representativos.
- **Fichas** de «Publicaciones para redes», «Organización» y «Panel» con sus vídeos nuevos, y paneles de «Cómo funciona» en la página.

### Hechas en local (16/12/2026)

- **Pruebas automáticas con Playwright** (`tools/qa.py`), recorriendo toda la página a 360, 390, 768, 1024, 1280, 1366, 1440, 1760, 1800, 1920 y 2560 px, y en pantallas bajas (560–620 px de alto). Se ha comprobado que:
  - no hay errores de consola ni desbordes horizontales;
  - no hay textos fuera de pantalla, recortados o solapados con otros textos, imágenes o controles;
  - las máscaras de los titulares no cortan tildes ni descendentes;
  - ningún texto mide menos de 14 px y el contraste es de al menos 4,5:1 en todo texto de menos de 24 px, en las tres escenas y en todas las tarjetas;
  - el texto corrido tiene un interlineado de 1,5–1,6.
- **Fuente de respaldo**, sin las fuentes web.
- **Cintas sin huecos** en 40 fotogramas a 360, 1440 y 2560 px.
- **Cambio de escena** justo al 62 % en las siete transiciones (clara, carbón y pizarra).
- **Teclado:**
  - foco visible;
  - menú (abre, atrapa el foco, se cierra con Escape y devuelve el foco);
  - tarjetas de Funciones (el botón «+» abre la ficha; Escape la cierra y devuelve el foco);
  - pestañas de pilares con flechas;
  - carrusel con flechas;
  - ficha lateral (atrapa el foco, Escape, devuelve el foco);
  - errores del formulario.
- **Movimiento reducido:** todo visible, sin vídeos en reproducción, cintas y formas estáticas y sin intro.
- **Formulario** con PHP 8 y un servidor SMTP de pruebas (de la v1; el código PHP solo ha cambiado de colores y nombre).

### Falta comprobar en el hosting real

- El envío real desde el buzón definitivo y su llegada a la bandeja de entrada (SPF, DKIM y DMARC).
- Que `.htaccess` funcione:
  - `privado/`, `api/_*.php` y `tools/` deben devolver 403;
  - las cabeceras de seguridad deben llegar;
  - la caché debe aplicarse.
- Activar las redirecciones a HTTPS (y sin www) cuando el certificado esté instalado. Son líneas comentadas en `.htaccess`.
- Que la escritura de `privado/limites.json` esté permitida (si no, el límite se desactiva y queda registrado).
- Que la CSP no bloquee nada en producción. Revisa la consola del navegador.

## 9. Registro de cambios

| Fecha | Versión | Cambios |
|---|---|---|
| 15/12/2026 | v1 | Primera versión completa:<br>· estructura adaptada a producto, con 7 secciones y pie<br>· intro, fondo orgánico y escenas<br>· recreaciones de interfaz en vídeo<br>· carrusel con ficha, paneles legales y formulario PHP con SMTP propio<br>· QA automática y README |
| 16/12/2026 | v2 | Rediseño con la identidad de Notradi:<br>· paleta del logotipo (pizarra, bruma, gris, carbón y niebla), sin los azules de Metaprotec<br>· Francy y Bagier en titulares y Raleway en textos<br>· logotipo «notradi» y formas del fondo de marca<br>· Funciones: rejilla de tarjetas con ilustraciones animadas y ficha lateral (sustituye al acordeón)<br>· Cómo funciona: cuatro fases en línea, sin la rueda ni la secuencia fija; tres vídeos nuevos de marca<br>· banda «Pide una demo» y pie sólido de color pizarra<br>· nombre «Notradi» en los textos; imagen para redes y correo con la nueva paleta<br>· sin GSAP ni otras librerías externas |
| 18/12/2026 | v3 | Capturas reales de app.notradi.es (cuenta de prueba):<br>· todos los vídeos (portada, pilares, fichas, recorrido y «Cómo funciona») y las miniaturas, montados con capturas reales, con cursor, clics, escritura y zoom<br>· dos vídeos nuevos en las fichas de «Publicaciones para redes» y «Organización, roles y permisos»<br>· etiquetas «Captura real» y notas de la portada, Funciones, Recorrido y pie actualizadas<br>· fotos de medios y título de una nota difuminados<br>· textos ajustados a la app actual: «Panel» (antes «Escritorio»); contactos desde CSV o Google (Outlook no está disponible); vistas del calendario; periodos de las analíticas<br>· imagen para redes con una captura real del Panel<br>· `tools/escenas` sustituida por `tools/capturas` |
| 21/12/2026 | v4 | Nuevas capturas con la versión actual de app.notradi.es:<br>· todas las pantallas capturadas de nuevo (menú lateral completo) y todos los vídeos, pósters, miniaturas e imagen para redes regenerados<br>· vídeo del Panel con el nuevo «Resumen de notas» y su botón «Crear nota»<br>· quitadas las etiquetas «Captura real» de los vídeos y las de «Envío programado», «Resumen con IA» y «Por periodo y red» de los paneles de «Cómo funciona»<br>· Noticias: búsqueda «señalización turística» (Cádiz), sin nombres de personas<br>· textos del Panel ajustados (resumen de notas) |
