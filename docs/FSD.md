# FSD — Functional Specification Document

**Proyek:** Amanaia Portfolio  
**Folder target:** `C:\Users\davin.ega\OpenBot\Shared\gde-portfolio`  
**Dokumen ini:** `C:\Users\davin.ega\OpenBot\Shared\gde-portfolio\docs\FSD.md`  
**Dokumen terkait:** `C:\Users\davin.ega\OpenBot\Shared\gde-portfolio\docs\PRD.md`  
**Bahasa:** Indonesia  
**Versi:** 0.3 — spek disetujui untuk lanjut desain (permintaan pengguna 2 Des 2026); pemilik: Amanaia, peran: business analyst  
**Pemilik spek:** Bisnis Analis (Engineering Squad)  
**Tanggal:** 2 Desember 2026  

Dokumen ini menspesifikasikan **perilaku fungsional**. Bukan desain visual final, bukan kode, bukan kontrak API yang sudah diputuskan. Pola URL, nama field, dan batas angka yang bertanda **asumsi** boleh diubah sebelum implementasi, asal AC di PRD tetap terpenuhi atau PRD diubah dulu.

---

## 1. Ringkasan fungsional

Sistem punya dua permukaan:

1. **Situs publik** — baca saja untuk `pengunjung`.
2. **CMS** — tulis untuk satu `admin`.

Sumber kebenaran konten: data yang disimpan sistem (karya, media, konten halaman, SEO). Pengunjung hanya membaca proyeksi **terbit**.

Tidak ada pembayaran, blog wajib, akun pengunjung, komentar, atau multi-tenant (PRD non-goals).

---

## 2. Entitas data (fungsional, bukan skema database)

Software Engineer merancang skema di TSD nanti. Di sini hanya field yang dibutuhkan spek.

### 2.1 AdminAccount

| Field | Tipe | Wajib | Aturan |
| --- | --- | --- | --- |
| `loginId` | teks | ya | Email **atau** username tunggal. **Asumsi:** format email. Unik. Panjang 3–254. |
| `passwordHash` | rahasia | ya | Tidak pernah tampil di UI, log, atau respons. Kebijakan kata sandi: lihat 2.1.1. |
| `displayName` | teks | ya | 1–80 karakter. Nama di CMS dan default nama publik jika SiteContent belum diisi. |
| `createdAt` | datetime UTC | ya | Sistem |
| `lastLoginAt` | datetime UTC | tidak | Sistem, diisi saat login sukses |

Hanya 1 baris akun. Tidak ada undangan, tidak ada peran lain. **Asumsi A1.**

#### 2.1.1 Kebijakan kata sandi — asumsi A16

- Panjang 12–128.
- Minimal 1 huruf dan 1 angka.
- Tidak boleh sama dengan `loginId`.
- Hash: algoritma modern (Argon2id/bcrypt/scrypt) — detail TSD/Security, bukan pilihan bisnis.
- Tidak ada persyaratan rotasi berkala di v1.

### 2.2 PortfolioItem

| Field | Tipe | Wajib draf | Wajib terbit | Aturan (**asumsi A16** kecuali status/judul) |
| --- | --- | --- | --- | --- |
| `id` | identitas internal | ya (sistem) | ya | Tidak diedit admin. Tidak wajib tampil di URL publik. |
| `title` | teks | ya | ya | 1–120 karakter, trim spasi ujung. Tidak kosong. |
| `slug` | teks URL | tidak | ya | 1–80; `[a-z0-9]+` dipisah `-`; unik di semua status; huruf kecil. |
| `summary` | teks | tidak | ya | 1–280; untuk kartu daftar dan fallback meta. |
| `description` | teks kaya terbatas | tidak | ya | 1–20.000 karakter teks; subset: paragraf, heading, list, tautan. **Bukan HTML bebas (A8).** |
| `category` | enum | tidak | ya jika S1 disetujui | `business-analysis` \| `software` \| `lainnya`. Default `lainnya`. |
| `status` | enum | ya | ya | `draft` \| `published`. Default `draft`. |
| `displayOrder` | integer | ya | ya | −9999 s/d 9999. Default 100. Lebih kecil = lebih atas. |
| `featured` | boolean | ya | ya | Default `false`. Maks. 6 item `published` + `featured` (D6: tolak). |
| `coverMediaId` | ref media | tidak | tidak | **Asumsi:** sampul tidak wajib terbit (karya bisa teks+tautan). |
| `galleryMediaIds` | daftar ref | tidak | tidak | 0–12, unik, tidak termasuk duplikat sampul wajib. |
| `links` | daftar tautan | tidak | tidak | 0–8 item. Lihat 2.3. |
| `metaTitle` | teks | tidak | tidak | 0–70. Kosong → fallback `title`. |
| `metaDescription` | teks | tidak | tidak | 0–160. Kosong → fallback `summary` lalu potongan `description` polos. |
| `ogImageMediaId` | ref media | tidak | tidak | Kosong → fallback sampul. |
| `publishedAt` | datetime UTC | tidak | sistem | Diisi pertama kali status jadi `published`. Tidak dihapus saat unpublish (**asumsi**). |
| `updatedAt` | datetime UTC | ya | ya | Sistem |
| `createdAt` | datetime UTC | ya | ya | Sistem |

