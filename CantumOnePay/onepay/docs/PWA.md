# Fondasi PWA (Progressive Web App) — Cantum OnePay

Cantum OnePay dapat di-install langsung dari browser tablet/HP kasir maupun staf dapur sebagai aplikasi standalone (**Add to Home Screen / Install App**) tanpa Play Store atau App Store, sekaligus tetap patuh pada aturan keamanan CSP (`KEAMANAN.md`).

---

## 1. Komponen PWA yang Sudah Terpasang

| Berkas / Route | Fungsi |
|---|---|
| `GET /manifest.webmanifest` (`PwaManifestController`) | Manifest dinamis per instalasi resto (otomatis memakai `Brand::name`, `tagline`, dan `accent()`), `display: "standalone"`, `start_url: "/staff"`, plus shortcut *Denah meja* & *Dapur dan bar*. |
| `public/assets/pwa-icon.svg` & `pwa-icon-maskable.svg` | Ikon aplikasi standar & maskable (SVG ringan). |
| `public/sw.js` | Service Worker dengan kebijakan caching ketat khusus operasional F&B. |
| `public/offline.html` | Halaman fallback ramah saat perangkat benar-benar kehilangan koneksi (tanpa inline JS handler). |
| `public/assets/ui.js` | Pendaftaran Service Worker otomatis saat halaman selesai dimuat + notifikasi toast saat koneksi putus/tersambung kembali. |
| `resources/views/partials/head-assets.blade.php` | `<link rel="manifest">`, `<link rel="icon">`, dan meta iOS web-app. |
| `app/Http/Middleware/SecurityHeaders.php` | Menambahkan direktif CSP `worker-src 'self'` dan `manifest-src 'self'`. |

---

## 2. Kebijakan Caching Service Worker (Penting untuk F&B!)

| Jenis Request | Strategi | Alasan |
|---|---|---|
| `/assets/*` (CSS, JS, ikon) | **Stale-While-Revalidate** (`onepay-static-v1`) | Layar kasir & dapur terbuka cepat di tablet. |
| Navigasi HTML (`mode === 'navigate'`) | **Network-First** → fallback `/offline.html` | Data pesanan & status selalu segar dari server; jika jaringan mati tidak tampil halaman galat browser. |
| `/staff/api/*`, `/api/*`, `/kasera-webhook`, `/order`, `/promo/*`, `/pay/*`, `/staff/login`, `/staff/logout`, `/staff/branch/*` | **Network-Only (TIDAK PERNAH di-cache)** | Mencegah data pesanan basi, status pembayaran palsu, atau kebocoran sesi antar akun staf. |
| Semua `POST` / `PUT` / `PATCH` / `DELETE` | **Network-Only** | Mutasi transaksi selalu langsung ke server (anti double-submit ditangani lewat `Idempotency-Key` di `/staff/api/pos/orders`). |

---

## 3. Cara Install di Tablet Kasir / HP Staf

Syarat browser agar tombol **Install** muncul: akses melalui **HTTPS** (di produksi/VPS/Hostinger) atau `localhost` / `127.0.0.1` saat pengembangan lokal.

1. **Android / Chrome / Edge (Tablet Kasir / Desktop)**:
   - Buka `https://<domain-resto>/staff` → login → klik ikon **Install App** di address bar (atau menu `⋮` → *Install app*).
2. **iPad / iPhone (Safari)**:
   - Buka `https://<domain-resto>/staff` → tombol **Share** → **Add to Home Screen**.

---

## 4. Memperbarui Cache Saat Rilis Baru

Jika ada perubahan besar pada aset statis, cukup naikkan konstanta `CACHE_NAME` di `public/sw.js` (mis. `onepay-static-v2`). Event `activate` otomatis membersihkan cache versi lama.

---

## 5. Pengujian

```bash
php artisan test tests/Feature/PwaTest.php tests/Feature/SecurityTest.php
```
