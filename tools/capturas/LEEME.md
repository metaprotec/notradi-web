# Vídeos de la web hechos con capturas reales

Todos los vídeos de la web se han montado con **capturas reales de app.notradi.es**.
Las capturas se hicieron el 21/12/2026 con la cuenta de prueba `pruebaweb@notradi.es`, en una ventana de 1280 × 800 px. La primera tanda (18/12/2026) se sustituyó entera porque la plataforma cambió: menú lateral completo y «Resumen de notas» en el Panel.

En la plataforma **no se guardó, envió, publicó ni programó nada**:

- la nota y los textos para redes se generaron con IA y no se guardaron;
- el correo y la publicación de ejemplo se escribieron y se cerraron sin enviar ni programar.

Los textos de ejemplo son inventados: la nota sobre los talleres juveniles, el correo y la publicación de LinkedIn. Lo que escribió la IA (la nota y los textos para LinkedIn y Facebook) sale tal cual, sin retoques. Lo demás es real y viene de la cuenta de prueba: indicadores, noticias, publicaciones de Meta Protec, miembros y roles.

## Qué hay en esta carpeta

| Archivo | Para qué sirve |
|---|---|
| `capturas/*.webp` | Las 49 capturas (1280 × 800), ya con la privacidad aplicada |
| `img/fondo-marca.webp` | Fondo de marca de Notradi para los vídeos de «Cómo funciona» |
| `privacy.py` | Zonas que se difuminan (ver abajo) |
| `core.py` | Motor: cámara, cursor, clics, efecto de escritura, desplazamiento y codificación H.264 |
| `videos.py` | Guion de cada vídeo de interfaz (`ui-*`) y de portada (`hero-*`) |
| `sols.py` | Vídeos de marca de «Cómo funciona» (`sol-*`): pantalla dentro de una ventana sobre el fondo de marca |
| `render.py` | Genera los MP4 y los pósters JPG en `assets/video/`, y las miniaturas del recorrido |
| `sheet.py` | Hoja de contactos para revisar fotogramas (opcional) |

## Privacidad

- **Fotos de los medios** (ABC y otros), en el Panel y en Noticias: difuminadas, por derechos de autor y derecho a la propia imagen.
- **Nota «Rother adquiere Metaprotec»**: título difuminado, por decisión del cliente (en Revisión editorial y en el «Resumen de notas» del Panel).
- **Titulares**: se eligieron noticias sin política ni sucesos. En Noticias se busca «señalización turística» en Andalucía › Cádiz, que devuelve noticias municipales sin nombres de personas.
- Los correos que se ven en Organización son cuentas de prueba (`@notradi.dev`).

## Cómo regenerar

Hace falta Python 3 con `opencv-python`, `numpy` y `cairocffi`, y `ffmpeg` en el PATH. La fuente Inter solo se usa en la barra de dirección de los vídeos `sol-*`.

```bash
cd tools/capturas
python3 render.py                       # todos los vídeos y pósters → assets/video/
python3 render.py ui-nota hero-empresa  # solo algunos
python3 render.py --thumbs              # miniaturas del recorrido → assets/img/ui-*-800.webp
python3 render.py ui-nota --only-stills --stills 2,5,9 --out /tmp/revision   # fotogramas sueltos
```

- **Cambiar ritmo o encuadre:** en `videos.py` o `sols.py`, cada vídeo tiene:
  - `cam([...])`: claves `(segundo, zoom, centro x, centro y)`;
  - `Cursor([...])`: claves `(segundo, x, y)`;
  - `clicks`;
  - la secuencia de estados `Seq([...])`.
- **Nuevas capturas:** ventana de 1280 × 800, captura sin pérdida (PNG) y mismo nombre de archivo. Si cambia la posición de los campos, revisa las zonas de escritura (`Typing(...)`) y las de `privacy.py`.
- Para usar capturas de otra carpeta: `NOTRADI_CAPTURAS=/ruta python3 render.py`.

Estos archivos no hacen falta en el hosting. `.htaccess` bloquea la carpeta `tools/`.
