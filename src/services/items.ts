import { many, mapItem, one, type Db } from "../db/client.js";
import { newId } from "../lib/ids.js";
import { nowIso } from "../lib/time.js";
import {
  LIMITS,
  type ItemInput,
  type ItemStatus,
  validateItemInput,
} from "../lib/validate.js";
import type { PortfolioItem, Result } from "../types/models.js";
import { writeAudit } from "./audit.js";

const PUBLIC_ORDER = `display_order ASC, datetime(published_at) DESC, title ASC`;
const CMS_ORDER = `display_order ASC, datetime(updated_at) DESC`;

export function publicItems(db: Db, category?: string): PortfolioItem[] {
  if (category && category !== "all") {
    return many(
      db,
      `SELECT * FROM portfolio_item WHERE status = 'published' AND category = ? ORDER BY ${PUBLIC_ORDER}`,
      [category],
      mapItem,
    );
  }
  return many(
    db,
    `SELECT * FROM portfolio_item WHERE status = 'published' ORDER BY ${PUBLIC_ORDER}`,
    [],
    mapItem,
  );
}

export function featuredPublicItems(db: Db): PortfolioItem[] {
  return many(
    db,
    `SELECT * FROM portfolio_item
     WHERE status = 'published' AND featured = 1
     ORDER BY ${PUBLIC_ORDER}
     LIMIT 6`,
    [],
    mapItem,
  );
}

export function publicItemBySlug(db: Db, slug: string): PortfolioItem | null {
  const item = one(
    db,
    "SELECT * FROM portfolio_item WHERE slug = ?",
    [slug.toLowerCase()],
    mapItem,
  );
  if (!item || item.status !== "published") return null;
  return item;
}

export function cmsItems(db: Db): PortfolioItem[] {
  return many(db, `SELECT * FROM portfolio_item ORDER BY ${CMS_ORDER}`, [], mapItem);
}

export function itemById(db: Db, id: string): PortfolioItem | null {
  return one(db, "SELECT * FROM portfolio_item WHERE id = ?", [id], mapItem);
}

export function counts(db: Db): { published: number; draft: number; featured: number } {
  const published = Number(
    (db.prepare("SELECT COUNT(*) AS n FROM portfolio_item WHERE status = 'published'").get() as { n: number }).n,
  );
  const draft = Number(
    (db.prepare("SELECT COUNT(*) AS n FROM portfolio_item WHERE status = 'draft'").get() as { n: number }).n,
  );
  const featured = Number(
    (db.prepare(
      "SELECT COUNT(*) AS n FROM portfolio_item WHERE status = 'published' AND featured = 1",
    ).get() as { n: number }).n,
  );
  return { published, draft, featured };
}

function featuredPublishedCount(db: Db, excludeId?: string): number {
  if (excludeId) {
    return Number(
      (
        db.prepare(
          `SELECT COUNT(*) AS n FROM portfolio_item
           WHERE status = 'published' AND featured = 1 AND id != ?`,
        ).get(excludeId) as { n: number }
      ).n,
    );
  }
  return Number(
    (
      db.prepare(
        `SELECT COUNT(*) AS n FROM portfolio_item WHERE status = 'published' AND featured = 1`,
      ).get() as { n: number }
    ).n,
  );
}

function slugTaken(db: Db, slug: string | null, excludeId?: string): boolean {
  if (!slug) return false;
  const row = excludeId
    ? db.prepare("SELECT id FROM portfolio_item WHERE slug = ? AND id != ?").get(slug, excludeId)
    : db.prepare("SELECT id FROM portfolio_item WHERE slug = ?").get(slug);
  return Boolean(row);
}

function failFields(fields: Record<string, string>, message = "Periksa field yang ditandai."): Result<PortfolioItem> {
  return { ok: false, status: 422, code: "VALIDATION", message, fields };
}

