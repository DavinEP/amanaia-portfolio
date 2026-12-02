# PRD — Product Requirements Document

**Proyek:** Amanaia Portfolio  
**Folder target:** `C:\Users\davin.ega\OpenBot\Shared\gde-portfolio`  
**Dokumen ini:** `C:\Users\davin.ega\OpenBot\Shared\gde-portfolio\docs\PRD.md`  
**Dokumen terkait:** `C:\Users\davin.ega\OpenBot\Shared\gde-portfolio\docs\FSD.md`  
**Bahasa:** Indonesia  
**Versi:** 0.3 — spek disetujui untuk lanjut desain (permintaan pengguna 2 Des 2026); pemilik: Amanaia, peran: business analyst  
**Pemilik spek:** Bisnis Analis (Engineering Squad)  
**Tanggal:** 2 Desember 2026  

Status dokumen: **disetujui untuk implementasi**. Desain v0.2 Amanaia Clear disetujui pengguna 2 Des 2026 («setujui, lanjutkan»).

---

## 1. Identitas & konteks

### 1.1 Ringkasan produk

Amanaia Portfolio adalah situs publik personal milik Amanaia (business analyst) plus panel CMS admin untuk mengunggah, mengubah, mengurutkan, dan menerbitkan karya. Audiens utama situs publik: recruiter dan hiring manager di business analysis dan software.

### 1.2 Problem statement

Amanaia belum punya saluran resmi yang terkurasi untuk menunjukkan karya kepada recruiter. Tanpa CMS, setiap perubahan konten membutuhkan bantuan teknis. Produk ini harus membuat karya mudah ditemukan, dipahami, dan diperbarui sendiri oleh pemilik.

### 1.3 Tujuan bisnis

1. Recruiter dapat menilai kecocokan Amanaia (business analysis dan software) dari situs dalam satu kunjungan.
2. Amanaia dapat menambah, mengubah, menyembunyikan, atau menghapus karya tanpa mengubah kode.
3. Hanya karya yang sengaja diterbitkan yang tampil di situs publik.

### 1.4 Hasil yang diharapkan

- Situs publik berisi beranda, tentang, daftar karya, detail karya, dan kontak.
- CMS memungkinkan satu admin (pemilik) mengelola item portfolio, media, status draft/terbit, urutan tampil, dan SEO dasar.
- Spek ini menjadi acuan UAT. Implementasi menunggu persetujuan pengguna.

### 1.5 Pemangku kepentingan

| Peran | Siapa | Kepentingan |
| --- | --- | --- |
| Pemilik produk / admin | Amanaia | Konten akurat, mudah diunggah, situs mewakili kompetensi |
| Pengunjung publik | Recruiter / hiring manager | Cepat memahami siapa Amanaia, melihat bukti karya, menghubungi |
| Engineering Squad | Bisnis Analis, UI, Software, Security, QA, DevOps | Spek → desain → bangun → gerbang keamanan & mutu → rilis |
| Leader | Koordinasi squad | Spek lengkap sebelum desain/implementasi |

Produksi butuh keputusan **Lulus Keamanan** (Security Engineer) dan **Lulus** (Code Reviewer & QA). Tidak berlaku pada tugas spek ini.

### 1.6 Nama, pemilik, dan path

**Fakta pengguna:** pemilik/subjek situs adalah **Amanaia**. Nama proyek mengikuti itu: `Amanaia Portfolio`.

**Asumsi (Leader):** folder `C:\Users\davin.ega\OpenBot\Shared\gde-portfolio` belum dipindah. Tidak ada preferensi brand, stack, domain, atau isi karya yang tersimpan. Semua keputusan di bagian 12 bersifat terbuka sampai pengguna mengunci.

---

## 2. Persona

### 2.1 Amanaia — Admin (pemilik)

Business analyst yang juga menunjukkan karya software. Ingin mengunggah karya (judul, deskripsi, gambar, tautan, urutan), menahan draf, menerbitkan, dan memperbaiki metadata SEO tanpa developer.

### 2.2 Recruiter / hiring manager — Pengunjung

Membuka tautan, memahami siapa Amanaia dalam hitungan detik, memindai daftar karya, membuka 1–3 detail, lalu menghubungi. Tidak punya akun. Tidak meninggalkan komentar.

### 2.3 Peran sistem

| Kode peran | Nama | Jumlah | Catatan |
| --- | --- | --- | --- |
| `pengunjung` | Pengunjung publik | tak terbatas | Tanpa login |
| `admin` | Pemilik | tepat 1 | **Asumsi:** tanpa multi-tenant, tanpa multi-admin |

Tidak ada peran editor, reviewer, atau tamu terdaftar.

---

## 3. Ruang lingkup

### 3.1 In-scope (v1)

Situs publik:

