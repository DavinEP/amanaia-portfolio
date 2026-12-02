import { sanitizeRichText } from "./sanitize.js";

export const LIMITS = {
  title: 120,
  slug: 80,
  summary: 280,
  description: 20_000,
  displayOrderMin: -9999,
  displayOrderMax: 9999,
  metaTitle: 70,
  metaDescription: 160,
  altText: 200,
  linkLabel: 40,
  linkUrl: 2048,
  maxLinks: 8,
  maxGallery: 12,
  maxFeaturedPublished: 6,
  siteName: 60,
  tagline: 160,
  ownerName: 80,
  roleHeadline: 120,
  homeIntro: 4_000,
  aboutBody: 20_000,
  skillItem: 40,
  maxSkills: 30,
  contactOtherLabel: 40,
  loginId: 254,
  mediaBytes: 5_242_880,
  mediaSide: 8000,
};

export type FieldErrors = Record<string, string>;

export type Category = "business-analysis" | "software" | "lainnya";
export type ItemStatus = "draft" | "published";

export type ItemLink = { label: string; url: string };

export type ItemInput = {
  title: string;
  slug: string;
  summary: string;
  description: string;
  category: string;
  status: string;
  displayOrder: number | string;
  featured: boolean;
  links: ItemLink[];
  metaTitle: string;
  metaDescription: string;
  coverMediaId: string | null;
  galleryMediaIds: string[];
  ogImageMediaId: string | null;
};

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function trim(value: unknown): string {
  return String(value ?? "").trim();
}

export function asBool(value: unknown): boolean {
  return value === true || value === "true" || value === "1" || value === "on";
}

export function isCategory(value: string): value is Category {
  return value === "business-analysis" || value === "software" || value === "lainnya";
}

export function isHttpsUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" && value.length <= LIMITS.linkUrl;
  } catch {
    return false;
  }
}

export function isEmail(value: string): boolean {
  return EMAIL_RE.test(value) && value.length <= 254;
}

export function normalizeSlug(value: string): string {
  return trim(value).toLowerCase();
}

export function suggestSlug(title: string): string {
  return trim(title)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, LIMITS.slug);
}

export function parseDisplayOrder(value: number | string, errors: FieldErrors): number {
  const n = typeof value === "number" ? value : Number(String(value).trim());
  if (!Number.isInteger(n)) {
    errors.displayOrder = "Urutan tampil harus bilangan bulat.";
    return 100;
  }
  if (n < LIMITS.displayOrderMin || n > LIMITS.displayOrderMax) {
    errors.displayOrder = "Urutan tampil di luar rentang.";
    return n;
  }
  return n;
}

export function validateLinks(links: ItemLink[], errors: FieldErrors): ItemLink[] {
  const clean: ItemLink[] = [];
  if (links.length > LIMITS.maxLinks) {
    errors.links = `Maksimal ${LIMITS.maxLinks} tautan.`;
    return clean;
  }
  for (const [i, link] of links.entries()) {
    const label = trim(link.label);
    const url = trim(link.url);
    if (!label && !url) continue;
    if (label.length < 1 || label.length > LIMITS.linkLabel) {
      errors[`links.${i}.label`] = "Label tautan 1–40 karakter.";
      continue;
    }
    if (!isHttpsUrl(url) || url.toLowerCase().startsWith("javascript:")) {
      errors[`links.${i}.url`] = "URL harus https.";
      continue;
    }
    clean.push({ label, url });
  }
  return clean;
}

export function validateItemInput(raw: ItemInput): {
  errors: FieldErrors;
  warning?: string;
  value: {
    title: string;
    slug: string | null;
    summary: string | null;
    description: string;
    descriptionPlain: string;
    category: Category;
    status: ItemStatus;
    displayOrder: number;
    featured: boolean;
    links: ItemLink[];
    metaTitle: string | null;
    metaDescription: string | null;
    coverMediaId: string | null;
    galleryMediaIds: string[];
    ogImageMediaId: string | null;
  };
} {
  const errors: FieldErrors = {};
  const title = trim(raw.title);
  if (!title) errors.title = "Judul wajib diisi.";
  else if (title.length > LIMITS.title) errors.title = "Judul terlalu panjang.";

  const slugRaw = normalizeSlug(raw.slug);
  const slug: string | null = slugRaw || null;
  if (slug) {
    if (slug.length > LIMITS.slug || !SLUG_RE.test(slug)) {
      errors.slug = "Slug memakai huruf kecil, angka, dan tanda hubung.";
    }
  }

  const summary = trim(raw.summary);
  if (summary.length > LIMITS.summary) errors.summary = "Ringkasan terlalu panjang.";

  const rich = sanitizeRichText(raw.description ?? "", LIMITS.description);
  if ((raw.description ?? "").length > LIMITS.description) {
    errors.description = "Deskripsi terlalu panjang.";
  }

  const category = isCategory(raw.category) ? raw.category : "lainnya";
  const status: ItemStatus = raw.status === "published" ? "published" : "draft";
  const displayOrder = parseDisplayOrder(raw.displayOrder, errors);
  const featured = Boolean(raw.featured);
  const links = validateLinks(raw.links ?? [], errors);
  const metaTitle = trim(raw.metaTitle).slice(0, LIMITS.metaTitle) || null;
  const metaDescription = trim(raw.metaDescription).slice(0, LIMITS.metaDescription) || null;

  const gallery = [...new Set((raw.galleryMediaIds ?? []).filter(Boolean))];
  if (gallery.length > LIMITS.maxGallery) {
    errors.gallery = "Galeri maksimal 12 gambar.";
  }

  if (status === "published") {
    if (!slug) errors.slug = "Slug wajib untuk status terbit.";
    if (!summary) errors.summary = "Ringkasan wajib untuk status terbit.";
    if (rich.empty) errors.description = "Deskripsi wajib untuk status terbit.";
    if (!isCategory(raw.category)) errors.category = "Kategori wajib untuk status terbit.";
  }

  return {
    errors,
    warning: rich.stripped ? "Elemen tidak diizinkan dibuang." : undefined,
    value: {
      title,
      slug,
      summary: summary || null,
      description: rich.html,
      descriptionPlain: rich.plain,
      category,
      status,
      displayOrder,
      featured,
      links,
      metaTitle,
      metaDescription,
      coverMediaId: raw.coverMediaId || null,
      galleryMediaIds: gallery.slice(0, LIMITS.maxGallery),
      ogImageMediaId: raw.ogImageMediaId || null,
    },
  };
}

