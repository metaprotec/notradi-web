<?php
/* =====================================================================
   NOTRA · Utilidades del formulario (configuración, limpieza, límites)
   Archivo interno: bloqueado al público por api/.htaccess
   ===================================================================== */
declare(strict_types=1);

if (!defined('NOTRA_API')) { http_response_code(403); exit; }

/** Carga privado/config.php (junto a la web o un nivel por encima de la carpeta pública). */
function notra_cfg(): array {
  static $cfg = null;
  if ($cfg !== null) return $cfg;
  $candidatos = [
    __DIR__ . '/../privado/config.php',
    dirname(__DIR__, 2) . '/privado/config.php',
  ];
  foreach ($candidatos as $f) {
    if (is_file($f)) { $c = require $f; if (is_array($c)) { $cfg = $c; $cfg['_dir'] = dirname($f); return $cfg; } }
  }
  $cfg = [];
  return $cfg;
}

function notra_log(string $msg): void {
  $p = notra_cfg()['log_prefijo'] ?? '[notra mail]';
  error_log($p . ' ' . $msg);
}

/** ¿La petición espera JSON (fetch) o es un envío clásico sin JavaScript? */
function notra_wants_json(): bool {
  $a = $_SERVER['HTTP_ACCEPT'] ?? '';
  return stripos($a, 'application/json') !== false;
}

/** Respuesta y fin. En envíos sin JavaScript devuelve una página sencilla con enlace de vuelta. */
function notra_out(int $code, bool $ok, string $message): void {
  http_response_code($code);
  header('X-Content-Type-Options: nosniff');
  header('Cache-Control: no-store');
  header('Referrer-Policy: same-origin');
  if (notra_wants_json()) {
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => $ok, 'message' => $message], JSON_UNESCAPED_UNICODE);
  } else {
    header('Content-Type: text/html; charset=utf-8');
    $m = htmlspecialchars($message, ENT_QUOTES, 'UTF-8');
    echo '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
      . '<title>Notradi · Contacto</title><meta name="robots" content="noindex">'
      . '<style>body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#F4F7F8;color:#13242F;display:grid;place-items:center;min-height:100vh;margin:0;padding:24px}'
      . 'main{max-width:520px}a{color:#496A7D;font-weight:600}</style></head><body><main><h1>' . ($ok ? 'Mensaje enviado' : 'No se ha podido enviar') . '</h1>'
      . '<p>' . $m . '</p><p><a href="../#contacto">Volver a la web</a></p></main></body></html>';
  }
  exit;
}

/** Texto de una línea: sin saltos ni caracteres de control (evita inyección de cabeceras). */
function notra_line($v, int $max): string {
  $v = is_string($v) ? $v : '';
  $v = preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $v) ?? '';
  $v = trim(preg_replace('/\s{2,}/u', ' ', $v) ?? '');
  return mb_substr($v, 0, $max, 'UTF-8');
}

/** Texto multilínea: saltos normalizados, sin otros caracteres de control. */
function notra_text($v, int $max): string {
  $v = is_string($v) ? $v : '';
  $v = str_replace(["\r\n", "\r"], "\n", $v);
  $v = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]+/u', '', $v) ?? '';
  $v = preg_replace("/\n{4,}/", "\n\n\n", $v) ?? '';
  return mb_substr(trim($v), 0, $max, 'UTF-8');
}

/** Solo se aceptan peticiones del propio origen (Origin o, en su defecto, Referer). */
function notra_same_origin(): bool {
  $host = strtolower($_SERVER['HTTP_HOST'] ?? '');
  $permitidos = array_map('strtolower', notra_cfg()['origenes'] ?? []);
  $check = function (string $url) use ($host, $permitidos): bool {
    $p = parse_url($url);
    if (!$p || empty($p['host'])) return false;
    $h = strtolower($p['host']) . (isset($p['port']) ? ':' . $p['port'] : '');
    $o = strtolower(($p['scheme'] ?? 'https') . '://' . $h);
    return $h === $host || in_array($o, $permitidos, true);
  };
  $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
  if ($origin !== '' && $origin !== 'null') return $check($origin);
  $ref = $_SERVER['HTTP_REFERER'] ?? '';
  if ($ref !== '') return $check($ref);
  return false;
}

/** IP anonimizada (IPv4 sin el último octeto, IPv6 recortada a /48) y resumida con hash. */
function notra_ip_key(): string {
  $ip = $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
  if (filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4)) {
    $p = explode('.', $ip); $p[3] = '0'; $ip = implode('.', $p);
  } elseif (filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV6)) {
    $bin = inet_pton($ip); $ip = inet_ntop(substr($bin, 0, 6) . str_repeat("\0", 10));
  }
  return substr(hash('sha256', 'notra|' . $ip), 0, 24);
}

/** Límite de envíos por IP anonimizada (archivo privado/limites.json con bloqueo). Devuelve true si se permite. */
function notra_rate_ok(): bool {
  $cfg = notra_cfg();
  $lim = $cfg['limite'] ?? ['ventana' => 600, 'max_ventana' => 5, 'max_dia' => 20];
  $file = ($cfg['_dir'] ?? (__DIR__ . '/../privado')) . '/limites.json';
  $now = time(); $key = notra_ip_key();
  $fh = @fopen($file, 'c+');
  if (!$fh) { notra_log('no se puede escribir ' . basename($file) . '; límite desactivado'); return true; }
  flock($fh, LOCK_EX);
  $raw = stream_get_contents($fh);
  $data = json_decode($raw ?: '{}', true);
  if (!is_array($data)) $data = [];
  foreach ($data as $k => $hits) {
    $data[$k] = array_values(array_filter((array)$hits, function ($t) use ($now) { return is_int($t) && $t > $now - 86400; }));
    if (!$data[$k]) unset($data[$k]);
  }
  $mine = $data[$key] ?? [];
  $enVentana = count(array_filter($mine, function ($t) use ($now, $lim) { return $t > $now - (int)$lim['ventana']; }));
  $ok = $enVentana < (int)$lim['max_ventana'] && count($mine) < (int)$lim['max_dia'];
  if ($ok) { $mine[] = $now; $data[$key] = $mine; }
  ftruncate($fh, 0); rewind($fh);
  fwrite($fh, json_encode($data));
  fflush($fh); flock($fh, LOCK_UN); fclose($fh);
  return $ok;
}

/** Nombre visible en From/Reply-To: siempre codificado (RFC 2047), así comas, dos puntos o comillas no alteran la dirección. */
function notra_name(string $s): string {
  $s = trim(str_replace(['"', '<', '>', "\r", "\n"], '', $s));
  return $s === '' ? '' : '=?UTF-8?B?' . base64_encode($s) . '?=';
}

/** Codifica una cabecera con texto no ASCII (RFC 2047). */
function notra_hdr(string $s): string {
  if (preg_match('/^[\x20-\x7E]*$/', $s)) return $s;
  return '=?UTF-8?B?' . base64_encode($s) . '?=';
}
