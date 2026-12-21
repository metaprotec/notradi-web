/* =====================================================================
   NOTRA · Copia estática del contenido para la versión sin JavaScript
   Lee data/site-data.js y js/render.js y escribe el HTML resultante entre
   <!--mount:clave--> y <!--/mount:clave--> en index.html.
   Uso (opcional, tras editar los datos):   node tools/prerender.mjs
   No hace falta para que la web funcione: con JavaScript, la web se pinta
   siempre desde data/site-data.js.
   ===================================================================== */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ctx = { window: {}, globalThis: {} };
ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(readFileSync(join(root, 'data/site-data.js'), 'utf8'), ctx);
vm.runInContext(readFileSync(join(root, 'js/render.js'), 'utf8'), ctx);
const D = ctx.window.SITE_DATA, R = ctx.window.SITE_RENDER;

let html = readFileSync(join(root, 'index.html'), 'utf8');
let count = 0;
html = html.replace(/<!--mount:([\w-]+)-->[\s\S]*?<!--\/mount:\1-->/g, (m, key) => {
  if (typeof R[key] !== 'function') return m;
  count++;
  return `<!--mount:${key}-->${R[key](D)}<!--/mount:${key}-->`;
});
writeFileSync(join(root, 'index.html'), html);
console.log(`prerender: ${count} bloques actualizados en index.html`);