### 2.3 Item tautan karya (`links[]`)

| Field | Tipe | Wajib | Aturan |
| --- | --- | --- | --- |
| `label` | teks | ya | 1–40. Contoh: Repo, Demo, Paper. |
| `url` | URL | ya | `https://` saja. Panjang ≤ 2048. Bukan `javascript:`. Tidak ada crawler hidup. |

### 2.4 MediaAsset

| Field | Tipe | Wajib | Aturan (**asumsi A16 / D13**) |
| --- | --- | --- | --- |
| `id` | identitas | ya | Sistem |
| `kind` | enum | ya | `image` saja di v1 |
| `originalFilename` | teks | ya | Nama asli, disanitasi tampilan; bukan path server |
| `contentType` | enum | ya | `image/jpeg`, `image/png`, `image/webp` |
| `byteSize` | integer | ya | 1 byte s/d 5.242.880 (5 MB) |
| `width` / `height` | integer | tidak | Jika terdeteksi; min sisi 1; max sisi 8000 px **asumsi** |
| `altText` | teks | tidak | 0–200. Kosong → fallback `title` karya saat render publik |
| `uploadedAt` | datetime UTC | ya | Sistem |
| `ownerItemId` | ref karya | tidak | **Asumsi D11:** media milik satu karya; hapus karya → hapus media yang hanya dirujuk karya itu |

Unggah: bukan SVG, bukan PDF, bukan video di v1. Ekstensi tidak menentukan jenis: server memeriksa tipe nyata (TSD). Direktori unggahan tidak mengeksekusi berkas.

### 2.5 SiteContent — asumsi A4 / S3

Satu dokumen pengaturan situs.

| Field | Tipe | Wajib | Aturan |
| --- | --- | --- | --- |
| `siteName` | teks | ya | 1–60. Default usulan: `Amanaia Portfolio` (boleh diubah admin). |
| `tagline` | teks | tidak | 0–160. Beranda. |
| `ownerName` | teks | ya | 1–80 |
| `roleHeadline` | teks | tidak | 0–120. Contoh isi: Business analyst — **contoh, bukan fakta.** |
| `homeIntro` | teks kaya terbatas | tidak | 0–4.000 |
| `aboutBody` | teks kaya terbatas | tidak | 0–20.000 |
| `aboutPhotoMediaId` | ref | tidak | Gambar profil |
| `skills` | daftar teks | tidak | 0–30 item, masing-masing 1–40 karakter |
| `cvUrl` | URL https | tidak | Could C5; boleh kosong |
| `contactEmail` | email | tidak | Format email, ≤ 254 |
| `contactLinkedIn` | URL https | tidak | ≤ 2048 |
| `contactGitHub` | URL https | tidak | ≤ 2048 |
| `contactOtherLabel` | teks | tidak | 0–40 |
| `contactOtherUrl` | URL https | tidak | Wajib jika label terisi |
| `defaultMetaTitle` | teks | tidak | 0–70. Fallback: `siteName` |
| `defaultMetaDescription` | teks | tidak | 0–160. Fallback: `tagline` |
| `updatedAt` | datetime UTC | ya | Sistem |

### 2.6 AuditEvent — asumsi A13 / S5

| Field | Tipe | Catatan |
| --- | --- | --- |
| `id` | identitas | Sistem |
| `at` | datetime UTC | Wajib |
| `actor` | `admin` | Hanya admin di v1 |
| `action` | enum | `login_success`, `login_failure`, `logout`, `item_create`, `item_update`, `item_delete`, `item_publish`, `item_unpublish`, `media_upload`, `media_delete`, `site_update` |
| `entityType` | teks | `PortfolioItem` / `MediaAsset` / `SiteContent` / `Session` |
| `entityId` | teks | Boleh kosong untuk login gagal |
| `summary` | teks | 1–200, tanpa rahasia, tanpa isi lengkap deskripsi |

