import { categoryLabel, fallbackMeta } from "../lib/validate.js";
import { formatJakarta } from "../lib/time.js";
import { contactChannels } from "../services/site.js";
import type { PortfolioItem, SiteContent } from "../types/models.js";
import {
  Document,
  EmptyState,
  InnerChrome,
  mediaSrc,
  MobileNav,
  SkipLink,
  WorkCard,
} from "./chrome.js";

export function HomePage(props: { site: SiteContent; featured: PortfolioItem[] }) {
  const title = props.site.defaultMetaTitle || props.site.siteName;
  const description = props.site.defaultMetaDescription || props.site.tagline;
  const heroTitle = props.site.tagline || props.site.ownerName;
  return (
    <Document title={title} description={description}>
      <SkipLink />
      <div class="home-stage">
        <header class="hero-header">
          <a class="wordmark" href="/">
            {props.site.siteName}
          </a>
          <button class="nav-toggle" type="button" data-nav-toggle aria-expanded="false" aria-controls="menu">
            Menu
          </button>
          <nav aria-label="Utama">
            <ul class="nav-list desktop-only">
              <li>
                <a href="/" aria-current="page">
                  Beranda
                </a>
              </li>
              <li>
                <a href="/tentang">Tentang</a>
              </li>
              <li>
                <a href="/karya">Karya</a>
              </li>
              <li>
                <a href="/kontak" class="btn btn--ghost">
                  Kontak
                </a>
              </li>
            </ul>
          </nav>
        </header>
        <MobileNav siteName={props.site.siteName} current="beranda" />
        <section class="hero-bleed" aria-label="Pengantar">
          <div class="visual visual--hero visual--dots" aria-hidden="true"></div>
          <div class="hero-copy" id="isi">
            {props.site.roleHeadline ? <p class="kicker">{props.site.roleHeadline}</p> : null}
            <h1>{heroTitle}</h1>
            {props.site.homeIntro ? <div class="lede" dangerouslySetInnerHTML={{ __html: props.site.homeIntro }} /> : null}
            <div class="cta-row">
              <a class="btn" href="/karya">
                Lihat karya
              </a>
              <a class="btn btn--ghost" href="/tentang">
                Tentang
              </a>
              <a class="btn btn--ghost" href="/kontak">
                Kontak
              </a>
            </div>
          </div>
        </section>
      </div>
      {props.featured.length > 0 ? (
        <main class="wrap section" aria-labelledby="unggulan-judul">
          <h2 id="unggulan-judul">Karya unggulan</h2>
          <div class="card-grid">
            {props.featured.map((item) => (
              <WorkCard item={item} />
            ))}
          </div>
        </main>
      ) : null}
      <script src="/nav.js"></script>
    </Document>
  );
}

export function AboutPage(props: { site: SiteContent }) {
  const empty = !props.site.aboutBody && props.site.skills.length === 0;
  const photo = mediaSrc(props.site.aboutPhotoMediaId);
  return (
    <Document title={`Tentang — ${props.site.siteName}`} description={props.site.tagline}>
      <InnerChrome site={props.site} current="tentang">
        <main id="isi">
          <div class="page-head">
            <p class="kicker">Profil</p>
            <h1>Tentang</h1>
          </div>
          {empty ? (
            <EmptyState
              title="Profil belum diisi"
              body="Halaman ini bukan error. Admin mengisi teks Tentang dari CMS."
            >
              <p>
                <a class="btn" href="/kontak">
                  Kontak
                </a>
              </p>
            </EmptyState>
          ) : (
            <div class="about-layout">
              {photo ? (
                <div class="portrait">
                  <img src={photo} alt={props.site.ownerName} />
                </div>
              ) : (
                <div class="portrait">
                  <div class="visual visual--hero" aria-hidden="true"></div>
                </div>
              )}
              <div class="prose">
                {props.site.aboutBody ? <div dangerouslySetInnerHTML={{ __html: props.site.aboutBody }} /> : null}
                {props.site.skills.length ? (
                  <>
                    <h2 class="kicker">Fokus</h2>
                    <ul class="skill-list">
                      {props.site.skills.map((skill) => (
                        <li class="chip">{skill}</li>
                      ))}
                    </ul>
                  </>
                ) : null}
                {props.site.cvUrl ? (
                  <p>
                    <a class="btn" href={props.site.cvUrl} target="_blank" rel="noopener noreferrer">
                      CV <span class="muted">(tab baru)</span>
                    </a>
                  </p>
                ) : null}
                <p>
                  <a class="btn" href="/kontak">
                    Hubungi
                  </a>
                </p>
              </div>
            </div>
          )}
        </main>
      </InnerChrome>
    </Document>
  );
}

