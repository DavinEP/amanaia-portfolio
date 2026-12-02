# DESIGN — Amanaia Portfolio

**Proyek:** Amanaia Portfolio  
**Folder target:** `C:\Users\davin.ega\OpenBot\Shared\gde-portfolio`  
**Dokumen ini:** `C:\Users\davin.ega\OpenBot\Shared\gde-portfolio\docs\DESIGN.md`  
**Acuan:** `docs/PRD.md` v0.3, `docs/FSD.md` v0.3  
**Mockup:** `docs/mockups/`  
**Bahasa chrome UI:** Indonesia  
**Versi:** 0.2 — disetujui pengguna 2 Des 2026 («setujui, lanjutkan»)  
**Pemilik desain:** UI Engineer (Engineering Squad)  
**Tanggal:** 2 Desember 2026  

Status: **disetujui untuk implementasi**. Pengguna: «setujui, lanjutkan». Kode produksi boleh dimulai.

Isi karya dan visual di mockup adalah **contoh asli** (SVG/CSS), bukan foto atau copy dari situs referensi.

---

## 1. Pilihan desain (UI Engineer)

**v0.1 Amanaia Ink ditolak pengguna** (krem, serif Fraunces, kartu inisial BA/SW/LN). Pengguna mengirim referensi [jameskle.com/data-portfolio](https://jameskle.com/data-portfolio) dan menilai itu lebih modern. Palet dan tipografi v0.1 **diganti** atas permintaan itu.

**Bukan salinan:** tidak memakai foto, slogan, nama, atau layout 1:1 dari referensi. Yang diadaptasi: hero full-bleed + overlay judul sans besar, halaman putih kontras tinggi, indeks kiri uppercase, kartu karya = visual besar dengan judul putih di gambar.

| Keputusan | v0.2 (sekarang) | v0.1 (diganti) |
| --- | --- | --- |
| Nama sistem | **Amanaia Clear** | Amanaia Ink |
| Arah | Modern editorial, foto/visual penuh, whitespace | Kertas hangat + serif |
| Latar | Putih `#FFFFFF` | Krem `#F7F3EC` |
| Teks | Hampir hitam `#111111` | Navy `#1A2332` |
| Aksen | Teal `#0F6E6E` (tautan, kicker) | Terracotta `#8B3E22` |
| Tipografi | Outfit (sans, judul uppercase) | Fraunces + Source Sans 3 |
| Karya | Kartu visual 16/10, judul overlay putih | Kartu cream + inisial |
| Nav beranda | Transparan di atas hero | Sticky krem |
| Nav dalam | Indeks kiri uppercase, aktif tebal | Nav atas |
| Radius | 0–2px (tajam) | 4–8px |
| CMS | Putih + rail gelap, densitas tinggi | Token krem yang sama |

Mode gelap: tidak di v1 (PRD C3). Gerak: 150–200 ms; `prefers-reduced-motion: reduce` mematikan transisi.

---

## 2. Design tokens

Nilai mentah hanya di token.

### 2.1 Warna semantik

| Token | Nilai | Pakai |
| --- | --- | --- |
| `--color-bg` | `#FFFFFF` | Latar halaman |
| `--color-surface` | `#FFFFFF` | Kartu, panel, input |
| `--color-surface-muted` | `#F4F4F4` | Skeleton, zebra, chip netral |
| `--color-ink` | `#111111` | Teks utama |
| `--color-ink-muted` | `#5A5A5A` | Meta, helper, nav non-aktif |
| `--color-line` | `#E6E6E6` | Border |
| `--color-accent` | `#0F6E6E` | Tautan, kicker section |
| `--color-accent-hover` | `#0A5252` | Hover aksen |
| `--color-accent-soft` | `#E7F3F3` | Chip / hover lembut |
| `--color-focus` | `#005FCC` | Cincin fokus |
| `--color-success` | `#067647` | Status terbit |
| `--color-success-soft` | `#E6F4EC` | Badge terbit |
| `--color-danger` | `#B42318` | Hapus, error |
| `--color-danger-soft` | `#FEE4E2` | Alert |
| `--color-warning` | `#854D0E` | Peringatan |
| `--color-on-accent` | `#FFFFFF` | Teks di tombol / overlay |
| `--color-hero` | `#0B1C28` | Lapisan hero (bukan foto referensi) |
| `--color-scrim` | `rgba(0,0,0,0.55)` | Overlay judul di visual |

**Draft badge:** muted. **Terbit:** success. **Unggulan:** tidak butuh warna ketiga (posisi di grid).

### 2.2 Kontras (WCAG 2.1 AA)

| Pasangan | Perkiraan rasio | Lulus |
| --- | --- | --- |
| `--color-ink` di `--color-bg` | ~18:1 | ✓ |
| `--color-ink-muted` di `--color-bg` | ~7:1 | ✓ |
| `--color-accent` di `--color-bg` | ~6.1:1 | ✓ tautan |
| `--color-on-accent` di `--color-accent` | ~5.5:1 | ✓ tombol |
| Putih di `--color-scrim` (≥ 0.55 hitam) | ≥ 8:1 | ✓ overlay judul |
| Putih di `--color-hero` | ≥ 12:1 | ✓ nav hero |
| `--color-focus` vs putih | ≥ 3:1 | ✓ cincin |

Disabled: opacity 0.45 **plus** `disabled`. Overlay judul: selalu di atas gradien gelap, bukan teks putih di foto terang tanpa scrim.

### 2.3 Tipografi

| Token | Nilai |
| --- | --- |
| `--font-display` | `"Outfit", "Segoe UI", system-ui, sans-serif` |
| `--font-sans` | `"Outfit", "Segoe UI", system-ui, sans-serif` |
| `--font-mono` | `ui-monospace, "Cascadia Code", Consolas, monospace` |

Satu keluarga sans. Judul hero/nav: uppercase, `letter-spacing: 0.12–0.2em`, weight 700–800. Body: sentence case, weight 400.

| Token | Size / line / weight | Pakai |
| --- | --- | --- |
| `--text-xs` | 0.75rem / 1.4 / 600 | Badge, counter, subtitle kartu |
| `--text-sm` | 0.8125rem / 1.45 / 500 | Nav indeks, helper |
| `--text-md` | 1rem / 1.6 / 400 | Body, form |
| `--text-lg` | 1.125rem / 1.45 / 600 | Subjudul |
| `--text-xl` | 1.5rem / 1.2 / 700 | Judul halaman dalam |
| `--text-2xl` | 2rem / 1.15 / 700 | CMS h1 |
| `--text-hero` | clamp(2.2rem, 7vw, 4.5rem) / 1.05 / 800 | Overlay beranda |

Prosa max 60ch. Judul 120 karakter wrap di detail; di kartu overlay clamp 2 baris + `title`.

### 2.4 Spacing, radius, elevasi

| Token | Nilai |
| --- | --- |
| `--space-1` … `--space-8` | 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 px |
| `--radius-sm` | 0 |
| `--radius-md` | 2px |
| `--shadow-card` | none (tepi foto yang bekerja) |
| `--shadow-modal` | `0 16px 48px rgba(17,17,17,0.18)` |
| `--z-header` | 40 |
| `--z-nav-mobile` | 50 |
| `--z-modal` | 60 |
| `--z-toast` | 70 |
| `--focus-ring` | `0 0 0 2px #fff, 0 0 0 4px var(--color-focus)` |
| `--index-w` | 13.5rem |

Gambar: aspect-ratio `16 / 10` sampul daftar; hero `min-height: 100svh`. Visual mockup = SVG/CSS asli (peta proses, grid, node) — **bukan** aset situs referensi. Produksi: foto milik Amanaia dengan scrim yang sama.

### 2.5 Ikon

Garis 1.5px, 20px. Favicon: “A” putih di `--color-hero`.

---

## 3. Arsitektur informasi

Sitemap URL (asumsi A11) tidak berubah: `/` `/tentang` `/karya` `/karya/{slug}` `/kontak` + CMS `/admin/*`. Draf publik = 404 identik.

### 3.2 Navigasi

**Beranda:** header transparan di atas hero. Wordmark kiri, tautan kanan uppercase. CTA outline “Kontak”. Mobile: Menu (dialog). Skip link pertama.

**Halaman dalam (Tentang, Karya, Detail, Kontak, 404):** desktop ≥ 960px indeks kiri sticky, uppercase, `letter-spacing`. Aktif: `aria-current="page"` + `font-weight: 800` + hitam (bukan hanya warna). Non-aktif: `--color-ink-muted`. Mobile: header + Menu, indeks tersembunyi.

**CMS:** rail kiri gelap desktop; bar atas mobile. Tanpa tautan CMS di footer publik.

### 3.3 Hierarki beranda

1. Hero full-bleed (visual asli + scrim)  
2. Overlay: peran (kicker) + judul sans besar (bukan slogan referensi)  
3. CTA: Karya, Tentang, Kontak  
4. Di bawah lipatan: karya unggulan sebagai **kartu visual besar** (0 unggulan → section disembunyikan)  
5. Footer minimal di halaman dalam; beranda boleh tanpa footer berat

Satu klik ke daftar karya. Kartu unggulan = dua klik ke detail.

---

## 4. User flow (desain)

Tidak berubah dari v0.1 (PRD 7). Pengunjung: Beranda → Karya/Tentang/Kontak → detail terbit; slug draf/salah → 404. Admin: login → daftar → editor → draf/terbit/hapus dengan konfirmasi.

---

## 5. Breakpoint & layout

| Nama | Lebar | Perilaku |
| --- | --- | --- |
| mobile | &lt; 720px | 1 kolom; Menu; kartu penuh lebar; CMS stack |
| tablet | 720–959px | Nav atas; 1–2 kolom kartu |
| desktop | ≥ 960px | Indeks kiri; 2 kolom kartu visual; CMS rail 13.5rem |

Kartu: `repeat(auto-fill, minmax(280px, 1fr))` — lebih besar dari v0.1.  
Form CMS: `minmax(0,1fr) 20rem`.  
Overflow horizontal dilarang dari 320px.

---

## 6. UI states

Sama dengan v0.1 (loading skeleton, empty + CTA, error inline, 5xx banner, disabled simpan, focus-visible, dialog Esc, toast). Perbedaan visual:

| State | v0.2 |
| --- | --- |
| hover kartu | scrim sedikit lebih gelap; jangan andalkan hover untuk aksi |
| missing image | visual cadangan kategori (bukan inisial BA/SW/LN) + alt teks |
| loading | skeleton abu `#F4F4F4`, `aria-busy` |
| empty | putih, judul, 1 kalimat, CTA outline |

Empty copy dan 404 copy tidak berubah.

---

## 7. Aksesibilitas (WCAG 2.1 AA)

Tetap: `lang="id"`, landmark, satu `h1`, label terlihat, filter `radiogroup`, status berteks, dialog focus trap, Menu `aria-expanded`, tautan eksternal `noopener` + “(tab baru)”, target 44px, `prefers-reduced-motion`.

Tambahan v0.2:

- Teks di atas visual **wajib** scrim; jangan andalkan foto gelap.  
- Nav hero: kontras putih vs scrim, bukan vs foto mentah.  
- Indeks kiri: current state tidak hanya warna (weight + `aria-current`).

---

## 8. Microcopy (chrome)

Tidak berubah (login gagal generik, sesi habis, terbit ditolak, slug duplikat, unggah 5 MB, hapus dengan judul, featured max 6, skip “Langsung ke isi”).

Judul hero contoh (bukan fakta, bukan slogan referensi): **Dari kebutuhan ke spesifikasi.**

---

## 9. Kontrak komponen (usulan — setelah desain disetujui)

Tidak berubah secara API. **`WorkCard`**: `coverUrl` kini utama; fallback visual kategori jika kosong — **bukan** inisial dua huruf. **`HomeHero`**: overlay di atas `heroVisual` (media atau slot SVG). **`SiteChrome`**: `variant: 'overlay' | 'index'`.

---

## 10. Pemetaan layar → mockup

File path sama seperti v0.1 (`docs/mockups/*.html`). Katalog: `docs/mockups/index.html`.

---

## 11. Isi contoh di mockup (bukan fakta)

- Nama: Amanaia  
- Peran: Business analyst  
- Karya contoh: “Pemetaan proses onboarding nasabah”, “Spesifikasi portal mitra”, “Workshop prioritas backlog”  
- Visual: SVG proses/grid buatan mockup, bukan foto stok dan bukan aset referensi  

---

## 12. Yang tidak dikunci

Domain, stack, hosting, 301 vs 404 slug, pratinjau draf, mode gelap, form email. Foto hero produksi: milik Amanaia, dengan scrim token.

---

## 13. Definition of done desain (tugas ini)

- Token v0.2, IA, flow, states, a11y, kontrak tertulis.  
- Mockup HTML satu bahasa visual (publik + CMS).  
- Verifikasi overflow dicatat di §14.  
- Pengguna belum setuju → tidak produksi, tidak message Software Engineer.

---

## 14. Hasil verifikasi visual

Dicek 2 Desember 2026 di browser OpenBot, `http://127.0.0.1:8765/?v=2`.

| Viewport | Hasil |
| --- | --- |
| Desktop ~1265×800 | 17 halaman: `overflowX` ≤ 0 (tidak ada gulir horizontal). Satu `h1`, `lang=id`. Filter: 1 kartu terlihat, 2 tersembunyi. |
| Mobile ~375×844 | Beranda, karya, detail, kontak, 404, login, daftar CMS, editor: `overflowX` ≤ 0. Menu buka; Esc menutup menu dan dialog hapus. |

**Keyboard:** skip-link, Menu, filter radiogroup, dialog Esc. Tidak diuji pembaca layar. Visual mockup = CSS/SVG asli, bukan aset referensi.

**Tidak dicek:** scan kontras otomatis (rasio di §2.2); foto produksi Amanaia (belum ada).

Cuplikan: `docs/mockups/evidence/v02-beranda-desktop.png`, `v02-karya-desktop.png`, `v02-cms-editor-desktop.png`.