Retensi audit: **asumsi** 12 bulan. Pengunjung tidak membaca ini.

---

## 3. Matriks RBAC

Tidak ada ABAC di v1. Tidak ada sharing token pratinjau (D10).

| Operasi | pengunjung | admin (sesi sah) | tanpa sesi di URL CMS |
| --- | --- | --- | --- |
| Baca beranda, tentang, daftar, detail terbit, kontak | ✓ | ✓ | ✓ (permukaan publik) |
| Baca detail draf lewat URL publik | — | — | — |
| Baca draf di CMS | — | ✓ | — |
| Login | — | masuk ke sesi | formulir login |
| Logout | — | ✓ | — |
| CRUD PortfolioItem | — | ✓ | — |
| Unggah/hapus media | — | ✓ | — |
| Ubah status draft/published | — | ✓ | — |
| Ubah SiteContent | — | ✓ | — |
| Baca audit | — | ✓ | — |
| Buat admin baru | — | — | — |
| Registrasi publik | — | — | — |
| Komentar / like | — | — | — |

**IDOR:** admin adalah satu-satunya penulis; tetap setiap mutasi memeriksa sesi admin di server, bukan hanya menyembunyikan tombol. Pengunjung yang menebak `id` internal draf mendapat 404 yang sama dengan slug salah.

**Privilege:** tidak ada eskalasi. Tidak ada peran `staff`.

---

## 4. Aturan teks kaya terbatas

Berlaku untuk `description`, `homeIntro`, `aboutBody`.

Diizinkan: paragraf, heading 2–3, list, tautan `https`, penekanan (tebal/miring), baris baru.  
Dilarang: skrip, iframe, form, event handler, `javascript:`, CSS inline, gambar remote sembarangan (gambar karya lewat MediaAsset).  
Render publik: escape / sanitasi. Pelanggaran saat simpan: tolak atau strip — **asumsi:** strip elemen terlarang lalu simpan, beri peringatan non-blokir. Jika setelah strip konten terbit jadi kosong, terbit ditolak.

---

## 5. Spesifikasi per layar / fitur

Pola URL di bawah **asumsi A11**, bukan kontrak API.

### 5.1 Chrome publik — P-NAV

**Tujuan:** navigasi ke 5 halaman.  
**Aktor:** pengunjung, admin (saat melihat situs).

**Isi:** tautan Beranda, Tentang, Karya, Kontak. Identitas `siteName`. Tidak ada tautan CMS di footer publik **asumsi** (mengurangi permukaan tebakan; URL CMS tetap rahasia operasional, bukan keamanan utama).

**Sukses:** setiap tautan membuka halaman yang benar; halaman aktif ditandai.  
**Gagal:** tidak relevan (tautan statis).  
**Edge:** nama situs sangat panjang → bungkus, tidak merusak navigasi; viewport sempit → menu yang tetap bisa dipakai keyboard (NFR aksesibilitas).  
**Kosong:** `siteName` selalu ada (wajib).

---

### 5.2 Beranda — P-HOME

**Tujuan:** kesan pertama recruiter.  
**Data:** SiteContent + hingga 6 PortfolioItem `published` + `featured`, urut `displayOrder`.

**Tampil:**

- `ownerName`, `roleHeadline`, `homeIntro` (jika ada)
- CTA ke Karya, Tentang, Kontak
- Kartu unggulan: judul, summary, sampul jika ada, kategori jika S1

**Sukses:** AC-P01, AC-P02.  
**Gagal muat data:** pesan error ramah + coba lagi; bukan stack trace.  
**Edge:**

- 0 unggulan → bagian unggulan disembunyikan atau empty copy singkat, bukan skeleton abadi
- `homeIntro` kosong → headline + CTA tetap
- Gambar sampul hilang → kartu tanpa gambar, judul tetap
- 6 unggulan dengan judul 120 karakter → tidak saling timpa (perilaku layout = UI Engineer)

**SEO:** `title` = `defaultMetaTitle` atau `siteName`; meta description = `defaultMetaDescription` atau `tagline`.

---

### 5.3 Tentang — P-ABOUT

**Data:** SiteContent (`aboutBody`, `aboutPhoto`, `skills`, `cvUrl`).

