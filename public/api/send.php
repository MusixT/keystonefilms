<?php
/**
 * Dental Haring — form handler for the contact and booking forms.
 * Works on any PHP host (SiteGround included). Set TO_EMAIL below.
 * For best deliverability on SiteGround, create the mailbox below in Site Tools > Email
 * and use it as FROM_EMAIL (same domain as the site).
 */
const TO_EMAIL   = 'info@dentalharing.com';
const FROM_EMAIL = 'web@dentalharing.com';
const MIN_SECONDS = 3;          // forms submitted faster than this are treated as bots

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

function out(bool $ok, string $msg = '', int $code = 200): void {
    http_response_code($code);
    echo json_encode(['ok' => $ok, 'message' => $msg], JSON_UNESCAPED_UNICODE);
    exit;
}
function field(string $k, int $max = 256): string {
    $v = isset($_POST[$k]) ? trim((string) $_POST[$k]) : '';
    $v = str_replace(["\r", "\0"], '', $v);
    if ($k !== 'poruka') $v = str_replace("\n", ' ', $v); // single-line fields: no header injection
    return mb_substr($v, 0, $max);
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') out(false, 'Method not allowed', 405);

// Same-site only
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$host = $_SERVER['HTTP_HOST'] ?? '';
if ($origin !== '' && parse_url($origin, PHP_URL_HOST) !== $host) out(false, 'Forbidden', 403);

// Bots: honeypot filled or submitted too fast -> pretend success, send nothing
$ts = (int) field('ts', 20);
if (field('website') !== '' || ($ts > 0 && (microtime(true) * 1000 - $ts) < MIN_SECONDS * 1000)) out(true);

// Simple rate limit: 5 submissions per 10 minutes per IP
$ip = $_SERVER['REMOTE_ADDR'] ?? '0';
$bucket = sys_get_temp_dir() . '/dh_rl_' . md5($ip);
$hits = array_filter(is_file($bucket) ? (array) json_decode((string) file_get_contents($bucket), true) : [], fn($t) => $t > time() - 600);
if (count($hits) >= 5) out(false, 'Previše upita. Pokušajte ponovo kasnije.', 429);
$hits[] = time();
@file_put_contents($bucket, json_encode(array_values($hits)));

$form    = field('form', 20) === 'termin' ? 'termin' : 'kontakt';
$name    = field('ime');
$email   = field('email');
$phone   = field('telefon', 40);
$message = field('poruka', 5000);
$consent = field('privola', 5) === 'da';

if ($name === '' || strlen(preg_replace('/\D/', '', $phone)) < 6 || !filter_var($email, FILTER_VALIDATE_EMAIL) || !$consent) out(false, 'Neispravni podaci.', 422);
if ($form === 'kontakt' && $message === '') out(false, 'Neispravni podaci.', 422);

$lines = [
    'Ime i prezime: ' . $name,
    'E-mail: ' . ($email !== '' ? $email : '-'),
    'Telefon: ' . $phone,
];
if ($form === 'termin') {
    $lines[] = 'Tip pacijenta: ' . field('tip-pacijenta', 60);
    $lines[] = 'Tip pregleda: ' . field('tip-pregleda', 60);
    $lines[] = 'Željeni termin: ' . field('termin', 60);
}
$lines[] = '';
$lines[] = 'Poruka:';
$lines[] = $message !== '' ? $message : '-';
$lines[] = '';
$lines[] = '— Poslano s dentalharing.com (' . date('d.m.Y. H:i') . ')';

$subject = ($form === 'termin' ? 'Novi upit za termin: ' : 'Novi upit s weba: ') . $name;
$headers = [
    'From: Dental Haring web <' . FROM_EMAIL . '>',
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
];

if ($email !== '') $headers[] = 'Reply-To: ' . str_replace(['"', '<', '>'], '', $name) . ' <' . $email . '>';
$ok = mail(TO_EMAIL, '=?UTF-8?B?' . base64_encode($subject) . '?=', implode("\n", $lines), implode("\r\n", $headers), '-f' . FROM_EMAIL);
$ok ? out(true) : out(false, 'Slanje nije uspjelo.', 500);