- Beranda
- Tentang
- Daftar karya
- Detail karya
- Kontak
- Navigasi antar halaman itu
- Hanya item berstatus **terbit** yang tampil di publik

CMS admin:

- Login
- Unggah / ubah / hapus karya
- Unggah media (gambar karya)
- Draft vs terbit
- Urutan tampil
- SEO dasar per karya dan per situs (judul, deskripsi, slug)

Keamanan akses dasar: sesi admin, halaman CMS tertutup dari pengunjung, draf tidak bisa dibuka lewat URL publik.

### 3.2 Non-goals (v1 — Won't)

- E-commerce / katalog produk / pembayaran
- Blog sebagai fitur wajib
- Aplikasi mobile native
- Login pengunjung / akun recruiter
- Komentar publik
- Layanan berbayar (langganan, paywall, iklan)
- Multi-tenant
- Multi-admin / RBAC kompleks
- Marketplace plugin / toko tema
- Integrasi ATS, LinkedIn auto-sync, atau CRM
- Chat, newsletter, atau notifikasi email pemasaran

### 3.3 Di luar spek ini (bukan deliverable tugas spek)

- Kode produksi
- Desain visual final / design system
- Kontrak API sebagai keputusan (bukan asumsi)
- Deploy, domain, hosting berbayar
- Isi karya nyata (judul/deskripsi/gambar milik Amanaia)

---

## 4. Asumsi kerja (wajib ditandai)

Setiap baris di bawah **bukan** fakta yang dikonfirmasi pengguna. Jika bertentangan dengan keputusan pengguna, spek ini diubah dulu.

| ID | Asumsi | Dampak jika salah |
| --- | --- | --- |
| A1 | Satu akun admin (pemilik), tanpa multi-tenant | Model akses dan data harus diubah |
| A2 | Halaman publik v1: beranda, tentang, daftar karya, detail karya, kontak | Sitemap dan navigasi berubah |
| A3 | CMS v1: login, CRUD karya, unggah media, draft/terbit, SEO dasar | Lingkup CMS menyusut atau melebar |
| A4 | Konten beranda, tentang, dan kontak juga dapat diubah dari CMS (bukan hardcode) | Jika ditolak, halaman itu statis di kode |
| A5 | Karya punya kategori tampil `business-analysis` / `software` / `lainnya` agar recruiter memfilter | Jika ditolak, daftar karya datar tanpa filter |
| A6 | Beranda menampilkan hingga 6 karya unggulan (flag `featured`) | Jika ditolak, beranda hanya intro + tautan daftar |
| A7 | Satu karya boleh punya 1 gambar sampul + 0–12 gambar galeri | Batas media berubah |
| A8 | Deskripsi karya: teks kaya terbatas (paragraf, heading, list, tautan). Bukan HTML bebas | Jika HTML penuh diizinkan, risiko XSS naik |
| A9 | Halaman kontak menampilkan kanal yang diisi admin (email, LinkedIn, GitHub). **Tidak** mengirim formulir ke server di v1 Must | Jika formulir kirim email jadi Must, perlu layanan email |
| A10 | Bahasa UI: Indonesia untuk CMS; situs publik dwibahasa tidak di v1 (satu bahasa, default Indonesia, teks bisa campur EN untuk istilah teknis) | I18n penuh jadi proyek terpisah |
| A11 | Slug karya unik, dipakai di URL publik `/karya/{slug}` — pola URL adalah **asumsi**, bukan kontrak API | Pola URL bisa diganti di TSD |
| A12 | Tidak ada alur lupa kata sandi di Must; pemulihan akun adalah keputusan terbuka | Jika admin terkunci, butuh prosedur operasional |
| A13 | Audit log CMS (siapa, apa, kapan) disimpan dan hanya dibaca admin | Jika ditolak, hanya umpan balik UI |
| A14 | Zona waktu tampilan admin: `Asia/Jakarta` (UTC+7); simpan waktu di UTC | Jika salah, stempel waktu bergeser |
| A15 | Tidak ada preferensi brand, palet, domain, atau stack | UI Engineer dan Software Engineer memilih setelah spek disetujui |
| A16 | Batas validasi field di FSD (panjang, tipe, ukuran berkas) adalah usulan spek, bukan aturan bisnis yang sudah disetujui | Pengguna boleh mengubah angka sebelum implementasi |
| A17 | CV/resume: tautan berkas atau URL opsional pada Tentang, bukan generator CV | Jika Must, perlu unggah PDF + halaman unduh |
| A18 | Tidak ada komentar, like, atau analitik pihak ketiga wajib di v1 | Analitik = Could / keputusan terbuka |

---

## 5. MoSCoW

### 5.1 Must — wajib v1