**Sukses:** AC-P03.  
**Empty:** `aboutBody` dan skills kosong → copy: profil belum diisi, tautan Kontak. Bukan 404.  
**Edge:** 30 skills; foto tanpa alt → pakai `ownerName`; `cvUrl` tidak ada → jangan render tombol unduh.  
**Gagal muat:** sama seperti beranda.

---

### 5.4 Daftar karya — P-LIST

**Data:** semua PortfolioItem `status=published`.

**Tampil per kartu:** judul, summary, sampul opsional, kategori opsional, urutan sesuai BR-5.

**Filter S1:** kontrol `Semua` / `Business analysis` / `Software` / `Lainnya`. Filter hanya klien-visual atau query; hasil tetap subset terbit.

**Sukses:** AC-P04, AC-P05, AC-P06.  
**Empty:** tidak ada terbit.  
**Edge:**

- 1 karya vs 100 karya: v1 **asumsi** tanpa paginasi sampai 100 item; di atas 100 tetap tampil semua (NFR: performa daftar — Software Engineer boleh usulkan paginasi sebagai change request)
- Filter tanpa hasil → empty filter, bukan error
- Summary kosong pada data lama → tampilkan judul saja (terbit v1 seharusnya punya summary; data rusak = edge)

**SEO:** judul halaman `Karya — {siteName}` (**asumsi**).

---

### 5.5 Detail karya — P-DETAIL

**URL asumsi:** `/karya/{slug}`

**Aturan buka:**

- Slug ada + `published` → 200 + isi
- Slug ada + `draft` → 404 identik
- Slug tidak ada → 404 identik
- Tidak enumerasi apakah slug “ada tapi draf”

**Tampil:** title, category, description, cover, gallery urut, links, updated/published date tampil `Asia/Jakarta` (A14).

**Sukses:** AC-P07, AC-P08, AC-P09, AC-P14.  
**Edge:**

- 0 gambar → blok galeri/sampul disembunyikan
- 12 gambar → semua dapat dilihat; urutan = urutan `galleryMediaIds`
- 8 tautan
- Deskripsi 20.000 karakter → halaman panjang, tidak dipotong diam-diam
- Karakter Unicode di judul
- Slug case: URL huruf besar **asumsi** dinormalisasi ke huruf kecil atau 404 konsisten (rekomendasi: normalisasi)

**404 body:** AC-P12. Jangan sertakan slug draf di sitemap (Could C8).

---

### 5.6 Kontak — P-CONTACT

**Data:** kanal SiteContent yang terisi.

**Must:** tampilkan tautan `mailto:` untuk email, URL https untuk LinkedIn/GitHub/other.  
**Bukan Must:** form POST email (D4 / C1).

**Sukses:** AC-P10, AC-P11.  
**Edge:** hanya email; hanya LinkedIn; label other tanpa URL → jangan simpan (validasi CMS); email tidak valid tertolak di CMS jadi tidak tampil rusak di publik.

---

### 5.7 Error publik — P-ERROR

| Kondisi | Perilaku |
| --- | --- |
| 404 | Halaman ramah + tautan beranda dan daftar karya |
| 5xx | Halaman ramah generik, tidak ada jejak internal |
| CMS error untuk pengunjung | tidak terpapar |

---

### 5.8 Login CMS — A-LOGIN

**URL asumsi:** path terpisah dari publik, contoh `/admin/login` — **asumsi**, bukan keamanan by obscurity.

**Field:**

| Field | Wajib | Validasi |
| --- | --- | --- |
| `loginId` | ya | 3–254, trim |
| `password` | ya | 1–128 saat input; jangan trim dalam (spasi bisa jadi bagian sandi) |

**Sukses:** AC-A01. Setelah sukses, arahkan ke A-DASH atau A-LIST.  
**Gagal:** AC-A02. Pesan tunggal: kredensial tidak cocok.  
**Edge:**

- Field kosong → validasi klien + server, tidak memanggil pengecekan sandi
- Sudah login → buka panel, jangan formulir
- Caps Lock: tidak wajib deteksi
- Brute force: setelah **asumsi** 10 gagal / 10 menit / per identitas+IP, tunda atau kunci sementara; pesan tetap generik (NFR)
- CSRF: token atau same-site cookie — TSD/Security

**Notifikasi:** tidak ada email login. Umpan balik di halaman saja.

---

### 5.9 Logout — A-LOGOUT

