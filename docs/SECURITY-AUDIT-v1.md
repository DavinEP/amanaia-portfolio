# Audit keamanan — Amanaia Portfolio v1 lokal

**Keputusan: Wajib Perbaikan**  
**Auditor:** Security Engineer  
**Tanggal:** 2 Desember 2026 (WIB)  
**Folder:** `C:\Users\davin.ega\OpenBot\Shared\gde-portfolio`  
**Acuan:** `docs/PRD.md`, `docs/FSD.md`, `docs/TSD.md`, `docs/DESIGN.md`  
**Kode fitur:** tidak diubah.

Syarat **Lulus Keamanan:** nol Critical, nol High. Ada 1 High → **Wajib Perbaikan**.

Tidak ada deploy/produksi. Tidak ada uji ke target di luar folder proyek. Nilai secret tidak dikutip.

---

## Temuan

### [High]

**H1 — Proses HTTP terikat semua antarmuka; rate limit login bisa dielak lewat `X-Forwarded-For`**  
- Lokasi: `src/server.ts:10-11`; `src/lib/http.ts:34-36`; `src/services/auth.ts:33-38`, `60-67`  
- OWASP A05 Misconfiguration / A07 Auth Failures; CWE-605, CWE-348, CWE-307  
- Fakta: `serve({ fetch, port })` tanpa `hostname`. Log menulis `127.0.0.1`, tetapi `Get-NetTCPConnection` pada port 3000: **Listen `::`**. `clientIp` memakai octet pertama `X-Forwarded-For` tanpa proxy terpercaya. Rate limit 10 gagal / 10 menit / (login_id + ip). Cookie `Secure` off (`SESSION_SECURE` default false).  
- Dampak: CMS/login terpapar LAN (bukan loopback). Pelaku di jaringan yang sama dapat brute-force sandi admin dengan memutar header IP.  
- Perbaikan: `serve({ ..., hostname: "127.0.0.1" })` untuk v1 lokal. Rate limit memakai `c.env.incoming.socket.remoteAddress` (atau daftar proxy terpercaya jika nanti ada reverse proxy). Jangan percaya `X-Forwarded-For` dari klien.

### [Medium]

**M1 — CSRF: `Origin` absen dianggap same-origin**  
- `src/lib/http.ts:38-40`; dipakai `src/routes/api.ts:33-35`, `src/routes/admin.tsx:25-26`  
- OWASP A01; CWE-352  
- Dampak: klien/alat tanpa `Origin` lolos cek origin. Cookie `SameSite=Lax` menahan POST silang situs di browser modern.  
- Perbaikan: mutasi wajib `Origin` atau `Referer` yang host-nya sama; tolak jika keduanya absen.

**M2 — Login tanpa dummy hash jika akun tidak ada**  
- `src/services/auth.ts:68-74`  
- OWASP A07; CWE-203, CWE-208  
- Dampak: waktu respons membedakan email admin vs bukan (satu akun).  
- Perbaikan: selalu `bcrypt.compare` ke hash dummy konstan jika baris admin tidak ketemu.

**M3 — Sanitizer HTML kustom + `dangerouslySetInnerHTML`**  
- `src/lib/sanitize.ts`; render `src/views/public.tsx:57`, `121`, `252`  
- OWASP A03 XSS; CWE-79  
- Dampak: input hanya admin; parser regex rawan mXSS jika ada bypass. Tes unit membuang `script` / `javascript:` / `on*`.  
- Perbaikan: library allowlist terawat, atau Markdown ketat; jangan potong HTML di tengah tag (`slice` di `sanitize.ts:158`).

**M4 — `npm audit`: 1 moderate `@hono/node-server@1.19.19`**  
- GHSA-rmxm-3fg6-px4f — `serveStatic` decode path ganda, bypass middleware pada path statis  
- OWASP A06; CWE-22 / CWE-706  
- Dipasang hanya pada `/styles.css`, `/nav.js`, `/favicon.svg` (`src/app.tsx:43-45`), bukan di belakang auth. Residual path traversal tetap ada.  
- Perbaikan: `npm audit fix` ke rilis di luar rentang 1.19.10–2.1.2; tetap jangan `serveStatic` pada `/`.