| ID | Fitur | Alasan |
| --- | --- | --- |
| M1 | Navigasi publik ke 5 halaman | Recruiter tidak tersesat |
| M2 | Beranda: identitas singkat + jalan ke karya/tentang/kontak | Kesan pertama |
| M3 | Tentang: profil pemilik | Konteks kompetensi |
| M4 | Daftar karya terbit, terurut sesuai urutan tampil | Memindai bukti |
| M5 | Detail karya: judul, deskripsi, media, tautan, metadata | Menilai kedalaman |
| M6 | Kontak: kanal yang diisi admin | Recruiter bisa menghubungi |
| M7 | Item non-terbit tidak tampil di daftar, beranda, atau URL detail | Kontrol publikasi |
| M8 | Login CMS | Hanya pemilik yang mengubah |
| M9 | Buat karya | Unggah karya baru |
| M10 | Ubah karya | Koreksi konten |
| M11 | Hapus karya (dengan konfirmasi) | Konten usang diangkat |
| M12 | Unggah media gambar ke karya | Bukti visual |
| M13 | Status draft vs terbit | Siapkan dulu, terbitkan kemudian |
| M14 | Urutan tampil (bilangan bulat, admin atur) | Karya prioritas di atas |
| M15 | SEO dasar: slug, judul meta, deskripsi meta per karya + default situs | Recruiter/search preview |
| M16 | Logout dan sesi yang kedaluwarsa | Sesi tidak menggantung |
| M17 | Umpan balik sukses/gagal di CMS | Admin tahu hasil aksi |

### 5.2 Should — sebaiknya v1 jika tidak menggeser jadwal

| ID | Fitur | Catatan |
| --- | --- | --- |
| S1 | Filter/kategori daftar karya (A5) | Asumsi |
| S2 | Karya unggulan di beranda (A6) | Asumsi |
| S3 | CMS mengedit konten beranda, tentang, kontak, SEO situs (A4) | Asumsi |
| S4 | Galeri multi-gambar (A7) | Asumsi |
| S5 | Audit log CMS (A13) | Asumsi |
| S6 | Gambar Open Graph per karya (fallback ke sampul) | SEO berbagi tautan |
| S7 | Halaman 404 ramah dan error server ramah di publik | Recruiter tidak melihat stack trace |
| S8 | Validasi klien + server untuk semua field wajib | FSD |

### 5.3 Could — boleh ditunda

| ID | Fitur | Alasan tunda |
| --- | --- | --- |
| C1 | Formulir kontak yang mengirim email | Butuh layanan email; keputusan terbuka |
| C2 | Lupa kata sandi / reset | Satu admin; prosedur operasional dulu |
| C3 | Mode gelap | Brand belum ada |
| C4 | Dwibahasa ID/EN dengan toggle | A10 |
| C5 | Unggah CV PDF | A17 |
| C6 | Markdown penuh / syntax highlight kode | Kompleksitas editor |
| C7 | Analitik kunjungan (self-hosted atau pihak ketiga) | Privasi; keputusan terbuka |
| C8 | RSS / sitemap.xml otomatis | Berguna SEO, bukan Must recruiter |
| C9 | Pratinjau draf sebagai pengunjung | Nice-to-have CMS |
| C10 | Urutan drag-and-drop | v1 cukup input angka |

### 5.4 Won't — tidak di v1

Sesuai bagian 3.2. Ditambah: SSO sosial, 2FA wajib, komentar, toko, blog wajib, aplikasi mobile, login pengunjung.

---

## 6. Cerita pengguna (As a / I want / So that)

Format: **Sebagai** (As a) / **saya ingin** (I want) / **agar** (So that).  
Prioritas merujuk MoSCoW.

### 6.1 Pengunjung

**US-P01 — Memahami siapa Amanaia dari beranda** (M2)  
Sebagai recruiter, saya ingin melihat nama, peran, dan ringkasan Amanaia di beranda, agar saya tahu dalam beberapa detik apakah profil ini relevan.

**US-P02 — Membaca latar belakang** (M3)  
Sebagai hiring manager, saya ingin membuka halaman Tentang, agar saya memahami latar business analysis/software tanpa mengunduh lampiran.

**US-P03 — Memindai daftar karya** (M4)  
Sebagai recruiter, saya ingin melihat daftar karya terbit yang terurut, agar saya memilih bukti yang paling relevan.

**US-P04 — Memfilter jenis karya** (S1, asumsi A5)  
Sebagai recruiter, saya ingin memfilter karya business analysis atau software, agar saya tidak memindai item di luar kebutuhan lowongan.

**US-P05 — Membaca detail karya** (M5)  
Sebagai hiring manager, saya ingin membuka detail satu karya (deskripsi, gambar, tautan), agar saya menilai kedalaman dan hasil nyata.

**US-P06 — Membuka tautan karya** (M5)  
Sebagai recruiter, saya ingin mengklik tautan repo/demo/paper dari detail karya, agar saya memverifikasi artefak di sumber aslinya.

