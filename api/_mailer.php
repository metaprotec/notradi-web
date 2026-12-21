<?php
/* =====================================================================
   NOTRA · Cliente SMTP propio (SSL 465 / STARTTLS 587 / AUTH LOGIN)
   con alternativa mail() de PHP. Archivo interno (bloqueado al público).
   ===================================================================== */
declare(strict_types=1);

if (!defined('NOTRA_API')) { http_response_code(403); exit; }

final class NotraSmtp {
  private $sock = null;
  private string $host; private int $port; private string $sec;
  private string $user; private string $pass; private int $timeout; private bool $verify;
  public string $error = '';

  public function __construct(array $c) {
    $this->host = (string)($c['host'] ?? '');
    $this->port = (int)($c['puerto'] ?? 465);
    $this->sec = strtolower((string)($c['seguridad'] ?? 'ssl'));
    $this->user = (string)($c['usuario'] ?? '');
    $this->pass = (string)($c['clave'] ?? '');
    $this->timeout = (int)($c['timeout'] ?? 15);
    $this->verify = (bool)($c['verificar_certificado'] ?? true);
  }

  public function configured(): bool { return $this->host !== '' && $this->user !== '' && $this->pass !== ''; }

  /** Envía un mensaje ya montado (cabeceras + cuerpo MIME). */
  public function send(string $from, array $to, string $message): bool {
    try {
      $this->connect();
      $this->expect([220], 'saludo');
      $helo = $this->heloName();
      $this->cmd('EHLO ' . $helo, [250], 'EHLO');
      if ($this->sec === 'tls') {
        $this->cmd('STARTTLS', [220], 'STARTTLS');
        $method = STREAM_CRYPTO_METHOD_TLS_CLIENT;
        if (defined('STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT')) $method |= STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT;
        if (defined('STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT')) $method |= STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT;
        if (!@stream_socket_enable_crypto($this->sock, true, $method)) throw new RuntimeException('no se pudo activar TLS (STARTTLS)');
        $this->cmd('EHLO ' . $helo, [250], 'EHLO tras STARTTLS');
      }
      $this->cmd('AUTH LOGIN', [334], 'AUTH LOGIN');
      $this->cmd(base64_encode($this->user), [334], 'AUTH usuario');
      $this->cmd(base64_encode($this->pass), [235], 'AUTH contraseña', true);
      $this->cmd('MAIL FROM:<' . $from . '>', [250], 'MAIL FROM');
      foreach ($to as $rcpt) $this->cmd('RCPT TO:<' . $rcpt . '>', [250, 251], 'RCPT TO');
      $this->cmd('DATA', [354], 'DATA');
      $data = preg_replace('/^\./m', '..', str_replace(["\r\n", "\r"], ["\n", "\n"], $message));
      $data = str_replace("\n", "\r\n", $data);
      $this->write($data . "\r\n.\r\n");
      $this->expect([250], 'fin de DATA');
      $this->cmd('QUIT', [221, 250], 'QUIT');
      $this->close();
      return true;
    } catch (Throwable $e) {
      $this->error = $e->getMessage();
      $this->close();
      return false;
    }
  }

  private function heloName(): string {
    $n = $_SERVER['SERVER_NAME'] ?? '';
    return preg_match('/^[a-z0-9.-]+$/i', $n) ? $n : 'localhost';
  }

  private function connect(): void {
    $scheme = $this->sec === 'ssl' ? 'ssl://' : 'tcp://';
    $ctx = stream_context_create(['ssl' => [
      'verify_peer' => $this->verify, 'verify_peer_name' => $this->verify, 'allow_self_signed' => !$this->verify,
      'SNI_enabled' => true, 'peer_name' => $this->host,
    ]]);
    $errno = 0; $errstr = '';
    $s = @stream_socket_client($scheme . $this->host . ':' . $this->port, $errno, $errstr, $this->timeout, STREAM_CLIENT_CONNECT, $ctx);
    if (!$s) throw new RuntimeException('error de conexión con ' . $this->host . ':' . $this->port . ' (' . ($errstr ?: 'sin respuesta') . ' ' . $errno . ')');
    stream_set_timeout($s, $this->timeout);
    $this->sock = $s;
  }

  private function write(string $s): void {
    $len = strlen($s); $off = 0;
    while ($off < $len) {
      $w = @fwrite($this->sock, substr($s, $off, 8192));
      if ($w === false || $w === 0) throw new RuntimeException('la conexión se cortó al escribir');
      $off += $w;
    }
  }

  private function read(): array {
    $lines = '';
    while (($line = fgets($this->sock, 1024)) !== false) {
      $lines .= $line;
      if (strlen($line) < 4 || $line[3] === ' ') break;
    }
    $meta = stream_get_meta_data($this->sock);
    if (!empty($meta['timed_out'])) throw new RuntimeException('tiempo de espera agotado');
    $code = (int)substr($lines, 0, 3);
    return [$code, trim($lines)];
  }

  private function expect(array $ok, string $step): string {
    [$code, $text] = $this->read();
    if (!in_array($code, $ok, true)) throw new RuntimeException($step . ': ' . ($text !== '' ? $text : 'sin respuesta'));
    return $text;
  }

  private function cmd(string $line, array $ok, string $step, bool $secret = false): string {
    $this->write($line . "\r\n");
    return $this->expect($ok, $step);
  }

  private function close(): void {
    if (is_resource($this->sock)) @fclose($this->sock);
    $this->sock = null;
  }
}

/** Alternativa con mail() de PHP. $headers sin To ni Subject. */
function notra_php_mail(array $to, string $subject, string $headers, string $body, string $from): bool {
  $params = filter_var($from, FILTER_VALIDATE_EMAIL) ? '-f' . $from : '';
  return @mail(implode(', ', $to), $subject, $body, $headers, $params);
}
