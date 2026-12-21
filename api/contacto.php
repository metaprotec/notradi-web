<?php
/* =====================================================================
   NOTRA · Formulario de contacto
   Recibe el formulario, valida, limita los envíos y manda el correo por
   SMTP autenticado (alternativa: mail() de PHP si se activa).
   Respuestas honestas: nunca se confirma un envío que no se ha hecho,
   salvo a los robots detectados (campo trampa o tiempo mínimo).
   ===================================================================== */
declare(strict_types=1);
define('NOTRA_API', true);

require __DIR__ . '/_lib.php';
require __DIR__ . '/_mailer.php';
require __DIR__ . '/_plantillas.php';

date_default_timezone_set('Europe/Madrid');
mb_internal_encoding('UTF-8');

$GENERIC_FAIL = 'No hemos podido enviar tu mensaje ahora mismo. Inténtalo de nuevo en unos minutos.';
$OK_MSG = 'Gracias. Hemos recibido tu mensaje y te responderemos lo antes posible.';

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
  header('Allow: POST');
  notra_out(405, false, 'Método no permitido.');
}
if (!notra_same_origin()) {
  notra_log('petición rechazada: origen no permitido (' . ($_SERVER['HTTP_ORIGIN'] ?? $_SERVER['HTTP_REFERER'] ?? 'sin origen') . ')');
  notra_out(403, false, 'Petición no permitida.');
}

$cfg = notra_cfg();
if (!$cfg) { notra_log('no se encuentra privado/config.php o su archivo .env'); notra_out(502, false, $GENERIC_FAIL); }

// --- campos ---------------------------------------------------------------
$d = [
  'nombre'   => notra_line($_POST['nombre'] ?? '', 120),
  'empresa'  => notra_line($_POST['empresa'] ?? '', 160),
  'email'    => notra_line($_POST['email'] ?? '', 160),
  'telefono' => notra_line($_POST['telefono'] ?? '', 40),
  'mensaje'  => notra_text($_POST['mensaje'] ?? '', 4000),
];
$privacidad = ($_POST['privacidad'] ?? '') === '1';

// --- antispam: campo trampa y tiempo mínimo (al robot se le responde «recibido» sin enviar nada)
$trampa = trim((string)($_POST['web'] ?? ''));
$t = $_POST['t0'] ?? '';
$demasiadoRapido = is_numeric($t) && (int)$t < (int)($cfg['tiempo_minimo'] ?? 3);
if ($trampa !== '' || $demasiadoRapido) {
  notra_log('envío descartado como automático (' . ($trampa !== '' ? 'campo trampa' : 'tiempo ' . (int)$t . ' s') . ')');
  notra_out(200, true, $OK_MSG);
}

// --- validación ---------------------------------------------------------------
$err = [];
if (mb_strlen($d['nombre']) < 2) $err[] = 'el nombre';
if (mb_strlen($d['empresa']) < 2) $err[] = 'la empresa u organización';
if (!filter_var($d['email'], FILTER_VALIDATE_EMAIL)) $err[] = 'un correo electrónico válido';
if ($d['telefono'] !== '' && !preg_match('/^[+()\d\s.\-]{6,40}$/', $d['telefono'])) $err[] = 'un teléfono válido';
if (mb_strlen($d['mensaje']) < 10) $err[] = 'el mensaje';
if (!$privacidad) $err[] = 'la aceptación de la política de privacidad';
if ($err) notra_out(422, false, 'Revisa ' . implode(', ', $err) . '.');

// --- límite por IP anonimizada (5 cada 10 minutos, 20 al día) ---------------
if (!notra_rate_ok()) {
  notra_log('límite de envíos alcanzado');
  notra_out(429, false, 'Has enviado varios mensajes seguidos. Espera unos minutos antes de volver a intentarlo.');
}

// --- montaje del mensaje -------------------------------------------------------
$smtpCfg = $cfg['smtp'] ?? [];
$from = (string)($cfg['remitente']['email'] ?? '');
$fromName = (string)($cfg['remitente']['nombre'] ?? 'Web');
$to = array_values(array_filter((array)($cfg['destinatarios'] ?? []), function ($x) { return filter_var($x, FILTER_VALIDATE_EMAIL); }));
$dominio = (string)($cfg['dominio'] ?? ($_SERVER['HTTP_HOST'] ?? 'web'));
if (!filter_var($from, FILTER_VALIDATE_EMAIL) || !$to) {
  notra_log('configuración incompleta: falta el remitente o los destinatarios en privado/.env');
  notra_out(502, false, $GENERIC_FAIL);
}
$fecha = date('d/m/Y \a \l\a\s H:i');
$subject = (string)($cfg['asunto'] ?? 'Nuevo mensaje de contacto');
$cid = 'notra-emblema';
$png = @file_get_contents(__DIR__ . '/../assets/img/email-emblem.png') ?: '';
$html = notra_mail_html($d, $cid, $dominio, $fecha);
$text = notra_mail_text($d, $dominio, $fecha);
$replyName = trim(str_replace(['"', '<', '>'], '', $d['nombre']));

$b1 = 'alt_' . bin2hex(random_bytes(10));
$b2 = 'rel_' . bin2hex(random_bytes(10));
$common = [
  'Date: ' . date('r'),
  'From: ' . notra_name($fromName) . ' <' . $from . '>',
  'Reply-To: ' . notra_name($replyName) . ' <' . $d['email'] . '>',
  'Message-ID: <' . bin2hex(random_bytes(12)) . '@' . preg_replace('/[^a-z0-9.-]/i', '', $dominio) . '>',
  'MIME-Version: 1.0',
  'Content-Type: multipart/alternative; boundary="' . $b1 . '"',
];
$body = "This is a multi-part message in MIME format.\r\n\r\n"
  . "--$b1\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($text))
  . "--$b1\r\nContent-Type: multipart/related; type=\"text/html\"; boundary=\"$b2\"\r\n\r\n"
  . "--$b2\r\nContent-Type: text/html; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($html))
  . ($png !== '' ? "--$b2\r\nContent-Type: image/png; name=\"notra.png\"\r\nContent-Transfer-Encoding: base64\r\nContent-ID: <$cid>\r\nContent-Disposition: inline; filename=\"notra.png\"\r\n\r\n" . chunk_split(base64_encode($png)) : '')
  . "--$b2--\r\n"
  . "--$b1--\r\n";

// --- envío ----------------------------------------------------------------------
$smtp = new NotraSmtp($smtpCfg);
$sent = false;
if ($smtp->configured()) {
  $raw = implode("\r\n", array_merge($common, ['To: ' . implode(', ', $to), 'Subject: ' . notra_hdr($subject)])) . "\r\n\r\n" . $body;
  $sent = $smtp->send($from, $to, $raw);
  if (!$sent) notra_log('SMTP: ' . $smtp->error);
} else {
  notra_log('SMTP sin configurar (host, usuario o contraseña vacíos en privado/.env)');
}
if (!$sent && !empty($cfg['usar_mail_si_falla'])) {
  $sent = notra_php_mail($to, notra_hdr($subject), implode("\r\n", $common), $body, $from);
  if (!$sent) notra_log('mail(): la función de PHP no aceptó el mensaje');
}

if (!$sent) notra_out(502, false, $GENERIC_FAIL);
notra_out(200, true, $OK_MSG);