**Sukses:** AC-A03. Sesi server invalid; cookie sesi dihapus.  
**Edge:** logout ganda → tetap di login, bukan error.  
**Audit:** `logout`.

---

### 5.10 Panel / dasbor — A-DASH

**Asumsi:** dasbor ringkas: jumlah draf, jumlah terbit, tautan ke daftar karya, tautan edit SiteContent, tautan audit. Bukan analitik kunjungan.

**Empty:** 0 karya → CTA buat karya.  
**Gagal:** sesi tidak sah → A-LOGIN.

---

### 5.11 Daftar karya CMS — A-LIST

**Data:** semua status.

**Kolom minimal:** judul, status, kategori, `displayOrder`, featured, `updatedAt` lokal, aksi Ubah / Hapus.

**Urut default:** `displayOrder` naik, lalu `updatedAt` turun.

**Sukses:** AC-A18.  
**Empty:** CTA buat karya.  
**Edge:** judul panjang; 100+ baris (tanpa paginasi sampai 100, sama seperti publik — change request jika perlu).

---

### 5.12 Formulir karya buat/ubah — A-FORM

**Mode:** baru (`id` belum ada) atau ubah.

**Field UI dan validasi** (plus aturan 2.2):

| Field UI | Wajib draf | Wajib terbit | Validasi tampilan |
| --- | --- | --- | --- |
| Judul | ya | ya | counter 120 |
| Slug | tidak | ya | hint karakter diizinkan; tombol usul dari judul **Could** |
| Ringkasan | tidak | ya | counter 280 |
| Deskripsi | tidak | ya | editor terbatas |
| Kategori | tidak | ya jika S1 | 3 opsi |
| Status | ya | ya | draft / published |
| Urutan tampil | ya | ya | integer |
| Unggulan | tidak | tidak | checkbox; jika published dan total featured jadi 7 → tolak |
| Sampul | tidak | tidak | unggah / ganti / hapus |
| Galeri | tidak | tidak | unggah banyak, urut, hapus per item, max 12 |
| Tautan | tidak | tidak | tambah/hapus baris label+url, max 8 |
| Meta judul | tidak | tidak | counter 70 |
| Meta deskripsi | tidak | tidak | counter 160 |
| OG image | tidak | tidak | pilih media atau fallback |

**Aksi:** Simpan, (opsional) Simpan sebagai draf vs Terbitkan bisa satu kontrol status + Simpan.

**Sukses:** AC-A05, AC-A07, AC-A10, AC-A16.  
**Gagal validasi:** AC-A06, AC-A08, AC-A17, AC-A21. Field error di samping field; simpan tidak parsial untuk field karya (satu transaksi fungsional).  
**Gagal server:** pesan generik + tetap di formulir dengan data yang baru diisi (jangan hilangkan input).  
**Edge:**

- Ubah slug (D5): rekomendasi 301 dari slug lama; v1 minimum: slug lama 404. Dokumentasikan di rilis.
- `featured` pada draf: boleh ditandai, tidak masuk hitung 6 sampai published
- `displayOrder` sama: BR-5
- Submit ganda: AC-A23, tombol disabled saat request
- Sesi habis di tengah: AC-A04
- Karakter RTL / emoji di judul: diizinkan dalam batas panjang; slug tetap ASCII
- Paste HTML ke deskripsi: strip sesuai bagian 4

**Unpublish:** pilih draft + simpan pada item published → AC-A09.

---

### 5.13 Unggah media — A-MEDIA

**Pemicu:** kontrol pada A-FORM (sampul, galeri, OG, foto tentang di A-SITE).

**Validasi:**

| Cek | Gagal jika |
| --- | --- |
| Tipe | bukan jpeg/png/webp |
| Ukuran | > 5 MB |
| Nama | kosong setelah sanitasi |
| Kuota galeri | sudah 12 |
| Sesi | bukan admin |
| Dimensi | sisi > 8000 px (**asumsi**) |

**Sukses:** AC-A12. Pratinjau tampil.  
**Gagal:** AC-A13.  
**Edge:**

- Berkas 0 byte → tolak
- Ganti ekstensi palsu → tolak setelah inspeksi tipe
- Unggah sambungan putus → tidak ada media setengah jadi yang tampil sebagai sampul
- Hapus media: AC-A14; D11 hapus berkas jika tidak dirujuk
- Alt text kosong diizinkan

**Bukan:** unggah dari URL remote (SSRF). Tidak ada unggah folder zip.