export function createItem(db: Db, raw: ItemInput): Result<PortfolioItem> {
  const parsed = validateItemInput(raw);
  if (Object.keys(parsed.errors).length) return failFields(parsed.errors);
  const v = parsed.value;
  if (slugTaken(db, v.slug)) {
    return failFields({ slug: "Slug sudah dipakai." });
  }
  if (v.status === "published" && v.featured && featuredPublishedCount(db) >= LIMITS.maxFeaturedPublished) {
    return failFields({ featured: "Maksimal 6 karya terbit yang unggulan." });
  }
  const now = nowIso();
  const id = newId();
  try {
    db.exec("BEGIN");
    db.prepare(
      `INSERT INTO portfolio_item (
        id, title, slug, summary, description, category, status, display_order, featured,
        cover_media_id, gallery_media_ids, links, meta_title, meta_description, og_image_media_id,
        published_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      v.title,
      v.slug,
      v.summary,
      v.description,
      v.category,
      v.status,
      v.displayOrder,
      v.featured ? 1 : 0,
      v.coverMediaId,
      JSON.stringify(v.galleryMediaIds),
      JSON.stringify(v.links),
      v.metaTitle,
      v.metaDescription,
      v.ogImageMediaId,
      v.status === "published" ? now : null,
      now,
      now,
    );
    writeAudit(db, {
      action: "item_create",
      entityType: "PortfolioItem",
      entityId: id,
      summary: `Membuat karya "${v.title.slice(0, 80)}"`,
      required: v.status === "published",
    });
    if (v.status === "published") {
      writeAudit(db, {
        action: "item_publish",
        entityType: "PortfolioItem",
        entityId: id,
        summary: `Menerbitkan "${v.title.slice(0, 80)}"`,
        required: true,
      });
    }
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    const msg = String(err);
    if (msg.includes("UNIQUE")) return failFields({ slug: "Slug sudah dipakai." });
    throw err;
  }
  const item = itemById(db, id)!;
  return { ok: true, value: item, warning: parsed.warning };
}

export function updateItem(db: Db, id: string, raw: ItemInput): Result<PortfolioItem> {
  const existing = itemById(db, id);
  if (!existing) return { ok: false, status: 404, code: "NOT_FOUND", message: "Karya tidak ditemukan." };
  const parsed = validateItemInput(raw);
  if (Object.keys(parsed.errors).length) return failFields(parsed.errors);
  const v = parsed.value;
  if (slugTaken(db, v.slug, id)) return failFields({ slug: "Slug sudah dipakai." });
  if (v.status === "published" && v.featured && featuredPublishedCount(db, id) >= LIMITS.maxFeaturedPublished) {
    return failFields({ featured: "Maksimal 6 karya terbit yang unggulan." });
  }
  const now = nowIso();
  const publishedAt =
    v.status === "published" ? existing.publishedAt || now : existing.publishedAt;
  const becamePublished = existing.status !== "published" && v.status === "published";
  const becameDraft = existing.status === "published" && v.status === "draft";
  try {
    db.exec("BEGIN");
    db.prepare(
      `UPDATE portfolio_item SET
        title=?, slug=?, summary=?, description=?, category=?, status=?, display_order=?, featured=?,
        cover_media_id=?, gallery_media_ids=?, links=?, meta_title=?, meta_description=?, og_image_media_id=?,
        published_at=?, updated_at=?
       WHERE id=?`,
    ).run(
      v.title,
      v.slug,
      v.summary,
      v.description,
      v.category,
      v.status,
      v.displayOrder,
      v.featured ? 1 : 0,
      v.coverMediaId,
      JSON.stringify(v.galleryMediaIds),
      JSON.stringify(v.links),
      v.metaTitle,
      v.metaDescription,
      v.ogImageMediaId,
      publishedAt,
      now,
      id,
    );
    writeAudit(db, {
      action: "item_update",
      entityType: "PortfolioItem",
      entityId: id,
      summary: `Mengubah karya "${v.title.slice(0, 80)}"`,
      required: becamePublished || becameDraft,
    });
    if (becamePublished) {
      writeAudit(db, {
        action: "item_publish",
        entityType: "PortfolioItem",
        entityId: id,
        summary: `Menerbitkan "${v.title.slice(0, 80)}"`,
        required: true,
      });
    }
    if (becameDraft) {
      writeAudit(db, {
        action: "item_unpublish",
        entityType: "PortfolioItem",
        entityId: id,
        summary: `Menarik terbit "${v.title.slice(0, 80)}"`,
        required: true,
      });
    }
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    const msg = String(err);
    if (msg.includes("UNIQUE")) return failFields({ slug: "Slug sudah dipakai." });
    throw err;
  }
  return { ok: true, value: itemById(db, id)!, warning: parsed.warning };
}

export function deleteItem(db: Db, id: string): Result<{ id: string }> {
  const existing = itemById(db, id);
  if (!existing) return { ok: false, status: 404, code: "NOT_FOUND", message: "Karya tidak ditemukan." };
  try {
    db.exec("BEGIN");
    db.prepare("DELETE FROM portfolio_item WHERE id = ?").run(id);
    writeAudit(db, {
      action: "item_delete",
      entityType: "PortfolioItem",
      entityId: id,
      summary: `Menghapus karya "${existing.title.slice(0, 80)}"`,
      required: true,
    });
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
  return { ok: true, value: { id } };
}

export function attachMedia(item: PortfolioItem, mediaId: string, slot: "cover" | "gallery" | "og"): ItemInput {
  const gallery = [...item.galleryMediaIds];
  let cover = item.coverMediaId;
  let og = item.ogImageMediaId;
  if (slot === "cover") cover = mediaId;
  else if (slot === "og") og = mediaId;
  else if (!gallery.includes(mediaId) && gallery.length < LIMITS.maxGallery) gallery.push(mediaId);
  return toInput({ ...item, coverMediaId: cover, galleryMediaIds: gallery, ogImageMediaId: og });
}

export function toInput(item: Partial<PortfolioItem> & Pick<PortfolioItem, "title">): ItemInput {
  return {
    title: item.title,
    slug: item.slug ?? "",
    summary: item.summary ?? "",
    description: item.description ?? "",
    category: item.category ?? "lainnya",
    status: (item.status as ItemStatus) ?? "draft",
    displayOrder: item.displayOrder ?? 100,
    featured: Boolean(item.featured),
    links: item.links ?? [],
    metaTitle: item.metaTitle ?? "",
    metaDescription: item.metaDescription ?? "",
    coverMediaId: item.coverMediaId ?? null,
    galleryMediaIds: item.galleryMediaIds ?? [],
    ogImageMediaId: item.ogImageMediaId ?? null,
  };
}
