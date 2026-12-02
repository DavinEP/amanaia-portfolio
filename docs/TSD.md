# TSD — Technical Specification Document

**Proyek:** Amanaia Portfolio  
**Folder:** `C:\Users\davin.ega\OpenBot\Shared\gde-portfolio`  
**Acuan:** `docs/PRD.md` v0.3, `docs/FSD.md` v0.3, `docs/DESIGN.md` v0.2 (Amanaia Clear, disetujui)  
**Penulis:** Software Engineer (pilihan stack sendiri; D2 belum dikunci pengguna)  
**Tanggal:** 2 Desember 2026  

Status: **implementasi v1 lokal**. Bukan kontrak produksi. Bukan rilis.

---

## 1. Pilihan arsitektur (Software Engineer)

Aplikasi **monolit TypeScript** satu proses:

| Lapisan | Pilihan | Alasan |
| --- | --- | --- |
| Runtime | Node.js ≥ 22.13 | `node:sqlite` bawaan, tanpa native addon |
| HTTP | Hono + `@hono/node-server` | Ringan, JSX server, `app.request` untuk tes |
| DB | SQLite file lokal | DB lokal, migrasi SQL, tanpa layanan berbayar |
| Hash sandi | bcryptjs (pure JS) | Tidak butuh compiler C++ |
| Sesi | Baris `session` + cookie HttpOnly | Logout invalidasi segera |
| Media | Folder lokal `UPLOAD_DIR` | Bukan object storage |
| UI | HTML server-render + `public/styles.css` token Amanaia Clear | Mengikuti DESIGN.md v0.2, bukan palet krem |

Bukan Next.js/Prisma: Node sistem di mesin ini v10, Next menambah native binary. Stack ini bisa diverifikasi lokal dengan Node 22 portable.

---

## 2. Struktur folder

```
gde-portfolio/
  docs/                 spek + mockup (sudah ada)
  src/
    server.ts           proses HTTP
    app.ts              app Hono + header keamanan
    env.ts              baca .env (tanpa secret default)
    db/                 skema, migrate, seed
    lib/                validasi, sanitasi, media, cookie
    services/           auth, karya, media, situs, audit
    routes/             publik, CMS HTML, JSON API
    views/              JSX halaman
  public/               styles.css, nav.js, favicon.svg
  tests/                unit + integrasi HTTP
  data/                 sqlite + unggahan (gitignored)
  .env.example
```

Pemisahan: **routes** (HTTP) → **services** (aturan bisnis + transaksi) → **db** (SQL parameterized).

---

## 3. Skema database

File logis: `src/db/schema.ts` / `src/db/schema.sql`.

| Tabel | Fungsi |
| --- | --- |
| `admin_account` | satu admin; `password_hash` bcrypt |
| `session` | id opaq, csrf, idle 8 jam, absolut 24 jam |
| `site_content` | satu baris `id=1` |
| `portfolio_item` | karya; `slug` UNIQUE (NULL diizinkan untuk draf tanpa slug) |
| `media_asset` | gambar; milik karya atau situs |
| `audit_event` | log aksi |
| `login_attempt` | rate limit 10 gagal / 10 menit / identitas+IP |
| `idempotency_key` | POST buat karya JSON |

Waktu disimpan ISO UTC. Tampil CMS/detail: `Asia/Jakarta`.

Migrasi v1: `CREATE TABLE IF NOT EXISTS` (idempotent). Belum ada data produksi. Rollback: hapus file DB (hanya lingkungan kosong).

**D5 slug berubah:** v1 URL lama = 404 identik (bukan 301).

**D6 unggulan:** tolak simpan jika `published` + `featured` > 6.

**D11 media:** hapus berkas jika tidak dirujuk karya/situs lain.

---

## 4. Kontrak API

Error JSON:

```json
{ "error": { "code": "VALIDATION|AUTH|SESSION|CSRF|NOT_FOUND|MEDIA|RATE_LIMIT", "message": "...", "fields": { "slug": "..." } } }
```

Kode HTTP: 200, 201, 400, 401, 404, 422, 429, 500. Pesan tanpa stack/SQL.

### Publik (tanpa sesi)

| Metode | Path | Hasil |
| --- | --- | --- |
| GET | `/` `/tentang` `/karya` `/karya/:slug` `/kontak` | HTML |
| GET | `/karya/:slug` draf atau tidak ada | **404 identik** |
| GET | `/media/:id` | file jika terbit/situs; selain itu 404 |
| GET | `/healthz` | `{ "ok": true }` |
| GET | `/api/public/karya?kategori=` | daftar terbit |
| GET | `/api/public/karya/:slug` | item atau 404 |
| GET | `/api/public/situs` | SiteContent |

Filter kategori juga query `?kategori=business-analysis\|software\|lainnya`.

### Auth

