import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { Category, ItemLink, ItemStatus } from "../lib/validate.js";
import type { AdminAccount, MediaAsset, PortfolioItem, SessionRow, SiteContent } from "../types/models.js";

export type Db = DatabaseSync;

export function openDb(dbPath: string): Db {
  const resolved = path.resolve(dbPath);
  fs.mkdirSync(path.dirname(resolved), { recursive: true });
  const db = new DatabaseSync(resolved);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA busy_timeout = 5000;");
  db.exec("PRAGMA foreign_keys = ON;");
  return db;
}

export function openMemoryDb(): Db {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON;");
  return db;
}

export function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function mapAdmin(row: Record<string, unknown>): AdminAccount {
  return {
    id: String(row.id),
    loginId: String(row.login_id),
    passwordHash: String(row.password_hash),
    displayName: String(row.display_name),
    createdAt: String(row.created_at),
    lastLoginAt: row.last_login_at ? String(row.last_login_at) : null,
  };
}

export function mapSession(row: Record<string, unknown>): SessionRow {
  return {
    id: String(row.id),
    adminId: String(row.admin_id),
    csrfToken: String(row.csrf_token),
    createdAt: String(row.created_at),
    lastSeenAt: String(row.last_seen_at),
    idleExpiresAt: String(row.idle_expires_at),
    absoluteExpiresAt: String(row.absolute_expires_at),
  };
}

export function mapSite(row: Record<string, unknown>): SiteContent {
  return {
    id: 1,
    siteName: String(row.site_name),
    tagline: String(row.tagline ?? ""),
    ownerName: String(row.owner_name),
    roleHeadline: String(row.role_headline ?? ""),
    homeIntro: String(row.home_intro ?? ""),
    aboutBody: String(row.about_body ?? ""),
    aboutPhotoMediaId: row.about_photo_media_id ? String(row.about_photo_media_id) : null,
    skills: parseJson<string[]>(String(row.skills ?? "[]"), []),
    cvUrl: String(row.cv_url ?? ""),
    contactEmail: String(row.contact_email ?? ""),
    contactLinkedIn: String(row.contact_linkedin ?? ""),
    contactGitHub: String(row.contact_github ?? ""),
    contactOtherLabel: String(row.contact_other_label ?? ""),
    contactOtherUrl: String(row.contact_other_url ?? ""),
    defaultMetaTitle: String(row.default_meta_title ?? ""),
    defaultMetaDescription: String(row.default_meta_description ?? ""),
    updatedAt: String(row.updated_at),
  };
}

export function mapItem(row: Record<string, unknown>): PortfolioItem {
  return {
    id: String(row.id),
    title: String(row.title),
    slug: row.slug ? String(row.slug) : null,
    summary: row.summary ? String(row.summary) : null,
    description: String(row.description ?? ""),
    category: (row.category as Category) || "lainnya",
    status: (row.status as ItemStatus) || "draft",
    displayOrder: Number(row.display_order ?? 100),
    featured: Number(row.featured ?? 0) === 1,
    coverMediaId: row.cover_media_id ? String(row.cover_media_id) : null,
    galleryMediaIds: parseJson<string[]>(String(row.gallery_media_ids ?? "[]"), []),
    links: parseJson<ItemLink[]>(String(row.links ?? "[]"), []),
    metaTitle: row.meta_title ? String(row.meta_title) : null,
    metaDescription: row.meta_description ? String(row.meta_description) : null,
    ogImageMediaId: row.og_image_media_id ? String(row.og_image_media_id) : null,
    publishedAt: row.published_at ? String(row.published_at) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function mapMedia(row: Record<string, unknown>): MediaAsset {
  return {
    id: String(row.id),
    kind: "image",
    originalFilename: String(row.original_filename),
    storedName: String(row.stored_name),
    contentType: String(row.content_type),
    byteSize: Number(row.byte_size),
    width: row.width == null ? null : Number(row.width),
    height: row.height == null ? null : Number(row.height),
    altText: row.alt_text ? String(row.alt_text) : null,
    uploadedAt: String(row.uploaded_at),
    ownerItemId: row.owner_item_id ? String(row.owner_item_id) : null,
    ownerSite: Number(row.owner_site ?? 0) === 1,
  };
}

type SqlValue = string | number | bigint | null | Uint8Array;

export function one<T>(
  db: Db,
  sql: string,
  params: SqlValue[],
  map: (row: Record<string, unknown>) => T,
): T | null {
  const row = db.prepare(sql).get(...params) as Record<string, unknown> | undefined;
  return row ? map(row) : null;
}

export function many<T>(
  db: Db,
  sql: string,
  params: SqlValue[],
  map: (row: Record<string, unknown>) => T,
): T[] {
  const rows = db.prepare(sql).all(...params) as Record<string, unknown>[];
  return rows.map(map);
}