export function loginIdError(loginId: string): string | null {
  const value = trim(loginId);
  if (value.length < 3 || value.length > LIMITS.loginId) return "Email tidak valid.";
  if (!isEmail(value)) return "Email tidak valid.";
  return null;
}

export type SiteInput = {
  siteName: string;
  tagline: string;
  ownerName: string;
  roleHeadline: string;
  homeIntro: string;
  aboutBody: string;
  skills: string[];
  cvUrl: string;
  contactEmail: string;
  contactLinkedIn: string;
  contactGitHub: string;
  contactOtherLabel: string;
  contactOtherUrl: string;
  defaultMetaTitle: string;
  defaultMetaDescription: string;
  aboutPhotoMediaId: string | null;
};

export function validateSiteInput(raw: SiteInput): {
  errors: FieldErrors;
  warning?: string;
  value: SiteInput & { homeIntro: string; aboutBody: string };
} {
  const errors: FieldErrors = {};
  const siteName = trim(raw.siteName);
  const ownerName = trim(raw.ownerName);
  if (!siteName || siteName.length > LIMITS.siteName) errors.siteName = "Nama situs 1–60 karakter.";
  if (!ownerName || ownerName.length > LIMITS.ownerName) errors.ownerName = "Nama pemilik 1–80 karakter.";

  const tagline = trim(raw.tagline).slice(0, LIMITS.tagline);
  const roleHeadline = trim(raw.roleHeadline).slice(0, LIMITS.roleHeadline);
  const home = sanitizeRichText(raw.homeIntro ?? "", LIMITS.homeIntro);
  const about = sanitizeRichText(raw.aboutBody ?? "", LIMITS.aboutBody);

  const skills = (raw.skills ?? [])
    .map((s) => trim(s))
    .filter(Boolean)
    .slice(0, LIMITS.maxSkills);
  if (skills.some((s) => s.length > LIMITS.skillItem)) {
    errors.skills = "Setiap keahlian 1–40 karakter.";
  }

  const cvUrl = trim(raw.cvUrl);
  if (cvUrl && !isHttpsUrl(cvUrl)) errors.cvUrl = "URL CV harus https.";
  const contactEmail = trim(raw.contactEmail);
  if (contactEmail && !isEmail(contactEmail)) errors.contactEmail = "Email tidak valid.";
  const contactLinkedIn = trim(raw.contactLinkedIn);
  if (contactLinkedIn && !isHttpsUrl(contactLinkedIn)) errors.contactLinkedIn = "LinkedIn harus https.";
  const contactGitHub = trim(raw.contactGitHub);
  if (contactGitHub && !isHttpsUrl(contactGitHub)) errors.contactGitHub = "GitHub harus https.";
  const contactOtherLabel = trim(raw.contactOtherLabel).slice(0, LIMITS.contactOtherLabel);
  const contactOtherUrl = trim(raw.contactOtherUrl);
  if (contactOtherLabel && !contactOtherUrl) errors.contactOtherUrl = "URL wajib jika label terisi.";
  if (contactOtherUrl && !isHttpsUrl(contactOtherUrl)) errors.contactOtherUrl = "URL harus https.";

  return {
    errors,
    warning: home.stripped || about.stripped ? "Elemen tidak diizinkan dibuang." : undefined,
    value: {
      siteName,
      tagline,
      ownerName,
      roleHeadline,
      homeIntro: home.html,
      aboutBody: about.html,
      skills,
      cvUrl,
      contactEmail,
      contactLinkedIn,
      contactGitHub,
      contactOtherLabel,
      contactOtherUrl,
      defaultMetaTitle: trim(raw.defaultMetaTitle).slice(0, LIMITS.metaTitle),
      defaultMetaDescription: trim(raw.defaultMetaDescription).slice(0, LIMITS.metaDescription),
      aboutPhotoMediaId: raw.aboutPhotoMediaId,
    },
  };
}

export function categoryLabel(category: string): string {
  if (category === "business-analysis") return "Business analysis";
  if (category === "software") return "Software";
  return "Lainnya";
}

export function fallbackMeta(title: string, summary: string | null, descriptionPlain: string) {
  return {
    title: title.slice(0, LIMITS.metaTitle),
    description: (summary || descriptionPlain).slice(0, LIMITS.metaDescription),
  };
}
