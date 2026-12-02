import { formatJakarta } from "../lib/time.js";
import { categoryLabel, LIMITS } from "../lib/validate.js";
import type { AuditEvent, PortfolioItem, SiteContent } from "../types/models.js";
import { Alert, Document, mediaSrc, SkipLink } from "./chrome.js";

function CmsShell(props: {
  current: "dasbor" | "karya" | "situs" | "audit";
  csrf: string;
  children: unknown;
  toast?: string;
}) {
  return (
    <Document title="CMS Amanaia" cms>
      <div class="cms-shell">
        <aside class="cms-side">
          <a class="wordmark" href="/admin">
            Amanaia CMS
          </a>
          <nav aria-label="CMS">
            <a href="/admin" aria-current={props.current === "dasbor" ? "page" : undefined}>
              Dasbor
            </a>
            <a href="/admin/karya" aria-current={props.current === "karya" ? "page" : undefined}>
              Karya
            </a>
            <a href="/admin/situs" aria-current={props.current === "situs" ? "page" : undefined}>
              Konten situs
            </a>
            <a href="/admin/audit" aria-current={props.current === "audit" ? "page" : undefined}>
              Audit
            </a>
            <form method="post" action="/admin/logout">
              <Csrf token={props.csrf} />
              <button class="btn btn--ghost" type="submit" style="color:#fff;border-color:rgba(255,255,255,.4);margin-top:1rem">
                Keluar
              </button>
            </form>
          </nav>
        </aside>
        <div>
          <div class="cms-top">
            <strong>Amanaia CMS</strong>
            <a class="btn btn--ghost" href="/admin/karya">
              Karya
            </a>
          </div>
          <SkipLink />
          <main class="cms-main" id="isi">
            {props.children}
          </main>
        </div>
      </div>
      {props.toast ? (
        <div class="toast" role="status">
          {props.toast}
        </div>
      ) : null}
      <script src="/nav.js"></script>
    </Document>
  );
}

function Csrf(props: { token: string }) {
  return <input type="hidden" name="csrf" value={props.token} />;
}

export function LoginPage(props: { error?: string; expired?: boolean }) {
  return (
    <Document title="Masuk — CMS Amanaia" cms>
      <SkipLink />
      <main class="login-card" id="isi">
        <p class="kicker">CMS</p>
        <h1>Masuk</h1>
        <p class="muted">Satu akun admin. Tidak ada tautan daftar atau lupa kata sandi di v1.</p>
        {props.expired ? <Alert>Sesi berakhir, masuk lagi.</Alert> : null}
        {props.error ? <Alert>{props.error}</Alert> : null}
        <form method="post" action="/admin/login" data-lock>
          <div class="field">
            <label for="loginId">Email</label>
            <input id="loginId" name="loginId" type="email" autocomplete="username" required maxlength={254} />
          </div>
          <div class="field">
            <label for="password">Kata sandi</label>
            <input
              id="password"
              name="password"
              type="password"
              autocomplete="current-password"
              required
              maxlength={128}
            />
          </div>
          <button class="btn" type="submit">
            Masuk
          </button>
        </form>
      </main>
      <script src="/nav.js"></script>
    </Document>
  );
}

export function DashboardPage(props: {
  csrf: string;
  counts: { published: number; draft: number; featured: number };
  toast?: string;
}) {
  return (
    <CmsShell current="dasbor" csrf={props.csrf} toast={props.toast}>
      <h1>Dasbor</h1>
      <div class="stat-row">
        <div class="stat">
          <span class="muted">Terbit</span>
          <strong>{String(props.counts.published)}</strong>
        </div>
        <div class="stat">
          <span class="muted">Draf</span>
          <strong>{String(props.counts.draft)}</strong>
        </div>
        <div class="stat">
          <span class="muted">Unggulan</span>
          <strong>{`${props.counts.featured} / 6`}</strong>
        </div>
      </div>
      <p class="cta-row" style="margin-top:1.5rem">
        {props.counts.published + props.counts.draft === 0 ? (
          <a class="btn" href="/admin/karya/baru">
            Buat karya
          </a>
        ) : (
          <a class="btn" href="/admin/karya/baru">
            Buat karya
          </a>
        )}
        <a class="btn btn--ghost" href="/admin/situs" style="color:#111;border-color:#111">
          Ubah beranda &amp; kontak
        </a>
      </p>
    </CmsShell>
  );
}

