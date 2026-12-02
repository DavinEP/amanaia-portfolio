import type { Category } from "../lib/validate.js";
import type { PortfolioItem, SiteContent } from "../types/models.js";
import { categoryLabel } from "../lib/validate.js";

type NavKey = "beranda" | "tentang" | "karya" | "kontak" | "none";

export function visualClass(category: string): string {
  if (category === "business-analysis") return "visual visual--ba visual--dots";
  if (category === "software") return "visual visual--sw visual--dots";
  return "visual visual--ln visual--dots";
}

export function mediaSrc(id: string | null | undefined): string | null {
  return id ? `/media/${id}` : null;
}

export function Document(props: {
  title: string;
  description?: string;
  ogImage?: string | null;
  cms?: boolean;
  children: unknown;
}) {
  return (
    <html lang="id">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{props.title}</title>
        {props.description ? <meta name="description" content={props.description} /> : null}
        {props.ogImage ? <meta property="og:image" content={props.ogImage} /> : null}
        <link rel="icon" href="/favicon.svg" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&display=swap"
        />
        <link rel="stylesheet" href="/styles.css" />
      </head>
      <body class={props.cms ? "cms-body" : undefined}>{props.children}</body>
    </html>
  );
}

export function SkipLink() {
  return (
    <a class="skip-link" href="#isi">
      Langsung ke isi
    </a>
  );
}

export function MobileNav(props: { current: NavKey; siteName?: string }) {
  return (
    <div class="nav-dialog" id="menu" data-nav-dialog hidden>
      <button class="btn btn--ghost" type="button" data-nav-close>
        Tutup
      </button>
      <ul class="nav-list">
        <NavItems current={props.current} />
      </ul>
    </div>
  );
}

function NavItems(props: { current: NavKey; asList?: boolean }) {
  const items: { href: string; key: NavKey; label: string }[] = [
    { href: "/", key: "beranda", label: "Beranda" },
    { href: "/tentang", key: "tentang", label: "Tentang" },
    { href: "/karya", key: "karya", label: "Karya" },
    { href: "/kontak", key: "kontak", label: "Kontak" },
  ];
  return (
    <>
      {items.map((item) => (
        <li>
          <a href={item.href} aria-current={props.current === item.key ? "page" : undefined}>
            {item.label}
          </a>
        </li>
      ))}
    </>
  );
}

function IndexLinks(props: { current: NavKey }) {
  const items: { href: string; key: NavKey; label: string }[] = [
    { href: "/", key: "beranda", label: "Beranda" },
    { href: "/tentang", key: "tentang", label: "Tentang" },
    { href: "/karya", key: "karya", label: "Karya" },
    { href: "/kontak", key: "kontak", label: "Kontak" },
  ];
  return (
    <nav aria-label="Utama">
      {items.map((item) => (
        <a href={item.href} aria-current={props.current === item.key ? "page" : undefined}>
          {item.label}
        </a>
      ))}
    </nav>
  );
}

export function InnerChrome(props: {
  site: SiteContent;
  current: NavKey;
  children: unknown;
}) {
  return (
    <>
      <SkipLink />
      <header class="inner-header">
        <a class="wordmark" href="/">
          {props.site.siteName}
        </a>
        <button
          class="nav-toggle"
          type="button"
          data-nav-toggle
          aria-expanded="false"
          aria-controls="menu"
          style="color:#111;border-color:#111"
        >
          Menu
        </button>
      </header>
      <MobileNav siteName={props.site.siteName} current={props.current} />
      <div class="split">
        <aside class="index-nav">
          <a class="wordmark" href="/">
            {props.site.siteName}
          </a>
          <IndexLinks current={props.current} />
        </aside>
        {props.children}
      </div>
      <script src="/nav.js"></script>
    </>
  );
}

export function WorkCard(props: { item: PortfolioItem }) {
  const cover = mediaSrc(props.item.coverMediaId);
  return (
    <a class="shot-card" href={`/karya/${props.item.slug}`} data-item-cat={props.item.category}>
      {cover ? (
        <img src={cover} alt="" class="visual" width="1600" height="1000" />
      ) : (
        <div class={visualClass(props.item.category)} aria-hidden="true"></div>
      )}
      <div class="shot-card__body">
        <h3 title={props.item.title}>{props.item.title}</h3>
        <p class="sub">{categoryLabel(props.item.category as Category)}</p>
      </div>
    </a>
  );
}

export function EmptyState(props: { title: string; body: string; children?: unknown }) {
  return (
    <div class="empty">
      <h2>{props.title}</h2>
      <p>{props.body}</p>
      {props.children}
    </div>
  );
}

export function Alert(props: { children: unknown }) {
  return (
    <div class="alert" role="alert">
      {props.children}
    </div>
  );
}
