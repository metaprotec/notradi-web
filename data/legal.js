/* =====================================================================
   NOTRA · TEXTOS LEGALES
   ---------------------------------------------------------------------
   · Cada documento abre su propio panel lateral (enlace directo:
     #legal-aviso-legal, #legal-privacidad, #legal-cookies).
   · html: el texto tal cual lo facilite el titular, en HTML sencillo
     (<h3>, <p>, <ul>, <table>…). No cambies su redacción.
   · updated: fecha de la última revisión, p. ej. '15/12/2026'.
   · Mientras html sea null, el panel avisa de que el texto está pendiente.
   · PENDIENTE: el titular debe facilitar los tres textos y la información
     básica de protección de datos del formulario (formulario: '…').
   · Si cambias algo aquí, cambia también legal.html (versión sin JavaScript).
   ===================================================================== */
window.SITE_LEGAL = {
  // Primera capa de información bajo el formulario de contacto (HTML). null = no se muestra.
  formulario: null,

  documentos: {
    'aviso-legal': {
      titulo: 'Aviso legal',
      updated: null,
      html: null,
    },
    'privacidad': {
      titulo: 'Política de privacidad',
      updated: null,
      html: null,
    },
    'cookies': {
      titulo: 'Política de cookies',
      updated: null,
      html: null,
    },
  },
};
