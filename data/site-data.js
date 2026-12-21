/* =====================================================================
   NOTRA · DATOS EDITABLES DE LA WEB
   ---------------------------------------------------------------------
   · Cambia aquí textos de listas, vídeos, imágenes y datos de contacto.
   · Un campo en null (o una lista vacía) no se muestra en la web.
   · Para añadir un elemento, copia un bloque { … } de su lista y edítalo.
   · Para ocultar un elemento, coméntalo con /* … *\/ o bórralo.
   · Los vídeos e imágenes de interfaz son CAPTURAS REALES de
     app.notradi.es hechas con una cuenta de prueba y montadas con
     tools/capturas (ver README). Para cambiarlos, sustituye el archivo
     con el mismo nombre o cambia la ruta.
   · Tras editar, cambia ?v=AAAAMMDD en index.html para forzar la recarga
     y, si quieres actualizar la versión sin JavaScript, ejecuta
     node tools/prerender.mjs (opcional, ver README).
   ===================================================================== */
window.SITE_DATA = {
  marca: {
    nombre: 'Notradi',
    dominio: 'https://notradi.es',
    app: 'https://app.notradi.es',            // «Acceder» lleva aquí
  },

  // Reloj de la cabecera (PENDIENTE de confirmar la ciudad)
  reloj: { ciudad: 'Sevilla', zona: 'Europe/Madrid' },

  // Datos públicos de contacto (PENDIENTES: null = no se muestran)
  contacto: {
    email: null,          // p. ej. 'hola@notradi.es'
    telefono: null,       // p. ej. '+34 600 000 000'
    direccion: null,
    endpoint: 'api/contacto.php',
  },

  // Redes sociales de Notradi (PENDIENTES). Redes admitidas por el icono: linkedin, instagram, facebook, x, youtube, telegram
  redes: [
    // { red: 'linkedin', usuario: '@notra', url: 'https://www.linkedin.com/company/…' },
  ],

  /* ---------- 01 · Portada: un vídeo por palabra rotatoria (mismo orden que data-words en index.html) ---------- */
  heroVideos: [
    { palabra: 'tu ayuntamiento', src: 'assets/video/hero-ayuntamiento.mp4', poster: 'assets/video/hero-ayuntamiento.jpg', alt: 'Notradi genera con IA el borrador de una nota de prensa municipal' },
    { palabra: 'tu empresa', src: 'assets/video/hero-empresa.mp4', poster: 'assets/video/hero-empresa.jpg', alt: 'Analíticas de redes sociales en Notradi' },
    { palabra: 'tu agencia', src: 'assets/video/hero-agencia.mp4', poster: 'assets/video/hero-agencia.jpg', alt: 'Publicación para LinkedIn preparada en el calendario de Notradi' },
    { palabra: 'tu equipo', src: 'assets/video/hero-equipo.mp4', poster: 'assets/video/hero-equipo.jpg', alt: 'Miembros, roles y permisos del equipo en Notradi' },
  ],

  /* ---------- 02 · Qué es Notradi: pilares ---------- */
  pilares: [
    {
      id: 'crea', nombre: 'Crea',
      texto: 'Rellena los datos clave y Notradi redacta con IA un primer borrador de la nota de prensa. También puedes escribirla o dictarla, editarla con imágenes y exportarla en PDF con la plantilla de tu organización.',
      video: 'assets/video/ui-nota.mp4', poster: 'assets/video/ui-nota.jpg',
    },
    {
      id: 'coordina', nombre: 'Coordina',
      texto: 'Cada nota queda en revisión hasta que alguien con permiso la aprueba o la rechaza. Los roles, los permisos y el calendario compartido ordenan el trabajo de todo el equipo.',
      video: 'assets/video/ui-revision.mp4', poster: 'assets/video/ui-revision.jpg',
    },
    {
      id: 'mide', nombre: 'Mide',
      texto: 'Busca noticias por palabras clave, territorio y fechas, descarga un boletín que resume cada noticia y sigue la evolución de tus redes por periodo y por publicación.',
      video: 'assets/video/ui-noticias.mp4', poster: 'assets/video/ui-noticias.jpg',
    },
  ],

  /* ---------- 03 · Funciones: rejilla de tarjetas (grupos numerados) ----------
     beneficio: frase corta de la tarjeta · visual: ilustración animada de la tarjeta
     (video | nets | review | cal | roles | send | news | chart | dash)
     tono: color de la tarjeta (slate | mist | coal | white) · tam: tamaño (xl | l | m)
     video/poster: vídeo (captura real) que se ve en la ficha lateral (opcional) */
  servicios: [
    {
      grupo: '3.1', nombre: 'Redactar',
      items: [
        {
          id: 'notas', icono: 'doc', titulo: 'Notas de prensa',
          beneficio: 'Un primer borrador con IA en tono institucional, listo para revisar.',
          visual: 'video', tono: 'slate', tam: 'xl',
          video: 'assets/video/ui-nota.mp4', poster: 'assets/video/ui-nota.jpg',
          necesidad: 'Escribir y dar formato a cada nota lleva tiempo.',
          descripcion: 'Rellena título, subtítulo, fecha, contacto, palabras clave y descripción, y Notradi genera con IA un borrador en tono institucional.',
          detalle: 'Si lo prefieres, escribe el texto o díctalo con el micrófono. Después lo editas, añades imágenes y lo exportas en PDF con la plantilla de tu organización, listo para enviar.',
        },
        {
          id: 'redes', icono: 'spark', titulo: 'Publicaciones para redes',
          beneficio: 'La misma nota, adaptada con IA a cada red social.',
          visual: 'nets', tono: 'mist', tam: 'l',
          video: 'assets/video/ui-redes.mp4', poster: 'assets/video/ui-redes.jpg',
          necesidad: 'Adaptar cada nota a cada red multiplica el trabajo.',
          descripcion: 'A partir de la nota, Notradi propone con IA textos para X, Instagram, Facebook, LinkedIn y Telegram.',
          detalle: 'Las publicaciones se preparan en un editor con imágenes y vídeo, recorte, emojis, hashtags, enlaces, texto alternativo y primer comentario, y se programan desde el calendario.',
        },
      ],
    },
    {
      grupo: '3.2', nombre: 'Coordinar',
      items: [
        {
          id: 'revision', icono: 'review', titulo: 'Revisión editorial',
          beneficio: 'Nada sale sin el visto bueno de quien corresponde.',
          visual: 'review', tono: 'coal', tam: 'l',
          video: 'assets/video/ui-revision.mp4', poster: 'assets/video/ui-revision.jpg',
          necesidad: 'Nada debería salir sin el visto bueno de quien corresponde.',
          descripcion: 'Las notas quedan en revisión hasta que alguien con permiso las aprueba o las rechaza.',
          detalle: 'Filtra por estado, busca por título, consulta cada nota antes de decidir y descárgala cuando la necesites. Cada persona ve el estado de sus propias notas.',
        },
        {
          id: 'calendario', icono: 'cal', titulo: 'Calendario de publicaciones',
          beneficio: 'Qué sale, dónde y cuándo, de un vistazo.',
          visual: 'cal', tono: 'white', tam: 'm',
          video: 'assets/video/ui-calendario.mp4', poster: 'assets/video/ui-calendario.jpg',
          necesidad: 'Ver de un vistazo qué sale, dónde y cuándo.',
          descripcion: 'Vista semanal, mensual o personalizada de las publicaciones programadas, filtrable por red social.',
          detalle: 'Crea una publicación nueva o edita una programada desde el mismo calendario, y revisa después su estado en el listado de publicaciones.',
        },
        {
          id: 'equipo', icono: 'users', titulo: 'Organización, roles y permisos',
          beneficio: 'Cada persona del equipo, con su nivel de acceso.',
          visual: 'roles', tono: 'mist', tam: 'm',
          video: 'assets/video/ui-organizacion.mp4', poster: 'assets/video/ui-organizacion.jpg',
          necesidad: 'Cada persona del equipo necesita su nivel de acceso.',
          descripcion: 'Usuarios con roles y permisos por función dentro de cada organización.',
          detalle: 'Decide quién gestiona o aprueba notas, quién gestiona contactos, correos o redes, quién envía comunicaciones y quién consulta las analíticas. La organización guarda sus datos, su logotipo y su plantilla.',
        },
      ],
    },
    {
      grupo: '3.3', nombre: 'Difundir y medir',
      items: [
        {
          id: 'envios', icono: 'mail', titulo: 'Envíos y contactos',
          beneficio: 'Tu nota llega a los medios ahora o a la hora que elijas.',
          visual: 'send', tono: 'slate', tam: 'm',
          video: 'assets/video/ui-envios.mp4', poster: 'assets/video/ui-envios.jpg',
          necesidad: 'Que la nota llegue a los medios adecuados, en el momento adecuado.',
          descripcion: 'Bandeja de envíos con grupos de contactos, adjuntos y envío inmediato o programado.',
          detalle: 'Importa tus contactos desde un archivo CSV o desde Google Contacts, adjunta la nota en PDF y consulta los mensajes recibidos, enviados y programados.',
        },
        {
          id: 'noticias', icono: 'news', titulo: 'Noticias y boletines',
          beneficio: 'Lo que se publica sobre ti, resumido en un boletín.',
          visual: 'news', tono: 'white', tam: 'm',
          video: 'assets/video/ui-noticias.mp4', poster: 'assets/video/ui-noticias.jpg',
          necesidad: 'Saber qué se publica sobre tu organización.',
          descripcion: 'Búsqueda de noticias por palabras clave, comunidad, provincia, localidad y fechas.',
          detalle: 'Descarga un boletín en PDF con las noticias encontradas y un resumen de cada una generado con IA.',
        },
        {
          id: 'analiticas', icono: 'chart', titulo: 'Analíticas de redes',
          beneficio: 'Mide qué funciona para decidir mejor.',
          visual: 'chart', tono: 'coal', tam: 'm',
          video: 'assets/video/ui-analiticas.mp4', poster: 'assets/video/ui-analiticas.jpg',
          necesidad: 'Medir qué funciona para decidir mejor.',
          descripcion: 'Seguidores, crecimiento, publicaciones, visitas y métricas por publicación.',
          detalle: 'Elige las redes y el periodo del informe y revisa la evolución en gráficos, junto a métricas como el crecimiento neto, los seguidores por día o el mejor día.',
        },
        {
          id: 'escritorio', icono: 'grid', titulo: 'Panel',
          beneficio: 'Empieza el día sabiendo cómo está todo.',
          visual: 'dash', tono: 'white', tam: 'm',
          video: 'assets/video/ui-escritorio.mp4', poster: 'assets/video/ui-escritorio.jpg',
          necesidad: 'Empezar el día sabiendo cómo está todo.',
          descripcion: 'Impactos semanales, notas de prensa, interacción, el resumen de tus notas, las últimas noticias y la actividad social en una sola vista.',
          detalle: 'Cada indicador se compara con la semana anterior. En el resumen de notas ves en qué estado está cada una y empiezas una nueva; la actividad social se consulta por red: Instagram, X, Facebook y LinkedIn.',
        },
      ],
    },
  ],

  /* ---------- 04 · Cómo funciona: cuatro fases + tres paneles con vídeo ---------- */
  pasos: [
    { titulo: 'Redactas', icono: 'doc', etiqueta: 'Borrador con IA o manual', texto: 'Genera el borrador con IA, escríbelo o díctalo. Ajusta el texto en el editor y añade imágenes.' },
    { titulo: 'Revisáis', icono: 'review', etiqueta: 'Aprobar o rechazar', texto: 'La nota queda en revisión. Quien tiene permiso la aprueba o la rechaza, y todo queda a la vista en Revisión editorial.' },
    { titulo: 'Difundes', icono: 'mail', etiqueta: 'Envíos y redes', texto: 'Envíala a tus grupos de contactos al momento o programada, exporta el PDF con tu plantilla y programa las versiones para redes.' },
    { titulo: 'Mides', icono: 'chart', etiqueta: 'Noticias y analíticas', texto: 'Sigue lo que publican los medios, descarga el boletín y revisa las analíticas de tus redes por periodo.' },
  ],
  soluciones: [
    {
      id: 'envios', nombre: 'Envíos programados',
      texto: 'Prepara el envío con tus grupos de contactos, adjunta la nota en PDF y elige si sale ahora o a la hora que decidas.',
      video: 'assets/video/sol-envios.mp4', poster: 'assets/video/sol-envios.jpg', alt: 'correo con la nota de prensa, listo para enviar o programar',
    },
    {
      id: 'boletin', nombre: 'Boletín de noticias',
      texto: 'Combina palabras clave, territorio y fechas, revisa los resultados y descarga un boletín en PDF con un resumen de cada noticia.',
      video: 'assets/video/sol-boletin.mp4', poster: 'assets/video/sol-boletin.jpg', alt: 'búsqueda de noticias por palabra clave, comunidad y provincia, con descarga del boletín',
    },
    {
      id: 'analiticas', nombre: 'Analíticas de redes',
      texto: 'Elige redes y periodo, sigue la evolución de seguidores y publicaciones y baja al detalle de cada publicación.',
      video: 'assets/video/sol-analiticas.mp4', poster: 'assets/video/sol-analiticas.jpg', alt: 'analíticas de redes con el periodo «Este mes»',
    },
  ],

  /* ---------- 05 · Para quién ---------- */
  audiencias: [
    { icono: 'org', nombre: 'Ayuntamientos y administraciones', texto: 'Notas institucionales con circuito de aprobación, envíos a medios y seguimiento de noticias por comunidad, provincia y localidad.' },
    { icono: 'building', nombre: 'Empresas con área de comunicación', texto: 'Un espacio común para redactar, aprobar y difundir, con boletines de prensa y analíticas de redes para informar con datos.' },
    { icono: 'megaphone', nombre: 'Agencias y gabinetes de prensa', texto: 'Calendario de varias redes, envíos programados y un equipo con roles y permisos para trabajar con orden.' },
  ],
  control: [
    'Revisión y aprobación antes de publicar',
    'Roles y permisos por función',
    'Verificación en dos pasos (2FA)',
    'Recuperación de contraseña',
    'Exportación en PDF con tu plantilla',
  ],
  canales: ['X', 'Instagram', 'Facebook', 'LinkedIn', 'Telegram', 'Correo electrónico'],
  // Permisos que se pueden asignar en Notradi (cinta en movimiento)
  permisos: [
    'Gestionar organizaciones', 'Gestionar usuarios', 'Gestionar roles', 'Gestionar notas de prensa', 'Aprobar notas de prensa',
    'Gestionar contactos', 'Gestionar correos', 'Gestionar conversaciones', 'Ver notificaciones', 'Gestionar redes sociales',
    'Gestionar feeds RSS', 'Enviar comunicaciones', 'Ver analíticas',
  ],
  // Organizaciones que usan Notradi y autorizan mostrar su logotipo (PENDIENTE: vacío = bloque oculto).
  // Cada logo: silueta PNG monocroma ya teñida del color del texto; ratio = ancho / alto.
  clientes: [
    // { grupo: 'Sector público', logos: [ { nombre: 'Ayuntamiento de …', src: 'assets/img/clientes/ayto.png', ratio: 2.4 } ] },
  ],

  /* ---------- 06 · Recorrido por la plataforma (carrusel + ficha lateral) ---------- */
  recorrido: [
    {
      id: 'escritorio', titulo: 'Panel',
      video: 'assets/video/ui-escritorio.mp4', poster: 'assets/video/ui-escritorio.jpg', thumb: 'assets/img/ui-escritorio-800.webp',
      contexto: 'La vista general de la organización nada más entrar.',
      incluye: 'Impactos semanales, notas de prensa e interacción comparados con la semana anterior; resumen de notas con su estado y accesos para verlas todas o crear una nueva; últimas noticias, con una destacada; actividad social de Instagram, X, Facebook y LinkedIn.',
      uso: 'Consulta de un vistazo cómo está todo, revisa el estado de tus notas y empieza una nueva desde el propio Panel.',
    },
    {
      id: 'nota', titulo: 'Crear nota de prensa',
      video: 'assets/video/ui-nota.mp4', poster: 'assets/video/ui-nota.jpg', thumb: 'assets/img/ui-nota-800.webp',
      contexto: 'El punto de partida de cada comunicación.',
      incluye: 'Formulario con los datos clave, borrador generado con IA, entrada por teclado o dictado, editor con imágenes, y botones para publicar, enviar o exportar a PDF.',
      uso: 'Completa los campos obligatorios, genera el borrador, revísalo y decide si lo publicas, lo envías o lo exportas.',
    },
    {
      id: 'revision', titulo: 'Revisión editorial',
      video: 'assets/video/ui-revision.mp4', poster: 'assets/video/ui-revision.jpg', thumb: 'assets/img/ui-revision-800.webp',
      contexto: 'El circuito de aprobación del equipo.',
      incluye: 'Recuento de notas en cola, pendientes de firma, aprobadas y rechazadas; búsqueda por título; filtro por estado; consulta en PDF, descarga y decisión sobre cada nota.',
      uso: 'Quien tiene permiso de aprobación revisa cada nota y la aprueba o la rechaza.',
    },
    {
      id: 'envios', titulo: 'Envíos',
      video: 'assets/video/ui-envios.mp4', poster: 'assets/video/ui-envios.jpg', thumb: 'assets/img/ui-envios-800.webp',
      contexto: 'La bandeja de comunicaciones con los medios.',
      incluye: 'Recibidos, enviados y programados; redacción con destinatarios y grupos de contactos; adjuntos; importación de contactos desde CSV o Google Contacts.',
      uso: 'Redacta el envío, adjunta la nota y envíalo al momento o prográmalo para más tarde.',
    },
    {
      id: 'calendario', titulo: 'Calendario',
      video: 'assets/video/ui-calendario.mp4', poster: 'assets/video/ui-calendario.jpg', thumb: 'assets/img/ui-calendario-800.webp',
      contexto: 'La planificación de las publicaciones en redes.',
      incluye: 'Vista semanal, mensual o personalizada; filtro por red social; editor con un texto propio para cada red, avisos antes de programar y vista previa por red.',
      uso: 'Crea una publicación, elige las redes y la fecha, y prográmala.',
    },
    {
      id: 'noticias', titulo: 'Noticias',
      video: 'assets/video/ui-noticias.mp4', poster: 'assets/video/ui-noticias.jpg', thumb: 'assets/img/ui-noticias-800.webp',
      contexto: 'El seguimiento de lo que publican los medios.',
      incluye: 'Búsqueda por palabras clave, comunidad, provincia, localidad y fechas; resultados paginados; descarga del boletín en PDF.',
      uso: 'Acota la búsqueda, revisa las noticias encontradas y descarga el boletín para compartirlo.',
    },
    {
      id: 'analiticas', titulo: 'Analíticas',
      video: 'assets/video/ui-analiticas.mp4', poster: 'assets/video/ui-analiticas.jpg', thumb: 'assets/img/ui-analiticas-800.webp',
      contexto: 'La evolución de tus redes sociales.',
      incluye: 'Seguidores, seguidos, publicaciones y visitas; periodos rápidos (ayer, esta semana, este mes…) o a medida; gráfico de crecimiento; métricas adicionales y por publicación.',
      uso: 'Selecciona las redes y el periodo y compara cómo evoluciona cada canal.',
    },
  ],
};