export function CmsListPage(props: { csrf: string; items: PortfolioItem[]; toast?: string }) {
  return (
    <CmsShell current="karya" csrf={props.csrf} toast={props.toast}>
      <div class="label-row">
        <h1>Karya</h1>
        <a class="btn" href="/admin/karya/baru">
          Buat karya
        </a>
      </div>
      {props.items.length === 0 ? (
        <div class="empty">
          <h2>Belum ada karya</h2>
          <p>Buat draf pertama. Draf tidak tampil di situs publik.</p>
          <p>
            <a class="btn" href="/admin/karya/baru">
              Buat karya
            </a>
          </p>
        </div>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Judul</th>
              <th>Status</th>
              <th>Kategori</th>
              <th>Urutan</th>
              <th>Unggulan</th>
              <th>Diubah</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {props.items.map((item) => (
              <tr>
                <td data-label="Judul">{item.title}</td>
                <td data-label="Status">
                  <span class={item.status === "published" ? "badge badge--live" : "badge badge--draft"}>
                    {item.status === "published" ? "Terbit" : "Draf"}
                  </span>
                </td>
                <td data-label="Kategori">{categoryLabel(item.category)}</td>
                <td data-label="Urutan">{String(item.displayOrder)}</td>
                <td data-label="Unggulan">{item.featured ? "Ya" : "Tidak"}</td>
                <td data-label="Diubah">{formatJakarta(item.updatedAt)}</td>
                <td data-label="Aksi" class="row-actions">
                  <a class="btn btn--ghost" href={`/admin/karya/${item.id}`} style="color:#111;border-color:#111">
                    Ubah
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </CmsShell>
  );
}

function Field(props: {
  id: string;
  label: string;
  error?: string;
  counter?: string;
  children: unknown;
}) {
  return (
    <div class={props.error ? "field field--error" : "field"}>
      <div class="label-row">
        <label for={props.id}>{props.label}</label>
        {props.counter ? <span class="counter">{props.counter}</span> : null}
      </div>
      {props.children}
      {props.error ? (
        <p class="field-error" id={`${props.id}-err`}>
          {props.error}
        </p>
      ) : null}
    </div>
  );
}

export function EditorPage(props: {
  csrf: string;
  item?: PortfolioItem;
  errors?: Record<string, string>;
  errorBanner?: string;
  warning?: string;
  toast?: string;
}) {
  const item = props.item;
  const title = item?.title ?? "";
  return (
    <CmsShell current="karya" csrf={props.csrf} toast={props.toast}>
      <h1>{item ? "Ubah karya" : "Buat karya"}</h1>
      {props.errorBanner ? <Alert>{props.errorBanner}</Alert> : null}
      {props.warning ? <p class="muted">{props.warning}</p> : null}
      <form
        class="form-grid"
        method="post"
        action={item ? `/admin/karya/${item.id}` : "/admin/karya"}
        enctype="multipart/form-data"
        data-lock
      >
        <Csrf token={props.csrf} />
        <div>
          <Field id="title" label="Judul" error={props.errors?.title} counter={`${title.length} / ${LIMITS.title}`}>
            <input id="title" name="title" value={title} maxlength={120} required />
          </Field>
          <Field id="slug" label="Slug" error={props.errors?.slug}>
            <input id="slug" name="slug" value={item?.slug ?? ""} maxlength={80} />
            <p class="helper">Huruf kecil, angka, dan tanda hubung. Wajib saat terbit.</p>
          </Field>
          <Field id="summary" label="Ringkasan" error={props.errors?.summary}>
            <textarea id="summary" name="summary" maxlength={280}>
              {item?.summary ?? ""}
            </textarea>
          </Field>
          <Field id="description" label="Deskripsi" error={props.errors?.description}>
            <textarea id="description" name="description" style="min-height:12rem">
              {item?.description ?? ""}
            </textarea>
            <p class="helper">Paragraf, heading, list, tautan https. Elemen terlarang dibuang saat simpan.</p>
          </Field>
          <Field id="cover" label="Sampul">
            {item?.coverMediaId ? <img src={mediaSrc(item.coverMediaId)!} alt="" style="max-width:12rem;margin-bottom:.5rem" /> : null}
            <div class="upload-box">
              <input id="cover" name="cover" type="file" accept="image/jpeg,image/png,image/webp" />
              <p class="helper">JPEG, PNG, atau WebP hingga 5 MB.</p>
            </div>
            {item?.coverMediaId ? (
              <label>
                <input type="checkbox" name="removeCover" value="1" /> Hapus sampul
              </label>
            ) : null}
          </Field>
          <Field id="gallery" label="Galeri" error={props.errors?.gallery}>
            <input id="gallery" name="gallery" type="file" accept="image/jpeg,image/png,image/webp" multiple />
            {item?.galleryMediaIds.length ? (
              <ul>
                {item.galleryMediaIds.map((id) => (
                  <li>
                    <img src={mediaSrc(id)!} alt="" style="max-width:8rem" />
                    <label>
                      <input type="checkbox" name="removeGallery" value={id} /> Hapus
                    </label>
                  </li>
                ))}
              </ul>
            ) : null}
          </Field>
          <div class="field">
            <span>Tautan</span>
            {[0, 1, 2, 3].map((i) => (
              <div class="panel">
                <Field id={`linkLabel${i}`} label="Label" error={props.errors?.[`links.${i}.label`]}>
                  <input id={`linkLabel${i}`} name={`linkLabel${i}`} value={item?.links[i]?.label ?? ""} maxlength={40} />
                </Field>
                <Field id={`linkUrl${i}`} label="URL" error={props.errors?.[`links.${i}.url`]}>
                  <input id={`linkUrl${i}`} name={`linkUrl${i}`} type="url" value={item?.links[i]?.url ?? ""} />
                </Field>
              </div>
            ))}
          </div>
        </div>
        <aside class="panel">
          <Field id="status" label="Status">
            <select id="status" name="status">
              <option value="draft" selected={item?.status !== "published"}>
                Draf
              </option>
              <option value="published" selected={item?.status === "published"}>
                Terbit
              </option>
            </select>
          </Field>
          <Field id="category" label="Kategori" error={props.errors?.category}>
            <select id="category" name="category">
              <option value="business-analysis" selected={item?.category === "business-analysis"}>
                Business analysis
              </option>
              <option value="software" selected={item?.category === "software"}>
                Software
              </option>
              <option value="lainnya" selected={!item || item.category === "lainnya"}>
                Lainnya
              </option>
            </select>
          </Field>
          <Field id="displayOrder" label="Urutan tampil" error={props.errors?.displayOrder}>
            <input id="displayOrder" name="displayOrder" type="number" value={String(item?.displayOrder ?? 100)} />
          </Field>
          <div class="field">
            <label>
              <input type="checkbox" name="featured" value="1" checked={item?.featured} /> Unggulan (maks. 6 terbit)
            </label>
            {props.errors?.featured ? <p class="field-error">{props.errors.featured}</p> : null}
          </div>
          <Field id="metaTitle" label="Meta judul">
            <input id="metaTitle" name="metaTitle" value={item?.metaTitle ?? ""} maxlength={70} />
          </Field>
          <Field id="metaDescription" label="Meta deskripsi">
            <textarea id="metaDescription" name="metaDescription" maxlength={160}>
              {item?.metaDescription ?? ""}
            </textarea>
          </Field>
          <button class="btn" type="submit">
            Simpan
          </button>
        </aside>
      </form>
      {item ? (
        <>
          <p style="margin-top:2rem">
            <button class="btn btn--danger" type="button" data-open-delete>
              Hapus karya
            </button>
          </p>
          <div class="dialog-backdrop" data-delete-modal>
            <div class="dialog" role="dialog" aria-labelledby="hapus-judul">
              <h2 id="hapus-judul">Hapus {item.title}?</h2>
              <p>Tidak ada keranjang sampah. Karya dan medianya hilang dari CMS dan publik.</p>
              <form method="post" action={`/admin/karya/${item.id}/hapus`} data-lock>
                <Csrf token={props.csrf} />
                <p class="cta-row">
                  <button class="btn btn--danger" type="submit">
                    Hapus
                  </button>
                  <button class="btn btn--ghost" type="button" data-cancel-delete style="color:#111;border-color:#111">
                    Batal
                  </button>
                </p>
              </form>
            </div>
          </div>
        </>
      ) : null}
    </CmsShell>
  );
}

export function SitePage(props: {
  csrf: string;
  site: SiteContent;
  errors?: Record<string, string>;
  toast?: string;
  warning?: string;
}) {
  const s = props.site;
  return (
    <CmsShell current="situs" csrf={props.csrf} toast={props.toast}>
      <h1>Konten situs</h1>
      {props.warning ? <p class="muted">{props.warning}</p> : null}
      <form method="post" action="/admin/situs" enctype="multipart/form-data" data-lock>
        <Csrf token={props.csrf} />
        <Field id="siteName" label="Nama situs" error={props.errors?.siteName}>
          <input id="siteName" name="siteName" value={s.siteName} required maxlength={60} />
        </Field>
        <Field id="ownerName" label="Nama tampil" error={props.errors?.ownerName}>
          <input id="ownerName" name="ownerName" value={s.ownerName} required maxlength={80} />
        </Field>
        <Field id="roleHeadline" label="Peran / kicker">
          <input id="roleHeadline" name="roleHeadline" value={s.roleHeadline} maxlength={120} />
        </Field>
        <Field id="tagline" label="Judul hero / tagline">
          <input id="tagline" name="tagline" value={s.tagline} maxlength={160} />
        </Field>
        <Field id="homeIntro" label="Intro beranda">
          <textarea id="homeIntro" name="homeIntro">
            {s.homeIntro}
          </textarea>
        </Field>
        <Field id="aboutBody" label="Tentang">
          <textarea id="aboutBody" name="aboutBody" style="min-height:12rem">
            {s.aboutBody}
          </textarea>
        </Field>
        <Field id="aboutPhoto" label="Foto tentang">
          {s.aboutPhotoMediaId ? <img src={mediaSrc(s.aboutPhotoMediaId)!} alt="" style="max-width:10rem" /> : null}
          <input id="aboutPhoto" name="aboutPhoto" type="file" accept="image/jpeg,image/png,image/webp" />
          {s.aboutPhotoMediaId ? (
            <label>
              <input type="checkbox" name="removeAboutPhoto" value="1" /> Hapus foto
            </label>
          ) : null}
        </Field>
        <Field id="skills" label="Keahlian (satu per baris)" error={props.errors?.skills}>
          <textarea id="skills" name="skills">
            {s.skills.join("\n")}
          </textarea>
        </Field>
        <Field id="cvUrl" label="URL CV" error={props.errors?.cvUrl}>
          <input id="cvUrl" name="cvUrl" type="url" value={s.cvUrl} />
        </Field>
        <Field id="contactEmail" label="Email" error={props.errors?.contactEmail}>
          <input id="contactEmail" name="contactEmail" type="email" value={s.contactEmail} />
        </Field>
        <Field id="contactLinkedIn" label="LinkedIn" error={props.errors?.contactLinkedIn}>
          <input id="contactLinkedIn" name="contactLinkedIn" type="url" value={s.contactLinkedIn} />
        </Field>
        <Field id="contactGitHub" label="GitHub" error={props.errors?.contactGitHub}>
          <input id="contactGitHub" name="contactGitHub" type="url" value={s.contactGitHub} />
        </Field>
        <Field id="contactOtherLabel" label="Kanal lain — label">
          <input id="contactOtherLabel" name="contactOtherLabel" value={s.contactOtherLabel} maxlength={40} />
        </Field>
        <Field id="contactOtherUrl" label="Kanal lain — URL" error={props.errors?.contactOtherUrl}>
          <input id="contactOtherUrl" name="contactOtherUrl" type="url" value={s.contactOtherUrl} />
        </Field>
        <Field id="defaultMetaTitle" label="Meta judul situs">
          <input id="defaultMetaTitle" name="defaultMetaTitle" value={s.defaultMetaTitle} maxlength={70} />
        </Field>
        <Field id="defaultMetaDescription" label="Meta deskripsi situs">
          <textarea id="defaultMetaDescription" name="defaultMetaDescription" maxlength={160}>
            {s.defaultMetaDescription}
          </textarea>
        </Field>
        <button class="btn" type="submit">
          Simpan
        </button>
      </form>
    </CmsShell>
  );
}

export function AuditPage(props: { csrf: string; events: AuditEvent[] }) {
  return (
    <CmsShell current="audit" csrf={props.csrf}>
      <h1>Audit</h1>
      {props.events.length === 0 ? (
        <div class="empty">
          <h2>Belum ada peristiwa</h2>
        </div>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Waktu</th>
              <th>Aksi</th>
              <th>Ringkasan</th>
            </tr>
          </thead>
          <tbody>
            {props.events.map((ev) => (
              <tr>
                <td data-label="Waktu">{formatJakarta(ev.at)}</td>
                <td data-label="Aksi">{ev.action}</td>
                <td data-label="Ringkasan">{ev.summary}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </CmsShell>
  );
}