| Metode | Path | Body | Hasil |
| --- | --- | --- | --- |
| POST | `/api/login` | `{ loginId, password }` | `{ ok, csrfToken }` + cookie `amanaia_session` |
| POST | `/api/logout` | — | hapus cookie |
| POST | `/admin/login` | form | redirect `/admin` |
| POST | `/admin/logout` | form csrf | redirect login |

Cookie: `HttpOnly; SameSite=Lax; Path=/`; `Secure` jika `SESSION_SECURE=true`.

Mutasi JSON: header `X-CSRF-Token` + Origin sama host. Form HTML: field `csrf`.

POST `/api/admin/karya` boleh `Idempotency-Key`.

### CMS (sesi admin)

| Metode | Path | Ket |
| --- | --- | --- |
| GET | `/admin` `/admin/karya` `/admin/karya/baru` `/admin/karya/:id` `/admin/situs` `/admin/audit` | HTML |
| POST | `/admin/karya` `/admin/karya/:id` `/admin/karya/:id/hapus` `/admin/situs` | form + unggah |
| GET | `/api/admin/karya` `/api/admin/audit` | JSON |
| POST | `/api/admin/karya` | buat |
| PATCH | `/api/admin/karya/:id` | ubah (termasuk unpublish = status draft) |
| DELETE | `/api/admin/karya/:id` | hapus + media |
| POST | `/api/admin/media` | multipart `file`, `ownerItemId`, `slot=cover\|gallery\|og\|about` |
| PATCH | `/api/admin/situs` | JSON SiteContent |

Tanpa sesi: HTML CMS → redirect login; JSON → 401. Draf tidak ada di respons publik.

---

## 5. Nama environment (tanpa nilai secret)

| Nama | Wajib | Fungsi |
| --- | --- | --- |
| `PORT` | tidak | default `3000` |
| `DATABASE_PATH` | tidak | default `./data/amanaia.db` |
| `UPLOAD_DIR` | tidak | default `./data/uploads` |
| `SESSION_SECRET` | ya (≥16) saat `npm start` | cadangan tanda tangan; sesi v1 = id DB |
| `SESSION_SECURE` | tidak | `true` di HTTPS |
| `ADMIN_LOGIN_ID` | ya saat seed pertama | email admin |
| `ADMIN_PASSWORD` | ya saat seed pertama | hanya untuk hash awal; tidak disimpan polos |
| `ADMIN_DISPLAY_NAME` | tidak | default `Amanaia` |

Salin `.env.example` → `.env`. Jangan commit `.env`.

---

## 6. Keamanan (baseline, bukan Lulus Keamanan)

- HTTP v1 lokal bind `127.0.0.1` (bukan `::` / `0.0.0.0`). Log memakai `info.address` aktual.
- Rate limit login memakai IP socket (`remoteAddress`), bukan `X-Forwarded-For`.
- Mutasi wajib `Origin` atau `Referer` host sama; keduanya absen = tolak. CSRF `timingSafeEqual` (SHA-256).
- Login: `bcrypt.compare` ke hash dummy jika akun tidak ada.
- Sanitasi teks kaya lewat `sanitize-html` allowlist; tidak memotong HTML di tengah tag.
- Magic-byte JPEG/PNG/WebP; max 5 MB; sisi max 8000 px; bukan SVG. Path media harus di dalam `UPLOAD_DIR`.
- Header: CSP (`object-src 'none'`), nosniff, frame deny; HSTS hanya jika `SESSION_SECURE=true`.
- Body HTTP max 6 MB. File statis hanya `/styles.css` `/nav.js` `/favicon.svg` (bukan `serveStatic` di `/`).

Security Engineer mengaudit setelah handoff ini.

---

## 7. Menjalankan lokal

Butuh Node.js **≥ 22.13** (`node:sqlite`).

```powershell
cd C:\Users\davin.ega\OpenBot\Shared\gde-portfolio
copy .env.example .env
# isi SESSION_SECRET, ADMIN_LOGIN_ID, ADMIN_PASSWORD di .env (jangan bagikan)
npm install
npx tsx src/db/migrate.ts
npx tsx src/db/seed.ts
npm run typecheck
npm run lint
npm test
npm run build
npm run dev
```

Buka [http://127.0.0.1:3000](http://127.0.0.1:3000) dan [http://127.0.0.1:3000/admin/login](http://127.0.0.1:3000/admin/login).

Seed hanya membuat admin jika tabel akun kosong. Tidak menimpa sandi yang sudah ada.

---

## 8. Keputusan teknis tertutup di TSD

| Topik | Keputusan v1 |
| --- | --- |
| Hero h1 | `tagline` jika ada, else `ownerName`; kicker = `roleHeadline` |
| Slug berubah | 404 |
| Unggulan ke-7 | tolak |
| Pratinjau draf | hanya CMS |
| Kontak | tautan kanal, bukan form email |

---

## 9. Yang belum diuji di TSD ini

Lihat laporan handoff: brute force penuh 10×, pembaca layar, foto produksi Amanaia, HTTPS produksi, backup DevOps.
