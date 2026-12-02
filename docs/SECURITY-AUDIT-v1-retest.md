# Re-test keamanan — Amanaia Portfolio v1 lokal (putaran 1/3)

**Keputusan: Lulus Keamanan**  
**Auditor:** Security Engineer  
**Tanggal:** 2 Desember 2026 (WIB)  
**Acuan sebelumnya:** `docs/SECURITY-AUDIT-v1.md`  
**Kode fitur:** tidak diubah pada re-test ini.

Syarat lulus: nol Critical, nol High. H1 dan M1–M5 tertutup pada cek kode + cek hidup. Sisa hanya Low.

---

## Status temuan lama

| ID | Status | Bukti |
| --- | --- | --- |
| H1 bind + XFF | **Tertutup** | `src/server.ts:10` `hostname: "127.0.0.1"`. `Get-NetTCPConnection` port 3000: Listen **127.0.0.1** (bukan `::`). `clientIp` dari `incoming.socket.remoteAddress`; komentus XFF di `src/lib/http.ts:41-46`. Hidup: 11 POST `/api/login` Origin sah, XFF `203.0.113.0`–`.10`, login_id uji (bukan admin): berakhir **429**. Tes `tests/security-fixes.test.ts` rotating XFF → 429. |
| M1 Origin/Referer | **Tertutup** | `sameOrigin` menolak absen Origin+Referer (`http.ts:56-67`). Hidup: tanpa Origin → 400 CSRF; Origin `http://evil.example` → 400; Referer `http://127.0.0.1:3000/admin/login` → 401 AUTH. Tes origin absen → 400. |
| M2 dummy bcrypt | **Tertutup** | `src/services/auth.ts:14`, `76` selalu `verifyPassword` ke hash dummy jika akun tidak ada. Pesan tetap generik. Tes unknown login id. |
| M3 sanitize-html | **Tertutup** | `src/lib/sanitize.ts` `sanitize-html` allowlist tag + `allowedSchemes: ["https"]`. Tes sanitizer 4 lulus. |
| M4 GHSA serveStatic | **Tertutup** | lockfile `@hono/node-server@2.1.11` (di luar 1.19.10–2.1.2). Tidak ada `serveStatic` di `src/`. File publik lewat allowlist path `src/app.tsx:23-37`. `npm audit`: 0 vulnerabilities. |
| M5 path media | **Tertutup** | `containedFile` `src/services/media.ts:20-29`; `mediaFilePath` null jika traversal. Tes traversal → null. Publik: `public.tsx:65-66` menolak path null. |

---

## Cek nyata (re-test)

- GET `/healthz` 200 `{"ok":true}`; header: CSP (+ `object-src 'none'`), nosniff, DENY, Referrer-Policy, Permissions-Policy. **Tidak** HSTS (lokal `SESSION_SECURE` bukan true — sesuai kode `app.tsx:55-57`).
- Tamu GET `/admin` → 302 `/admin/login`.
- `npm audit`: 0.
- Tes: `tests/security-fixes.test.ts` + `tests/sanitize.test.ts` — 9 lulus, 0 gagal.
- Secret scan `src/`: tidak ada nilai credential. `.env` kunci saja: `PORT` `DATABASE_PATH` `UPLOAD_DIR` `SESSION_SECRET` `SESSION_SECURE` `ADMIN_LOGIN_ID` `ADMIN_PASSWORD` `ADMIN_DISPLAY_NAME`. `.gitignore` memuat `.env`. Folder bukan git repo; riwayat commit tidak dicek.

---

## Sisa [Low] (tidak menahan lulus)

**L1** HSTS hanya jika `SESSION_SECURE=true` — `src/app.tsx:55-57`. Pasang saat HTTPS.  
**L2** CSP `style-src 'unsafe-inline'` + font Google — `src/app.tsx:19-20`.  
**L3** `SESSION_SECRET` wajib tetapi tidak dipakai tanda tangan sesi — `src/env.ts:30`, `39-42`. Sesi = id DB.  
**L4** JSON login rusak → 500 (bukan 400): `src/routes/api.ts:42` `c.req.json()` tanpa tangkap. CWE-755.  
**L5** Folder proyek belum git; riwayat secret tidak bisa diaudit.

Tidak ada Critical/High baru.

---

## Keputusan

**Lulus Keamanan** untuk implementasi v1 lokal. Bukan tanda tangan produksi/HTTPS/deploy.

Perbaikan wajib H1 sudah terverifikasi di proses yang sedang listen. M1–M5 terverifikasi. Low boleh dikerjakan nanti (DevOps HTTPS / HSTS saat rilis).