**US-P07 — Menghubungi Amanaia** (M6)  
Sebagai recruiter, saya ingin melihat cara menghubungi di halaman Kontak, agar saya bisa merencanakan wawancara.

**US-P08 — Tidak melihat draf** (M7)  
Sebagai pengunjung, saya ingin hanya melihat karya yang sudah siap, agar saya tidak menilai pekerjaan yang belum selesai.

**US-P09 — Menemukan halaman lewat tautan rusak** (S7)  
Sebagai pengunjung, saya ingin melihat halaman 404 yang jelas jika slug salah, agar saya kembali ke daftar karya, bukan ke error teknis.

**US-P10 — Pratinjau saat tautan dibagikan** (S6, M15)  
Sebagai recruiter yang menerima tautan di chat, saya ingin melihat judul dan deskripsi yang masuk akal di unggahan tautan, agar saya membuka tab yang tepat.

### 6.2 Admin

**US-A01 — Masuk CMS** (M8)  
Sebagai admin, saya ingin masuk dengan identitas dan kata sandi, agar hanya saya yang mengubah konten.

**US-A02 — Keluar CMS** (M16)  
Sebagai admin, saya ingin keluar dari sesi, agar perangkat bersama tidak menyisakan akses.

**US-A03 — Membuat karya** (M9)  
Sebagai admin, saya ingin membuat item karya baru (judul, deskripsi, tautan, urutan, status), agar karya baru masuk ke sistem tanpa kode.

**US-A04 — Menyimpan draf** (M13)  
Sebagai admin, saya ingin menyimpan karya sebagai draf, agar saya merapikan teks/gambar sebelum publik melihatnya.

**US-A05 — Menerbitkan karya** (M13)  
Sebagai admin, saya ingin mengubah status menjadi terbit, agar item muncul di daftar dan detail publik.

**US-A06 — Menarik terbit (unpublish)** (M13)  
Sebagai admin, saya ingin mengembalikan karya ke draf, agar item hilang dari situs publik tanpa dihapus.

**US-A07 — Mengubah karya** (M10)  
Sebagai admin, saya ingin mengubah field karya yang sudah ada, agar fakta, tautan, atau urutan tetap akurat.

**US-A08 — Menghapus karya** (M11)  
Sebagai admin, saya ingin menghapus karya dengan konfirmasi, agar konten yang tidak relevan tidak tersisa.

**US-A09 — Mengunggah gambar** (M12)  
Sebagai admin, saya ingin mengunggah gambar sampul (dan galeri, S4), agar recruiter melihat bukti visual.

**US-A10 — Menghapus atau mengganti gambar** (M12)  
Sebagai admin, saya ingin mengganti atau menghapus media yang salah, agar draf tidak menampilkan aset rusak.

**US-A11 — Mengatur urutan tampil** (M14)  
Sebagai admin, saya ingin menetapkan angka urutan, agar karya terkuat muncul lebih dulu.

**US-A12 — Mengisi SEO dasar** (M15)  
Sebagai admin, saya ingin mengisi slug, judul meta, dan deskripsi meta, agar tautan dan hasil pencarian terbaca rapi.

**US-A13 — Melihat daftar karya di CMS termasuk draf** (M9–M14)  
Sebagai admin, saya ingin melihat semua karya (draf dan terbit) di panel, agar saya mengelola antrian publikasi.

**US-A14 — Mengedit halaman statis** (S3, A4)  
Sebagai admin, saya ingin mengubah teks beranda, tentang, dan kontak dari CMS, agar profil tidak membutuhkan rilis kode.

**US-A15 — Menandai karya unggulan** (S2, A6)  
Sebagai admin, saya ingin menandai hingga 6 karya untuk beranda, agar recruiter melihat bukti terbaik lebih dulu.

**US-A16 — Melihat riwayat perubahan** (S5, A13)  
Sebagai admin, saya ingin melihat log aksi CMS, agar saya tahu kapan suatu karya terbit atau terhapus.

**US-A17 — Mendapat umpan balik error yang aman** (M17)  
Sebagai admin, saya ingin pesan error yang jelas tanpa rincian teknis internal, agar saya memperbaiki input, bukan menebak.

---

## 7. Journey & alur tingkat tinggi

### 7.1 As-Is

Tidak ada situs/CMS di folder target. Recruiter tidak punya tempat kanonik. Perubahan konten = kerja teknis. **Asumsi** berdasarkan folder kosong pada 2 Desember 2026.

### 7.2 To-Be — pengunjung (recruiter)

```text
Buka URL situs
  → Beranda (nama, peran, ringkasan, karya unggulan jika ada)
  → (opsional) Tentang
  → Daftar karya (urut, filter kategori jika S1)
  → Detail karya (baca, lihat gambar, buka tautan eksternal)
  → Kontak (salin/klik email atau profil)
  → Selesai
Jalur alternatif: tautan langsung ke detail → jika terbit tampil; jika draf/slug salah → 404 → kembali ke daftar.
```