---

### 5.14 Hapus karya — A-DELETE

**UI:** konfirmasi eksplisit (judul karya diulang di dialog).  
**Sukses:** AC-A11. Publik 404. Media milik karya dihapus (D11).  
**Batal:** tidak ada perubahan.  
**Edge:** hapus satu-satunya unggulan → beranda tanpa unggulan; hapus saat pengunjung sedang membuka detail → request berikutnya 404.

Tidak ada recycle bin di v1. **Asumsi.**

---

### 5.15 Konten situs — A-SITE — asumsi S3

**Field:** tabel 2.5.  
**Validasi:** email/URL sesuai format; `contactOtherUrl` wajib jika label terisi; skills max 30.  
**Sukses:** AC-A20.  
**Empty field:** boleh; publik memakai empty state.  
**Edge:** hapus semua kanal kontak; hapus foto profil.

---

### 5.16 Audit — A-AUDIT — asumsi S5

**Baca saja.** Urut waktu turun. Filter Could: by action.  
**Tidak** menampilkan hash sandi, isi deskripsi penuh, atau token.  
**Empty:** belum ada peristiwa.  
**Gagal akses:** pengunjung 404/login, bukan daftar kosong yang mengaku tidak ada data.

---

### 5.17 Sesi kedaluwarsa — A-SESSION

**Asumsi durasi:** 8 jam idle atau 24 jam absolut, mana lebih dulu.  
Perilaku: AC-A04. Mutasi ditolak. GET CMS → login.  
**Edge:** dua tab; satu logout → tab lain gagal mutasi.

---

## 6. Matriks validasi ringkas (server wajib, klien sebaiknya)

Server adalah sumber penolakan. Klien mempercepat umpan balik.

| Field | Kosong | Terlalu panjang | Format salah | Unik | Efek |
| --- | --- | --- | --- | --- | --- |
| title | tolak | tolak | — | tidak |  |
| slug (terbit) | tolak | tolak | tolak | tolak |  |
| summary (terbit) | tolak | tolak | — | tidak |  |
| description (terbit) | tolak | tolak | strip terlarang | tidak |  |
| displayOrder | default 100 | di luar rentang tolak | non-integer tolak | tidak |  |
| links.url | tolak baris | tolak | bukan https tolak | tidak |  |
| loginId | tolak | tolak | format email tolak | 1 akun |  |
| password (setel) | tolak | di luar 12–128 tolak | kebijakan 2.1.1 | — |  |
| media | — | >5MB tolak | tipe tolak | — |  |
| featured count | — | >6 published tolak | — | — |  |

Trim: judul, slug, label, email. Jangan trim password.

---

## 7. Skenario sukses, gagal, edge — indeks

### 7.1 Sukses

| ID | Fitur | Hasil |
| --- | --- | --- |
| OK-1 | Login | Panel |
| OK-2 | Buat draf | Tersimpan, tidak publik |
| OK-3 | Terbit lengkap | Publik daftar+detail |
| OK-4 | Unpublish | Publik 404, CMS ada |
| OK-5 | Ubah teks terbit | Publik segera sesuai simpan |
| OK-6 | Unggah jpeg ≤5MB | Pratinjau |
| OK-7 | Hapus terkonfirmasi | Hilang |
| OK-8 | Ubah SiteContent | Publik berubah |
| OK-9 | Logout | Sesi mati |
| OK-10 | Filter kategori | Subset terbit |

### 7.2 Gagal

| ID | Kondisi | Hasil |
| --- | --- | --- |
| NG-1 | Login salah | Pesan generik |
| NG-2 | Tanpa sesi mutasi | Login |
| NG-3 | Terbit tanpa slug/summary/description | Tetap draf + field error |
| NG-4 | Slug duplikat | Tolak |
| NG-5 | Featured ke-7 published | Tolak |
| NG-6 | Unggah .exe / svg / 6MB | Tolak, tidak tersimpan |
| NG-7 | URL `javascript:` | Tolak |
| NG-8 | Hapus dibatalkan | Tidak berubah |
| NG-9 | 5xx | Pesan generik |
| NG-10 | CSRF gagal | Tolak mutasi |

### 7.3 Edge kritis

