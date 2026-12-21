<?php
/* =====================================================================
   NOTRA · Plantilla del correo (HTML en tablas con estilos en línea +
   versión en texto plano). El emblema va incrustado por CID.
   Archivo interno (bloqueado al público).
   ===================================================================== */
declare(strict_types=1);

if (!defined('NOTRA_API')) { http_response_code(403); exit; }

function notra_mail_html(array $d, string $cid, string $dominio, string $fecha): string {
  $e = function ($s) { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); };
  $font = "font-family:Arial,Helvetica,sans-serif;";
  $row = function (string $label, string $value) use ($font): string {
    return '<tr><td style="' . $font . 'padding:9px 0;width:150px;vertical-align:top;font-size:14px;color:#50545C;border-bottom:1px solid #E1E5EB;">' . $label . '</td>'
      . '<td style="' . $font . 'padding:9px 0;vertical-align:top;font-size:15px;color:#2F2F37;border-bottom:1px solid #E1E5EB;">' . $value . '</td></tr>';
  };
  $tel = $d['telefono'] !== ''
    ? '<a href="tel:' . $e(preg_replace('/[^\d+]/', '', $d['telefono'])) . '" style="color:#4E6476;text-decoration:none;">' . $e($d['telefono']) . '</a>'
    : '<span style="color:#50545C;">No indicado</span>';
  $msg = nl2br($e($d['mensaje']), false);

  return '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
    . '<meta name="color-scheme" content="light"><title>Nuevo mensaje de contacto</title></head>'
    . '<body style="margin:0;padding:0;background:#E8EBF0;">'
    . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#E8EBF0;"><tr><td align="center" style="padding:24px 12px;">'
    . '<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#FFFFFF;border-radius:12px;overflow:hidden;">'
    // cabecera oscura con emblema + nombre
    . '<tr><td style="background:#2F2F37;padding:22px 28px;">'
    . '<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>'
    . '<td style="vertical-align:middle;"><img src="cid:' . $e($cid) . '" width="32" height="33" alt="Notradi" style="display:block;border:0;outline:none;"></td>'
    . '<td style="' . $font . 'vertical-align:middle;padding-left:12px;font-size:21px;font-weight:bold;color:#E8EBF0;letter-spacing:.4px;">Notradi</td>'
    . '</tr></table></td></tr>'
    // barra de acento de 4 px
    . '<tr><td style="height:4px;line-height:4px;font-size:0;background:#7C93A5;">&nbsp;</td></tr>'
    . '<tr><td style="' . $font . 'padding:30px 28px 6px;">'
    . '<h1 style="' . $font . 'margin:0 0 6px;font-size:23px;line-height:1.25;color:#2F2F37;">Nuevo mensaje de contacto</h1>'
    . '<p style="' . $font . 'margin:0;font-size:14px;color:#50545C;">Recibido desde el formulario de ' . $e($dominio) . ' el ' . $e($fecha) . '.</p></td></tr>'
    // datos de contacto
    . '<tr><td style="padding:22px 28px 4px;">'
    . '<h2 style="' . $font . 'margin:0 0 6px;font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#4E6476;">Datos de contacto</h2>'
    . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">'
    . $row('Nombre', $e($d['nombre']))
    . $row('Empresa', $e($d['empresa']))
    . $row('Correo', '<a href="mailto:' . $e($d['email']) . '" style="color:#4E6476;text-decoration:none;">' . $e($d['email']) . '</a>')
    . $row('Teléfono', $tel)
    . '</table></td></tr>'
    // mensaje
    . '<tr><td style="padding:22px 28px 28px;">'
    . '<h2 style="' . $font . 'margin:0 0 10px;font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#4E6476;">Mensaje</h2>'
    . '<div style="' . $font . 'background:#E8EBF0;border:1px solid #D9DEE5;border-radius:10px;padding:16px 18px;font-size:15px;line-height:1.6;color:#2F2F37;">' . $msg . '</div>'
    . '<p style="' . $font . 'margin:16px 0 0;font-size:13px;color:#50545C;">Responde a este correo para contestar directamente a ' . $e($d['nombre']) . '.</p>'
    . '</td></tr>'
    // pie
    . '<tr><td style="' . $font . 'padding:16px 28px;background:#F8FAFB;border-top:1px solid #D9DEE5;font-size:12px;color:#50545C;">' . $e($dominio) . ' · Formulario de contacto</td></tr>'
    . '</table></td></tr></table></body></html>';
}

function notra_mail_text(array $d, string $dominio, string $fecha): string {
  return "NUEVO MENSAJE DE CONTACTO\n"
    . "Recibido desde el formulario de {$dominio} el {$fecha}.\n\n"
    . "DATOS DE CONTACTO\n"
    . "Nombre:   {$d['nombre']}\n"
    . "Empresa:  {$d['empresa']}\n"
    . "Correo:   {$d['email']}\n"
    . "Teléfono: " . ($d['telefono'] !== '' ? $d['telefono'] : 'No indicado') . "\n\n"
    . "MENSAJE\n{$d['mensaje']}\n\n"
    . "Responde a este correo para contestar directamente a {$d['nombre']}.\n"
    . "--\n{$dominio} · Formulario de contacto\n";
}
