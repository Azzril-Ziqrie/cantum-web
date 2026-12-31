<?php
// Harapan pengunjung Mangana. Disimpan di data/wishes.php (baris pertama mencegah isinya terbuka lewat web).
const FILE = __DIR__ . '/data/wishes.php';
const KEY_HASH = '$2y$10$lvJ164NAvR4NsvB4qqDMN.rerXqDRB16RsPJ.xR2iYS6XDunVjRj2';
const MAX_WISHES = 2000;
const BLOCKED = '/\b(anjing|anjg|bangsat|bajingan|kontol|memek|ngentot|jancok|goblok|tolol|pepek|perek|lonte|fuck|shit|bitch)/iu';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function out(array $data, int $code = 200): void {
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}
function clean(string $s, int $max): string {
    $s = trim(preg_replace('/[\p{C}\s]+/u', ' ', $s) ?? '');
    preg_match('/^.{0,' . $max . '}/u', $s, $m);
    return trim($m[0] ?? '');
}
// baca-ubah-tulis dengan kunci file, supaya kiriman yang bersamaan tidak saling menimpa
function store(?callable $change = null): array {
    if (!is_dir(dirname(FILE))) @mkdir(dirname(FILE), 0775, true);
    $f = @fopen(FILE, 'c+');
    if (!$f) out(['error' => 'Storage is not writable.'], 500);
    flock($f, $change ? LOCK_EX : LOCK_SH);
    $raw = stream_get_contents($f);
    $db = json_decode(substr($raw, (int) strpos($raw, "\n") + 1), true) ?: ['seq' => 0, 'list' => []];
    if ($change) {
        $db = $change($db);
        ftruncate($f, 0);
        rewind($f);
        fwrite($f, "<?php exit; ?>\n" . json_encode($db, JSON_UNESCAPED_UNICODE));
    }
    flock($f, LOCK_UN);
    fclose($f);
    return $db;
}

// ====== anti-spam: pesan yang sama (atau nyaris sama) hanya tampil sekali ======
// huruf kecil, tanpa spasi/tanda baca, huruf berulang diringkas: "MAKIN  RAMEEEE!!" = "makinrame"
function fingerprint(string $s): string {
    $s = function_exists('mb_strtolower') ? mb_strtolower($s, 'UTF-8') : strtolower($s);
    $plain = preg_replace('/(.)\1+/u', '$1', preg_replace('/[^\p{L}\p{N}]+/u', '', $s) ?? '') ?? '';
    return $plain !== '' ? $plain : $s;   // pesan yang isinya emoji saja
}
function isSpam(string $name, string $text, array $earlier): bool {
    $t = fingerprint($text);
    $n = fingerprint($name);
    foreach ($earlier as [$n2, $t2]) {
        // kalimat pendek boleh sama kalau pengirimnya beda (mis. pilihan cepat "Stay healthy")
        if ($n !== $n2 && strlen($t) < 30) continue;
        if ($t === $t2) return true;
        if (strlen($t) >= 30) { similar_text($t, $t2, $percent); if ($percent >= 88) return true; }
    }
    return false;
}
function withoutSpam(array $list): array {
    $keep = $seen = [];
    foreach ($list as $w) {
        if (isSpam($w['name'], $w['text'], $seen)) continue;
        $seen[] = [fingerprint($w['name']), fingerprint($w['text'])];
        $keep[] = $w;
    }
    return $keep;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    // spam lama ikut tersembunyi dari layar; di halaman moderasi tetap terlihat
    out(['wishes' => array_slice(withoutSpam(store()['list']), -200)]);
}

$key = (string) ($_POST['key'] ?? '');
if ($key !== '') {   // moderator: hapus satu harapan
    if (!password_verify($key, KEY_HASH)) { sleep(1); out(['error' => 'Wrong key.'], 403); }
    $id = (int) ($_POST['delete'] ?? 0);
    $db = store($id ? function (array $db) use ($id) {
        $db['list'] = array_values(array_filter($db['list'], fn($w) => $w['id'] !== $id));
        return $db;
    } : null);
    out(['wishes' => $db['list']]);
}

$name = clean((string) ($_POST['name'] ?? ''), 24);
$text = clean((string) ($_POST['text'] ?? ''), 120);
if ($text === '') out(['error' => 'Please write your wish.'], 422);
if (preg_match(BLOCKED, "$name $text")) out(['error' => 'Please keep it polite.'], 422);
if (preg_match('~https?://|www\.|([\p{L}\p{N}])\1{14,}~iu', "$name $text")) out(['error' => 'No links or keyboard mashing, please.'], 422);
// jeda per perangkat (bukan per IP: semua tamu memakai wifi yang sama)
if (time() - (int) ($_COOKIE['wish_at'] ?? 0) < 20) out(['error' => 'Wait a moment before sending again.'], 429);

store(function (array $db) use ($name, $text) {
    if (count($db['list']) >= MAX_WISHES) out(['error' => 'The wish wall is full.'], 429);
    $earlier = array_map(fn($w) => [fingerprint($w['name']), fingerprint($w['text'])], $db['list']);
    if (isSpam($name, $text, $earlier)) out(['error' => 'That wish is already on the screen. Try writing your own!'], 409);
    $db['list'][] = ['id' => ++$db['seq'], 'name' => $name, 'text' => $text];
    return $db;
});
setcookie('wish_at', (string) time(), ['expires' => time() + 60, 'path' => '/', 'httponly' => true, 'samesite' => 'Lax']);
out(['ok' => true]);