| ID | Edge | Perilaku wajib |
| --- | --- | --- |
| E1 | URL draf oleh pengunjung | 404 identik, tidak bocor |
| E2 | Enumerasi slug | Respons draf = tidak ada |
| E3 | Double submit buat karya | Satu record |
| E4 | Sesi habis saat simpan | Tidak simpan parsial; login |
| E5 | Hapus karya saat tab publik terbuka | Request berikutnya 404 |
| E6 | 0 karya terbit | Empty state, situs tetap hidup |
| E7 | Gambar rusak/missing | Kartu/detail tanpa pecah layout |
| E8 | Judul 120 + 12 gambar + 8 tautan | Semua tersimpan dan terbaca |
| E9 | Unicode / emoji | Judul ok; slug ASCII |
| E10 | Brute force login | Rate limit; pesan generik |
| E11 | XSS di deskripsi | Tidak eksekusi di publik/CMS |
| E12 | Path traversal nama file | Ditolak / dinetralisasi |
| E13 | Dua item urutan sama | Tie-break BR-5 |
| E14 | Unpublish unggulan | Hilang dari beranda |
| E15 | Ganti sampul | Publik tidak menampilkan URL lama sebagai konten karya (cache CDN = DevOps) |
| E16 | Admin buka dua tab edit | Last write wins; **asumsi** tidak ada optimistic lock v1 — keputusan terbuka jika pengguna minta |
| E17 | Kontak tanpa kanal | Empty state |
| E18 | `publishedAt` setelah unpublish-terbit ulang | **Asumsi:** pertahankan `publishedAt` pertama |
| E19 | Isi HTML di field teks | Escape |
| E20 | CMS di perangkat sempit | Semua aksi Must tetap bisa (bukan app native) |

---

## 8. Notifikasi, umpan balik, audit

### 8.1 Notifikasi

v1 **tidak** mengirim email/SMS/push. **Asumsi.**

Umpan balik UI saja:

| Peristiwa | Jenis | Isi |
| --- | --- | --- |
| Simpan sukses | sukses, sementara | Karya disimpan / Diterbitkan / Ditarik / Dihapus |
| Validasi | inline + ringkasan | Nama field + alasan |
| Unggah gagal | error | Tipe atau ukuran |
| Login gagal | error | Generik |
| Sesi habis | info | Sesi berakhir, masuk lagi |
| Server error | error | Tidak dapat menyelesaikan, coba lagi |
| Strip HTML | peringatan | Elemen tidak diizinkan dibuang |

Tidak ada toast yang memuat path server, SQL, atau token.

### 8.2 Email

Tidak ada. Jika D4/C1 disetujui nanti: change request + layanan email + persetujuan biaya jika berbayar.

### 8.3 Audit

Tulis untuk aksi di 2.6. Baca di A-AUDIT.  
Login gagal: catat waktu + hasil gagal **tanpa** kata sandi dan **tanpa** mewajibkan menampilkan `loginId` mentah di UI jika dianggap enumerasi — **asumsi:** simpan `loginId` di audit internal, tampilkan dipotong di UI.  
Gagal tulis audit tidak boleh menggagalkan login sukses; boleh menggagalkan hapus/terbit jika audit wajib — **asumsi:** audit best-effort untuk login, wajib untuk delete/publish (jika tulis audit gagal, mutasi di-rollback). Software Engineer mengunci ini di TSD; jika terlalu berat, turunkan ke best-effort dengan persetujuan perubahan.

---

## 9. Kebutuhan non-fungsional (usulan — asumsi)

Bukan SLA hosting yang ditandatangani. Usulan agar Security, QA, DevOps punya target. Angka boleh diubah sebelum implementasi.

### 9.1 Performa

| Target | Usulan |
| --- | --- |
| TTFB halaman publik HTML, 50 item, lingkungan staging | < 1 s p95 **asumsi** |
| Unggah 5 MB pada jaringan wajar | progres atau indikasi loading; timeout usulan 60 s |
| Daftar CMS 100 item | < 2 s p95 |

Gambar: dimensi eksplisit di UI (UI Engineer) agar layout tidak loncat.

### 9.2 Ketersediaan

v1 personal: target usulan 99% bulanan setelah rilis. Backup: DevOps; RPO usulan 24 jam, RTO usulan 24 jam — **asumsi / D1**.

### 9.3 Keamanan