### 7.3 To-Be — admin mengunggah karya baru

```text
Buka URL CMS
  → Login
  → Daftar karya CMS
  → Buat karya
  → Isi field wajib, status = draf
  → Unggah sampul (opsional di draf; wajib sebelum terbit — asumsi A16/FSD)
  → Simpan draf
  → Pratinjau di CMS (Could C9: pratinjau publik tidak Must)
  → Ubah status ke terbit (sistem menolak jika field terbit belum lengkap)
  → Cek situs publik: item muncul di daftar sesuai urutan
  → Logout
```

### 7.4 To-Be — admin menarik atau menghapus

```text
Login → pilih karya terbit
  → Unpublish: item hilang dari publik, data tetap di CMS
  ATAU Hapus: konfirmasi → item dan asosiasi media sesuai aturan FSD → hilang dari CMS dan publik
```

### 7.5 Alur tingkat tinggi (bukan kontrak API)

```mermaid
flowchart LR
  subgraph publik [Situs publik]
    B[Beranda]
    T[Tentang]
    L[Daftar karya]
    D[Detail karya]
    K[Kontak]
    B --> T
    B --> L
    B --> K
    L --> D
    D --> L
    D --> K
  end
  subgraph cms [CMS]
    Login --> Panel
    Panel --> CRUD[CRUD karya]
    CRUD --> Media[Unggah media]
    CRUD --> Pub[Draft atau terbit]
  end
  Pub -->|hanya terbit| L
  Pub -->|hanya terbit| D
  Pub -->|unggulan terbit| B
```

Sistem tidak menampilkan draf ke `pengunjung`. Tidak ada antrian persetujuan kedua: admin = publisher. **Asumsi A1.**

---

## 8. Aturan bisnis (hanya yang diizinkan brief + asumsi tertandai)

BR-1. Hanya peran `admin` yang boleh membuat, mengubah, menghapus, mengunggah media, atau mengubah status karya.  
BR-2. Pengunjung hanya membaca konten terbit.  
BR-3. Karya `draft` tidak dapat dibuka lewat URL publik (hasil: tidak ditemukan, sama seperti slug salah).  
BR-4. Karya `published` tampil di daftar, dapat dibuka di detail, dan boleh tampil di beranda jika unggulan.  
BR-5. Urutan tampil: angka lebih kecil tampil lebih dulu. Seri sama: **asumsi** urutan sekunder = tanggal terbit terbaru, lalu judul.  
BR-6. Slug unik di antara semua karya (termasuk draf). **Asumsi A11.**  
BR-7. Terbit ditolak jika field wajib terbit belum lengkap (lihat FSD).  
BR-8. Hapus karya memerlukan konfirmasi eksplisit di UI.  
BR-9. Tidak ada keranjang, harga, stok, komentar, atau akun pengunjung.  
BR-10. Satu admin; tidak ada undangan anggota. **Asumsi A1.**  
BR-11. **Asumsi A4:** perubahan teks beranda/tentang/kontak hanya lewat CMS, bukan file di git oleh admin.  
BR-12. Tautan eksternal dibuka di tab baru dan tidak divalidasi hidup (tidak ada crawler tautan). **Asumsi.**  
BR-13. Tidak ada alur persetujuan berjenjang. Simpan = berlaku sesuai status yang dipilih.

Tidak ada rumus keuangan. SLA publik: lihat NFR di FSD (usulan, bukan kontrak hosting).

---

## 9. Kriteria penerimaan — Given / When / Then

Setiap Must punya AC. Should yang diasumsikan ikut agar UAT tidak ambigu. ID AC dipakai ulang di FSD dan UAT.

### 9.1 Publik

**AC-P01 — Beranda tampil** (US-P01, M2)  
Given pengunjung membuka URL beranda  
When halaman selesai dimuat  
Then mereka melihat nama tampil pemilik, ringkasan peran, dan tautan ke Tentang, Daftar karya, dan Kontak  
And tidak melihat karya berstatus draf

**AC-P02 — Karya unggulan** (US-P01, S2)  
Given ada 0 sampai 6 karya `published` dan `featured`  
When pengunjung membuka beranda  
Then hanya karya itu yang tampil sebagai unggulan, mengikuti urutan tampil  
And jika 0 unggulan, beranda tetap utuh tanpa kartu kosong yang mengira error

**AC-P03 — Tentang** (US-P02, M3)  
Given admin telah mengisi konten Tentang (atau konten masih kosong — edge)  
When pengunjung membuka Tentang  
Then mereka melihat konten yang disimpan; jika kosong, halaman menjelaskan bahwa profil belum diisi, bukan error server

**AC-P04 — Daftar hanya terbit** (US-P03, US-P08, M4, M7)  
Given campuran karya draf dan terbit  
When pengunjung membuka daftar karya  
Then hanya terbit yang tampil  
And urutan sesuai BR-5

