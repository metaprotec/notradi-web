<?php
/* =====================================================================
   NOTRA · Cargador de configuración
   ---------------------------------------------------------------------
   Las credenciales y los valores específicos del entorno viven en
   privado/.env. Ese archivo está ignorado por Git y privado/.htaccess
   impide que se sirva públicamente.

   También se acepta .env en la raíz del proyecto o en el directorio
   privado situado un nivel por encima de la carpeta pública.
   ===================================================================== */
declare(strict_types=1);

/** Lee un archivo .env sencillo sin depender de Composer. */
function notra_load_env(string $file): array {
  if (!is_file($file) || !is_readable($file)) return [];

  $values = [];
  $lines = file($file, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
  if ($lines === false) return [];

  foreach ($lines as $line) {
    $line = trim($line);
    if ($line === '' || $line[0] === '#') continue;
    if (substr($line, 0, 7) === 'export ') $line = trim(substr($line, 7));

    $separator = strpos($line, '=');
    if ($separator === false) continue;

    $key = trim(substr($line, 0, $separator));
    if (!preg_match('/^[A-Z][A-Z0-9_]*$/', $key)) continue;

    $value = trim(substr($line, $separator + 1));
    $first = $value[0] ?? '';
    $last = $value !== '' ? $value[strlen($value) - 1] : '';
    if (($first === '"' && $last === '"') || ($first === "'" && $last === "'")) {
      $value = substr($value, 1, -1);
      if ($first === '"') $value = str_replace(['\\n', '\\r', '\\"', '\\\\'], ["\n", "\r", '"', '\\'], $value);
    }
    $values[$key] = $value;
  }

  return $values;
}

/** Obtiene un valor del .env y, como respaldo, de las variables del servidor. */
function notra_env(array $values, string $key, string $default = ''): string {
  if (array_key_exists($key, $values)) return (string)$values[$key];
  $serverValue = getenv($key);
  return $serverValue === false ? $default : (string)$serverValue;
}

/** Convierte una lista separada por comas en un array limpio. */
function notra_env_list(string $value): array {
  return array_values(array_filter(array_map('trim', explode(',', $value)), function ($item) {
    return $item !== '';
  }));
}

$env = [];
foreach ([
  __DIR__ . '/.env',
  dirname(__DIR__) . '/.env',
  dirname(__DIR__, 2) . '/.env',
] as $envFile) {
  if (is_file($envFile)) {
    $env = notra_load_env($envFile);
    break;
  }
}

$recipients = notra_env_list(notra_env($env, 'NOTRA_RECIPIENTS'));
$origins = notra_env_list(notra_env(
  $env,
  'NOTRA_ORIGINS',
  'https://notradi.es,https://www.notradi.es,https://notradi.com,https://www.notradi.com'
));

return [
  'marca'   => notra_env($env, 'NOTRA_BRAND', 'Notradi'),
  'dominio' => notra_env($env, 'NOTRA_DOMAIN', 'notradi.es'),

  'smtp' => [
    'host'      => notra_env($env, 'NOTRA_SMTP_HOST'),
    'puerto'    => (int)notra_env($env, 'NOTRA_SMTP_PORT', '465'),
    'seguridad' => notra_env($env, 'NOTRA_SMTP_SECURITY', 'ssl'),
    'usuario'   => notra_env($env, 'NOTRA_SMTP_USERNAME'),
    'clave'     => notra_env($env, 'NOTRA_SMTP_PASSWORD'),
    'timeout'   => (int)notra_env($env, 'NOTRA_SMTP_TIMEOUT', '15'),
    'verificar_certificado' => notra_env($env, 'NOTRA_SMTP_VERIFY_CERTIFICATE', 'true') !== 'false',
  ],

  'remitente' => [
    'email'  => notra_env($env, 'NOTRA_SENDER_EMAIL'),
    'nombre' => notra_env($env, 'NOTRA_SENDER_NAME', 'Web de Notradi'),
  ],

  'destinatarios' => $recipients,
  'asunto' => notra_env($env, 'NOTRA_SUBJECT', 'Nuevo mensaje de contacto · notradi.es'),
  'usar_mail_si_falla' => notra_env($env, 'NOTRA_USE_MAIL_FALLBACK', 'false') === 'true',
  'origenes' => $origins,
  'tiempo_minimo' => (int)notra_env($env, 'NOTRA_MIN_FORM_TIME', '3'),
  'limite' => [
    'ventana' => (int)notra_env($env, 'NOTRA_RATE_WINDOW', '600'),
    'max_ventana' => (int)notra_env($env, 'NOTRA_RATE_MAX_WINDOW', '5'),
    'max_dia' => (int)notra_env($env, 'NOTRA_RATE_MAX_DAY', '20'),
  ],
  'log_prefijo' => notra_env($env, 'NOTRA_LOG_PREFIX', '[notra mail]'),
];
