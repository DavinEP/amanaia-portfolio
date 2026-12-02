import type { Context } from "hono";
import type { ItemInput, ItemLink, SiteInput } from "./validate.js";
import { asBool, trim } from "./validate.js";

export type BodyMap = Record<string, string | File | (string | File)[]>;

export async function parseBody(c: Context): Promise<BodyMap> {
  return (await c.req.parseBody({ all: true })) as BodyMap;
}

export function str(body: BodyMap, key: string): string {
  const value = body[key];
  if (typeof value === "string") return value;
  if (Array.isArray(value) && typeof value[0] === "string") return value[0];
  return "";
}

export function files(body: BodyMap, key: string): File[] {
  const value = body[key];
  if (value instanceof File) return value.size > 0 ? [value] : [];
  if (Array.isArray(value)) return value.filter((v): v is File => v instanceof File && v.size > 0);
  return [];
}

export async function fileBuffer(file: File): Promise<Buffer> {
  return Buffer.from(await file.arrayBuffer());
}

export function itemFromBody(body: BodyMap, current?: Partial<ItemInput>): ItemInput {
  const links: ItemLink[] = [];
  for (let i = 0; i < 8; i += 1) {
    links.push({ label: str(body, `linkLabel${i}`), url: str(body, `linkUrl${i}`) });
  }
  const removeGallery = body.removeGallery;
  const removeIds = new Set(
    (Array.isArray(removeGallery) ? removeGallery : removeGallery ? [removeGallery] : []).map(String),
  );
  const gallery = (current?.galleryMediaIds ?? []).filter((id) => !removeIds.has(id));
  const coverRemoved = str(body, "removeCover") === "1";
  return {
    title: str(body, "title"),
    slug: str(body, "slug"),
    summary: str(body, "summary"),
    description: str(body, "description"),
    category: str(body, "category") || "lainnya",
    status: str(body, "status") || "draft",
    displayOrder: str(body, "displayOrder") || "100",
    featured: asBool(str(body, "featured")),
    links,
    metaTitle: str(body, "metaTitle"),
    metaDescription: str(body, "metaDescription"),
    coverMediaId: coverRemoved ? null : current?.coverMediaId ?? null,
    galleryMediaIds: gallery,
    ogImageMediaId: current?.ogImageMediaId ?? null,
  };
}

export function siteFromBody(body: BodyMap, aboutPhotoMediaId: string | null): SiteInput {
  return {
    siteName: str(body, "siteName"),
    tagline: str(body, "tagline"),
    ownerName: str(body, "ownerName"),
    roleHeadline: str(body, "roleHeadline"),
    homeIntro: str(body, "homeIntro"),
    aboutBody: str(body, "aboutBody"),
    skills: str(body, "skills")
      .split(/\r?\n/)
      .map((s) => trim(s))
      .filter(Boolean),
    cvUrl: str(body, "cvUrl"),
    contactEmail: str(body, "contactEmail"),
    contactLinkedIn: str(body, "contactLinkedIn"),
    contactGitHub: str(body, "contactGitHub"),
    contactOtherLabel: str(body, "contactOtherLabel"),
    contactOtherUrl: str(body, "contactOtherUrl"),
    defaultMetaTitle: str(body, "defaultMetaTitle"),
    defaultMetaDescription: str(body, "defaultMetaDescription"),
    aboutPhotoMediaId: str(body, "removeAboutPhoto") === "1" ? null : aboutPhotoMediaId,
  };
}