**AC-P05 — Daftar kosong** (M4)  
Given tidak ada karya terbit  
When pengunjung membuka daftar karya  
Then mereka melihat empty state yang ramah dan tautan ke Tentang atau Kontak  
And bukan tabel rusak atau error 500

**AC-P06 — Filter kategori** (US-P04, S1)  
Given karya terbit dengan kategori berbeda  
When pengunjung memilih satu kategori  
Then daftar hanya menampilkan kategori itu  
When mereka menghapus filter  
Then semua karya terbit tampil lagi

**AC-P07 — Detail terbit** (US-P05, M5)  
Given karya terbit dengan slug diketahui  
When pengunjung membuka URL detail  
Then judul, deskripsi, media yang ada, tautan, dan kategori tampil  
And elemen SEO dasar (title/meta) sesuai yang disimpan atau fallback FSD

**AC-P08 — Detail draf tertutup** (US-P08, M7)  
Given karya draf dengan slug `contoh-draf`  
When pengunjung membuka URL detail slug itu (tanpa sesi admin)  
Then respons setara tidak ditemukan (404)  
And isi draf tidak bocor di HTML

**AC-P09 — Tautan eksternal** (US-P06, M5)  
Given detail karya punya satu atau lebih URL  
When pengunjung mengaktifkan tautan  
Then URL terbuka di tab baru (`rel` aman: noopener)  
And jika tidak ada tautan, blok tautan disembunyikan, bukan tautan kosong

**AC-P10 — Kontak** (US-P07, M6)  
Given admin mengisi minimal satu kanal kontak  
When pengunjung membuka Kontak  
Then kanal yang terisi tampil sebagai tautan yang bisa diaktifkan  
And kanal kosong tidak tampil sebagai label tanpa nilai

**AC-P11 — Kontak kosong** (M6)  
Given belum ada kanal kontak  
When pengunjung membuka Kontak  
Then empty state ramah, bukan formulir rusak

**AC-P12 — 404** (US-P09, S7)  
Given slug tidak ada  
When pengunjung membuka URL detail itu  
Then halaman 404 dengan tautan ke daftar karya dan beranda  
And tidak menampilkan jejak error teknis

**AC-P13 — Navigasi** (M1)  
Given pengunjung di salah satu halaman publik  
When mereka memakai navigasi utama  
Then mereka mencapai kelima halaman tanpa tautan mati

**AC-P14 — SEO dokumen publik** (M15, US-P10)  
Given karya terbit dengan meta judul dan deskripsi  
When HTML detail dimuat  
Then `title` dan meta description sesuai nilai tersimpan (dipotong aman sesuai FSD)  
And jika meta kosong, fallback ke judul karya dan ringkasan deskripsi

### 9.2 CMS — autentikasi

**AC-A01 — Login sukses** (US-A01, M8)  
Given admin punya kredensial sah  
When mereka mengirim formulir login yang valid  
Then mereka masuk ke panel CMS  
And pengunjung tanpa sesi yang membuka URL CMS dialihkan ke login

**AC-A02 — Login gagal** (M8)  
Given kredensial salah  
When formulir login dikirim  
Then pesan gagal generik (tidak menyebut apakah email atau kata sandi yang salah)  
And sesi admin tidak dibuat

**AC-A03 — Logout** (US-A02, M16)  
Given admin sedang masuk  
When mereka logout  
Then sesi berakhir  
And URL CMS berikutnya meminta login lagi

**AC-A04 — Sesi kedaluwarsa** (M16)  
Given sesi admin sudah tidak berlaku  
When mereka mengirim aksi ubah karya  
Then aksi ditolak  
And mereka diarahkan ke login tanpa kehilangan penjelasan bahwa sesi habis

### 9.3 CMS — karya

**AC-A05 — Buat draf** (US-A03, US-A04, M9, M13)  
Given admin masuk  
When mereka membuat karya dengan field wajib draf dan status draf  
Then karya tersimpan  
And tidak tampil di daftar publik

**AC-A06 — Validasi buat gagal** (M9, M17)  
Given admin masuk  
When mereka menyimpan karya tanpa judul  
Then sistem menolak  
And menandai field yang gagal  
And tidak membuat baris karya

**AC-A07 — Terbit sukses** (US-A05, M13, BR-7)  
Given draf memenuhi field wajib terbit  
When admin menyimpan status terbit  
Then karya tampil di daftar publik pada urutan yang benar  
And detail publik dapat dibuka lewat slug

**AC-A08 — Terbit ditolak** (M13, M17)  
Given draf belum punya field wajib terbit (contoh: slug kosong — lihat FSD)  
When admin memilih terbit  
Then status tetap draf  
And pesan menjelaskan field mana yang kurang