**M5 — `mediaFilePath` join nama dari DB tanpa cek prefix**  
- `src/services/media.ts:147-149`, `98-100`  
- CWE-22  
- Dampak: `stored_name` v1 diisi UUID+ekstensi server; jika DB diubah, bisa baca berkas di luar `UPLOAD_DIR`.  
- Perbaikan: `path.resolve` lalu pastikan hasilnya di dalam `path.resolve(uploadDir)`.

### [Low]

**L1 — Tidak ada `Strict-Transport-Security`** — `src/app.tsx:11-18`. Wajar di HTTP lokal. Pasang saat HTTPS. FSD 9.3.  
**L2 — Banding CSRF `===` bukan `timingSafeEqual`** — `src/routes/api.ts:35`, `src/routes/admin.tsx:26`.  
**L3 — CSP `style-src 'unsafe-inline'` + font Google** — `src/app.tsx:16-17`.  
**L4 — Logout tanpa cek CSRF** — `src/routes/admin.tsx:50-54`, `src/routes/api.ts:50-54`. TSD menyebut form csrf; `SameSite=Lax` menahan POST silang situs.  
**L5 — `SESSION_SECRET` wajib tetapi tidak dipakai tanda tangan** — `src/env.ts:30`, `39-42`. Sesi = id opaq di DB (sesuai TSD).  
**L6 — Tidak ada batas ukuran body HTTP** selain 5 MB pada magic-byte gambar.  
**L7 — Repo git belum ada** di folder proyek; `.gitignore` memuat `.env` dan `data/`. Riwayat commit tidak bisa dicek.

---

## Yang lulus (cek)

| Cek | Hasil |
| --- | --- |
| Authz mutasi CMS/API | `requireAdmin` + CSRF pada POST/PATCH/DELETE karya, media, situs |
| Tamu GET `/admin` | 302 `Location: /admin/login` |
| Draf publik | `GET /karya/contoh-draf` dan slug absen: **404 identik**, body sama, teks “Halaman tidak ditemukan” |
| SQL | parameterized `?` |
| Hash sandi | bcryptjs cost 12; seed hash, bukan polos di DB |
| Pesan login gagal | generik; tes `tests/items-auth.test.ts` |
| Cookie | `HttpOnly; SameSite=Lax; Path=/`; `Secure` jika `SESSION_SECURE=true` |
| Unggah | magic JPEG/PNG/WebP, 5 MB, bukan SVG; disaji `/media/:id` + nosniff, bukan static dir |
| Media draf | `publicMediaAllowed` false tanpa sesi |
| Secret di `src/` | tidak ada nilai credential; env: `PORT` `DATABASE_PATH` `UPLOAD_DIR` `SESSION_SECRET` `SESSION_SECURE` `ADMIN_LOGIN_ID` `ADMIN_PASSWORD` `ADMIN_DISPLAY_NAME` |
| `.env` | ada lokal; **kunci saja** di atas; `.gitignore` baris `.env`; `.env.example` placeholder |
| Header hidup | CSP, nosniff, DENY, Referrer-Policy, Permissions-Policy. **Tidak** HSTS, **tidak** CORS `*` |
| Container | tidak ada Dockerfile (N/A v1 lokal) |
| Dependensi | 1 moderate (M4); bukan critical/high CVE |
| `/healthz` | `{"ok":true}` di `127.0.0.1:3000` |

STRIDE singkat: Spoofing (H1/M2), Tampering (unggah/SQL tertutup), Repudiation (audit ada), Info disclosure (draf 404 OK; bind H1), DoS (rate limit lemah H1), EoP (satu admin, tidak ada eskalasi horizontal).

---

## Perbaikan wajib sebelum tanda tangan ulang

1. Bind `127.0.0.1` (bukan `::` / `0.0.0.0`).  
2. Rate limit dari socket remote address, bukan `X-Forwarded-For` mentah.

Setelah itu panggil Security Engineer untuk re-test. M1–M5 boleh menyertai putaran yang sama.

Tidak dicek: riwayat git, firewall OS, brute-force hidup, HTTPS produksi, backup DB.