export function WorksPage(props: {
  site: SiteContent;
  items: PortfolioItem[];
  category: string;
  filteredEmpty: boolean;
}) {
  const cats = [
    { id: "all", label: "Semua" },
    { id: "business-analysis", label: "Business analysis" },
    { id: "software", label: "Software" },
    { id: "lainnya", label: "Lainnya" },
  ];
  return (
    <Document title={`Karya — ${props.site.siteName}`} description={props.site.tagline}>
      <InnerChrome site={props.site} current="karya">
        <main id="isi">
          <div class="page-head">
            <p class="kicker">Portofolio</p>
            <h1>Karya</h1>
            <p class="muted">Urut sesuai tampilan admin. Draf tidak ada di sini.</p>
          </div>
          {props.items.length === 0 && props.category === "all" ? (
            <EmptyState
              title="Belum ada karya yang diterbitkan"
              body="Situs tetap bisa dipakai. Lihat latar belakang atau cara menghubungi."
            >
              <p>
                <a class="btn" href="/tentang">
                  Tentang
                </a>{" "}
                <a class="btn btn--ghost" href="/kontak" style="color:#111;border-color:#111">
                  Kontak
                </a>
              </p>
            </EmptyState>
          ) : (
            <>
              <div class="filter-bar" role="radiogroup" aria-label="Filter kategori" data-filter>
                {cats.map((cat) => (
                  <a
                    href={cat.id === "all" ? "/karya" : `/karya?kategori=${cat.id}`}
                    role="radio"
                    aria-checked={props.category === cat.id ? "true" : "false"}
                    data-cat={cat.id}
                    class="filter-link"
                  >
                    {cat.label}
                  </a>
                ))}
              </div>
              <div class="card-grid">
                {props.items.map((item) => (
                  <WorkCard item={item} />
                ))}
              </div>
              {props.filteredEmpty ? (
                <div class="empty" data-filter-empty>
                  <h2>Tidak ada karya dalam kategori ini</h2>
                  <p>Pilih Semua untuk melihat karya terbit.</p>
                </div>
              ) : (
                <div class="empty" data-filter-empty hidden>
                  <h2>Tidak ada karya dalam kategori ini</h2>
                  <p>Pilih Semua untuk melihat karya terbit.</p>
                </div>
              )}
            </>
          )}
        </main>
      </InnerChrome>
    </Document>
  );
}

export function DetailPage(props: { site: SiteContent; item: PortfolioItem }) {
  const meta = fallbackMeta(
    props.item.metaTitle || props.item.title,
    props.item.metaDescription || props.item.summary,
    "",
  );
  const cover = mediaSrc(props.item.coverMediaId);
  const og = mediaSrc(props.item.ogImageMediaId || props.item.coverMediaId);
  return (
    <Document title={`${meta.title} — ${props.site.siteName}`} description={meta.description} ogImage={og}>
      <InnerChrome site={props.site} current="karya">
        <main id="isi">
          <div class="page-head">
            <p class="kicker">{categoryLabel(props.item.category)}</p>
            <h1>{props.item.title}</h1>
            {props.item.publishedAt ? (
              <p class="muted">Terbit {formatJakarta(props.item.publishedAt)}</p>
            ) : null}
          </div>
          {cover ? (
            <div class="detail-media">
              <img src={cover} alt={props.item.title} width="1600" height="900" />
            </div>
          ) : null}
          {props.item.description ? (
            <div class="prose" dangerouslySetInnerHTML={{ __html: props.item.description }} />
          ) : null}
          {props.item.galleryMediaIds.length ? (
            <div class="gallery">
              {props.item.galleryMediaIds.map((id) => (
                <img src={mediaSrc(id)!} alt="" />
              ))}
            </div>
          ) : null}
          {props.item.links.length ? (
            <ul class="link-list">
              {props.item.links.map((link) => (
                <li>
                  <a href={link.url} target="_blank" rel="noopener noreferrer">
                    {link.label} <span class="muted">(tab baru)</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </main>
      </InnerChrome>
    </Document>
  );
}

export function ContactPage(props: { site: SiteContent }) {
  const channels = contactChannels(props.site);
  return (
    <Document title={`Kontak — ${props.site.siteName}`} description={props.site.tagline}>
      <InnerChrome site={props.site} current="kontak">
        <main id="isi">
          <div class="page-head">
            <p class="kicker">Hubungi</p>
            <h1>Kontak</h1>
            <p class="muted">Pilih kanal. Tidak ada formulir kirim pesan di v1.</p>
          </div>
          {channels.length === 0 ? (
            <EmptyState
              title="Kanal kontak belum diisi"
              body="Bukan formulir rusak. Admin mengisi email atau profil dari CMS."
            >
              <p>
                <a class="btn" href="/tentang">
                  Tentang
                </a>
              </p>
            </EmptyState>
          ) : (
            <ul class="channel-list">
              {channels.map((ch) => (
                <li>
                  {ch.external ? (
                    <a href={ch.href} target="_blank" rel="noopener noreferrer">
                      {ch.label} <span class="muted">(tab baru)</span>
                    </a>
                  ) : (
                    <a href={ch.href}>
                      {ch.label} {ch.note ? <span class="muted">{ch.note}</span> : null}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          )}
        </main>
      </InnerChrome>
    </Document>
  );
}

export function NotFoundPage(props: { site: SiteContent }) {
  return (
    <Document title={`Halaman tidak ditemukan — ${props.site.siteName}`}>
      <InnerChrome site={props.site} current="none">
        <main id="isi">
          <div class="page-head">
            <h1>Halaman tidak ditemukan</h1>
          </div>
          <p>Tautan tidak tersedia.</p>
          <p>
            <a class="btn" href="/karya">
              Daftar karya
            </a>
            <a class="btn btn--ghost" href="/" style="color:#111;border-color:#111">
              Beranda
            </a>
          </p>
        </main>
      </InnerChrome>
    </Document>
  );
}

export function ErrorPage(props: { site?: SiteContent }) {
  const name = props.site?.siteName || "Amanaia Portfolio";
  return (
    <Document title={`Tidak dapat menampilkan halaman — ${name}`}>
      <main class="wrap page-head" id="isi">
        <h1>Tidak dapat menampilkan halaman</h1>
        <p>Coba muat ulang. Jika berlanjut, coba lagi nanti.</p>
        <p>
          <a class="btn" href="/">
            Beranda
          </a>
        </p>
      </main>
    </Document>
  );
}