**AC-A09 — Unpublish** (US-A06, M13)  
Given karya terbit  
When admin mengubah ke draf dan menyimpan  
Then karya hilang dari daftar dan detail publik (404)  
And masih ada di daftar CMS

**AC-A10 — Ubah karya** (US-A07, M10)  
Given karya ada  
When admin mengubah deskripsi dan menyimpan  
Then nilai baru tampil di CMS  
And jika status terbit, nilai baru tampil di publik  
And jika slug berubah, URL lama tidak membuka konten (404 atau pengalihan — **keputusan terbuka D5**)

**AC-A11 — Hapus** (US-A08, M11)  
Given karya ada  
When admin menghapus dan mengonfirmasi  
Then karya hilang dari CMS dan publik  
When mereka membatalkan konfirmasi  
Then karya tidak berubah

**AC-A12 — Unggah media sah** (US-A09, M12)  
Given admin di formulir karya  
When mereka mengunggah gambar dengan tipe dan ukuran sah  
Then gambar tersimpan dan tampil sebagai sampul atau galeri sesuai pilihan

**AC-A13 — Unggah media ditolak** (M12, M17)  
Given berkas bukan tipe yang diizinkan atau melebihi ukuran  
When unggah dikirim  
Then sistem menolak  
And tidak menyimpan berkas  
And pesan menjelaskan tipe/ukuran yang diizinkan (tanpa path server)

**AC-A14 — Ganti/hapus media** (US-A10, M12)  
Given karya punya sampul  
When admin menghapus sampul dan menyimpan  
Then sampul tidak tampil di CMS  
And publik (jika terbit) tidak menampilkan gambar lama

**AC-A15 — Urutan** (US-A11, M14)  
Given dua karya terbit dengan urutan 1 dan 2  
When admin menukar angka urutan dan menyimpan  
Then daftar publik mengikuti urutan baru

**AC-A16 — SEO field** (US-A12, M15)  
Given admin mengisi slug unik, meta judul, meta deskripsi  
When karya diterbitkan  
Then HTML publik memakai nilai itu sesuai AC-P14

**AC-A17 — Slug duplikat** (M15, M17)  
Given slug `abc` sudah dipakai karya lain  
When admin menyimpan slug `abc`  
Then simpan ditolak  
And slug lama tidak tertimpa

**AC-A18 — Daftar CMS** (US-A13)  
Given campuran draf dan terbit  
When admin membuka daftar CMS  
Then keduanya tampil dengan status yang jelas  
And aksi ubah/hapus tersedia

**AC-A19 — CMS tertutup** (M8)  
Given pengunjung tanpa sesi  
When mereka meminta URL buat/ubah/hapus/unggah  
Then ditolak (login)  
And tidak ada data draf di respons

**AC-A20 — Konten halaman statis** (US-A14, S3)  
Given admin masuk  
When mereka mengubah ringkasan beranda, isi Tentang, atau kanal Kontak dan menyimpan  
Then halaman publik menampilkan nilai baru setelah muat ulang

**AC-A21 — Unggulan** (US-A15, S2)  
Given admin menandai 7 karya sebagai unggulan  
When mereka menyimpan  
Then sistem menolak kelebihan **atau** hanya 6 urutan teratas yang tampil di beranda — **keputusan terbuka D6**; draf spek memilih: tolak simpan jika featured > 6, pesan jelas

**AC-A22 — Audit** (US-A16, S5)  
Given admin menerbitkan atau menghapus karya  
When aksi sukses  
Then satu baris audit tercatat (waktu UTC, aksi, identitas karya, admin)  
And pengunjung tidak bisa membaca audit

**AC-A23 — Double submit** (M9, M17)  
Given admin menekan simpan dua kali cepat  
When permintaan ganda terjadi  
Then hanya satu karya baru yang terbentuk (idempoten atau tombol simpan terkunci saat proses)

---

## 10. Metrik keberhasilan (usulan — asumsi)

Tidak ada baseline. Angka di bawah usulan, bukan KPI yang sudah disetujui.

| Metrik | Usulan v1 | Cara cek |
| --- | --- | --- |
| Recruiter mencapai detail karya dalam 2 klik dari beranda | Ya | UAT manual |
| Waktu unggah karya baru (draf lengkap) oleh admin | ≤ 10 menit | UAT |
| Draf bocor ke publik | 0 | QA + Security |
| CMS tanpa login | 0 endpoint mutasi | Security |
| Empty/404/error punya jalur kembali | 100% halaman in-scope | UAT |

---

## 11. Batasan, risiko, ketergantungan

### 11.1 Batasan

- Tidak menulis kode pada tugas spek ini.
- Tidak ada brand, stack, domain.
- Satu komputer OpenBot; rilis produksi butuh gerbang Security + QA + persetujuan pengguna.
- Tidak menambah layanan berbayar tanpa persetujuan pengguna.

### 11.2 Risiko bisnis