- HTTPS di lingkungan yang menghadap publik.
- Cookie sesi: HttpOnly, Secure, SameSite sesuai TSD.
- Hash sandi modern; sandi tidak di log.
- Otorisasi di setiap mutasi (bagian 3).
- Validasi unggahan (tipe, ukuran, tanpa eksekusi).
- Sanitasi teks kaya (bagian 4).
- Rate limit login (E10).
- Header keamanan (CSP, HSTS, dll.) — Security + DevOps.
- CORS tidak membuka mutasi CMS ke origin liar.
- Rahasia hanya di manajer rahasia / env, bukan git.
- Pesan error tidak membocorkan stack/query.
- Tidak ada listing direktori media.

AppSec detail: Security Engineer setelah ada TSD/kode. Spek ini tidak mengizinkan uji eksploitasi ke sistem luar.

### 9.4 Privasi & retensi

| Data | Retensi | Catatan |
| --- | --- | --- |
| Karya & media | sampai admin hapus |  |
| SiteContent | sampai diubah |  |
| Sesi | sampai logout / kedaluwarsa |  |
| Audit | 12 bulan **asumsi** |  |
| Kredensial | hash saja |  |
| Email kontak di SiteContent | tampil publik jika diisi | admin sadar ini publik |

Tidak ada akun recruiter. Tidak ada cookie pemasaran wajib. Analitik pihak ketiga = D9, default tidak.

Log aplikasi: jangan tulis sandi, isi token, atau isi lengkap deskripsi.

### 9.5 Aksesibilitas & klien

- WCAG 2.1 AA sebagai target UI (UI Engineer).
- Keyboard untuk navigasi publik dan CMS Must.
- Bahasa dokumen `id` **asumsi D7**.
- Responsif desktop dan mobile web; bukan app store.
- `prefers-reduced-motion` dihormati saat ada animasi.

### 9.6 Observabilitas

Health check untuk DevOps nanti (`/healthz` usulan — bukan kontrak). Log terstruktur tanpa rahasia. Tidak wajib APM di v1.

### 9.7 Internasionalisasi

Satu bahasa chrome. Konten karya boleh bahasa campuran. Tidak ada locale switcher v1 (C4).

### 9.8 Legal

Pemilik bertanggung jawab atas hak cipta gambar/karya yang diunggah. Sistem tidak memvalidasi lisensi. Tidak ada syarat dagang/e-commerce.

---

## 10. Integrasi pihak ketiga

v1 Must: **tidak ada** yang wajib (tidak ada OAuth, tidak ada email provider, tidak ada CDN wajib).  
Boleh di TSD: penyimpanan objek, CDN — keputusan Software Engineer/DevOps setelah spek, bukan fitur bisnis baru.

---

## 11. Yang sengaja tidak dispesifikasikan

Agar tidak mengarang kontrak:

- Nama endpoint REST/GraphQL, kode status di luar 200/401/403/404/409/422/429/5xx secara umum
- ORM, framework, database
- Desain warna, tipografi, komponen
- Isi karya nyata Amanaia
- Domain produksi

Software Engineer menulis `docs/TSD.md` setelah spek disetujui. UI Engineer menulis `docs/DESIGN.md` setelah spek disetujui. Tugas spek ini tidak menugaskan mereka.

---

## 12. Ketertelusuran AC → layar

| AC | Layar |
| --- | --- |
| AC-P01, AC-P02 | P-HOME |
| AC-P03 | P-ABOUT |
| AC-P04–P06 | P-LIST |
| AC-P07–P09, P14 | P-DETAIL |
| AC-P10–P11 | P-CONTACT |
| AC-P12 | P-ERROR, P-DETAIL |
| AC-P13 | P-NAV |
| AC-A01–A02 | A-LOGIN |
| AC-A03 | A-LOGOUT |
| AC-A04 | A-SESSION |
| AC-A05–A11, A15–A18, A21, A23 | A-FORM, A-LIST, A-DELETE |
| AC-A12–A14 | A-MEDIA |
| AC-A19 | RBAC + semua /admin |
| AC-A20 | A-SITE |
| AC-A22 | A-AUDIT |

---

## 13. Definition of done fungsional (setelah implementasi, bukan sekarang)

- Semua AC Must di PRD terpenuhi dari UI sampai data.
- Should S1–S7 terpenuhi kecuali pengguna memotong scope secara tertulis.
- RBAC bagian 3 ditegakkan di server.
- Edge E1–E20 yang Must terkait keamanan (E1, E2, E10, E11, E12) tidak gagal.
- NFR keamanan dasar terpasang sebelum produksi.
- Produksi: Lulus Keamanan + Lulus QA + persetujuan pengguna.

**Status sekarang:** spek draf 0.1, belum DoD implementasi.