| Risiko | Dampak | Mitigasi spek |
| --- | --- | --- |
| Spek disetujui tanpa isi karya nyata | Situs kosong saat rilis | Empty state wajib (AC-P05, AC-P11) |
| Admin terkunci tanpa reset password | CMS tidak terpakai | Keputusan terbuka D3; prosedur operasional |
| Recruiter mengharapkan blog/CV | Ekspektasi salah | Non-goals eksplisit; Tentang + tautan opsional |
| Unggah gambar disalahgunakan | Penyimpanan / XSS | Validasi tipe/ukuran; bukan HTML bebas (A8) |
| Stack/domain belum dipilih | Implementasi tertahan | Keputusan terbuka; bukan blocker spek |

### 11.3 Ketergantungan

- Persetujuan pengguna atas PRD + FSD sebelum desain/implementasi.
- Setelah disetujui: UI Engineer (UX/UI, bukan visual final di tugas ini) ↔ Software Engineer → Security & QA → DevOps.
- Tugas ini **tidak** mendelegasikan implementasi.

---

## 12. Keputusan terbuka

| ID | Pertanyaan | Pilihan yang terlihat | Rekomendasi spek (tidak mengikat) |
| --- | --- | --- | --- |
| D1 | Domain & hosting | belum ada | DevOps setelah spek + gerbang mutu |
| D2 | Stack | belum ada | Software Engineer usulkan setelah spek disetujui |
| D3 | Lupa kata sandi | Could / prosedur manual | v1: akun awal di-set saat provision; reset manual |
| D4 | Formulir kontak kirim email | tautan saja vs form+email | v1 Must: tautan kanal (A9) |
| D5 | Slug berubah | 404 vs redirect 301 | Redirect 301 jika ingin tautan recruiter tidak putus |
| D6 | Lebih dari 6 unggulan | tolak vs potong | Tolak simpan |
| D7 | Bahasa situs default | ID vs EN | ID untuk chrome UI; konten karya boleh EN |
| D8 | Nama tampil & headline pasti | belum ada | Admin isi di CMS; jangan hardcode di spek sebagai fakta |
| D9 | Analitik | tidak vs self-hosted vs pihak ketiga | Tidak di Must (A18) |
| D10 | Pratinjau draf | hanya CMS vs token pratinjau | Hanya CMS di v1 |
| D11 | Hapus media fisik vs orphan | hapus berkas vs tandai | Hapus berkas yang tidak dirujuk karya lain |
| D12 | Autentikasi 2FA | tidak vs opsional | Tidak Must; Security boleh mengusulkan Should |
| D13 | Batas ukuran gambar 5 MB | angka A16 | Pengguna boleh mengubah sebelum implementasi |
| D14 | Apakah filter kategori Must | S1 | Naikkan ke Must jika Amanaia menarget dua jalur karier secara setara |

---

## 13. UAT — ceklis penerimaan bisnis

UAT dijalankan setelah implementasi, bukan sekarang. Daftar ini menyelaraskan AC.

1. Pengunjung: beranda → tentang → daftar → detail terbit → tautan eksternal → kontak.  
2. Pengunjung: URL draf dan slug acak → 404, tidak ada isi draf.  
3. Pengunjung: daftar kosong dan kontak kosong → empty state.  
4. Admin: login salah / benar / logout / sesi habis.  
5. Admin: buat draf → cek tidak publik → lengkapi → terbit → cek publik dan urutan.  
6. Admin: unpublish → 404 publik → terbit ulang.  
7. Admin: unggah gambar sah / ditolak tipe / ditolak ukuran / hapus sampul.  
8. Admin: slug duplikat ditolak; SEO meta tampil di HTML.  
9. Admin: hapus dengan batal vs konfirmasi.  
10. Admin: ubah Tentang/Kontak → tercermin di publik (jika S3 disetujui).  
11. Admin tanpa login tidak bisa membuka CMS.  
12. Karya unggulan: 0, 1, 6, dan percobaan 7 (D6).

---

## 14. Change control

Perubahan scope setelah persetujuan dicatat sebagai change request: dampak ke UI, arsitektur, keamanan, QA, jadwal; butuh persetujuan pengguna. Ambiguitas baru dikembalikan ke Bisnis Analis, tidak diisi diam-diam oleh implementasi.

---

## 15. Definition of done spek (tugas ini)

- PRD memuat MoSCoW, user stories, journey, AC Given-When-Then.  
- FSD memuat per layar, validasi field, RBAC, sukses/gagal/edge, notifikasi/audit, NFR.  
- Nama proyek dan path folder tercantum.  
- Asumsi dan keputusan terbuka tertandai.  
- Tidak ada kode, tidak ada desain visual final, tidak ada pesan ke UI Engineer / Software Engineer untuk implementasi.  
- Spek **belum** DoD produk: menunggu persetujuan pengguna.
