import fs from "node:fs";
import path from "node:path";
import { many, mapMedia, mapItem, one, type Db } from "../db/client.js";
import { newId } from "../lib/ids.js";
import { inspectImage, sanitizeFilename } from "../lib/media-type.js";
import { nowIso } from "../lib/time.js";
import { LIMITS } from "../lib/validate.js";
import type { MediaAsset, PortfolioItem, Result } from "../types/models.js";
import { writeAudit } from "./audit.js";
import { itemById } from "./items.js";

export function mediaById(db: Db, id: string): MediaAsset | null {
  return one(db, "SELECT * FROM media_asset WHERE id = ?", [id], mapMedia);
}

export function itemMedia(db: Db, itemId: string): MediaAsset[] {
  return many(db, "SELECT * FROM media_asset WHERE owner_item_id = ?", [itemId], mapMedia);
}

export function containedFile(rootDir: string, storedName: string): string | null {
  const name = String(storedName);
  if (!name || /[\\/]/.test(name) || name.includes("..")) return null;
  const root = path.resolve(rootDir);
  const base = path.basename(name);
  if (!base || base === "." || base === "..") return null;
  const dest = path.resolve(root, base);
  const rel = path.relative(root, dest);
  if (!rel || rel.startsWith("..") || path.isAbsolute(rel)) return null;
  return dest;
}

export function publicMediaAllowed(db: Db, media: MediaAsset): boolean {
  if (media.ownerSite) return true;
  if (!media.ownerItemId) return false;
  const item = one(db, "SELECT * FROM portfolio_item WHERE id = ?", [media.ownerItemId], mapItem);
  return Boolean(item && item.status === "published");
}

export function saveUpload(
  db: Db,
  uploadDir: string,
  input: {
    buffer: Buffer;
    filename: string;
    ownerItemId?: string | null;
    ownerSite?: boolean;
    altText?: string;
    slot?: "cover" | "gallery" | "og" | "about";
  },
): Result<MediaAsset> {
  const inspected = inspectImage(input.buffer);
  if (!inspected.ok) {
    return { ok: false, status: 422, code: "MEDIA", message: inspected.message };
  }
  if (input.slot === "gallery" && input.ownerItemId) {
    const item = itemById(db, input.ownerItemId);
    if (item && item.galleryMediaIds.length >= LIMITS.maxGallery) {
      return { ok: false, status: 422, code: "MEDIA", message: "Galeri maksimal 12 gambar." };
    }
  }
  fs.mkdirSync(uploadDir, { recursive: true });
  const id = newId();
  const storedName = `${id}.${inspected.value.ext}`;
  const dest = containedFile(uploadDir, storedName);
  if (!dest) {
    return { ok: false, status: 422, code: "MEDIA", message: "Nama berkas tidak valid." };
  }
  fs.writeFileSync(dest, input.buffer);
  const now = nowIso();
  db.prepare(
    `INSERT INTO media_asset (
      id, kind, original_filename, stored_name, content_type, byte_size, width, height, alt_text,
      uploaded_at, owner_item_id, owner_site
    ) VALUES (?, 'image', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    sanitizeFilename(input.filename),
    storedName,
    inspected.value.contentType,
    input.buffer.length,
    inspected.value.width ?? null,
    inspected.value.height ?? null,
    (input.altText ?? "").slice(0, 200) || null,
    now,
    input.ownerItemId ?? null,
    input.ownerSite ? 1 : 0,
  );
  writeAudit(db, {
    action: "media_upload",
    entityType: "MediaAsset",
    entityId: id,
    summary: `Unggah ${sanitizeFilename(input.filename)}`,
  });
  return { ok: true, value: mediaById(db, id)! };
}

function mediaStillReferenced(db: Db, mediaId: string, ignoreItemId?: string): boolean {
  const site = db.prepare(
    `SELECT id FROM site_content WHERE about_photo_media_id = ?`,
  ).get(mediaId);
  if (site) return true;
  const items = many(db, "SELECT * FROM portfolio_item", [], mapItem);
  return items.some((item) => {
    if (ignoreItemId && item.id === ignoreItemId) return false;
    return (
      item.coverMediaId === mediaId ||
      item.ogImageMediaId === mediaId ||
      item.galleryMediaIds.includes(mediaId)
    );
  });
}

export function deleteMediaFile(uploadDir: string, media: MediaAsset) {
  const dest = containedFile(uploadDir, media.storedName);
  if (dest && fs.existsSync(dest)) fs.unlinkSync(dest);
}

export function deleteMedia(db: Db, uploadDir: string, id: string): Result<{ id: string }> {
  const media = mediaById(db, id);
  if (!media) return { ok: false, status: 404, code: "NOT_FOUND", message: "Media tidak ditemukan." };
  try {
    db.exec("BEGIN");
    if (media.ownerItemId) {
      const item = itemById(db, media.ownerItemId);
      if (item) {
        const gallery = item.galleryMediaIds.filter((x) => x !== id);
        const cover = item.coverMediaId === id ? null : item.coverMediaId;
        const og = item.ogImageMediaId === id ? null : item.ogImageMediaId;
        db.prepare(
          `UPDATE portfolio_item SET cover_media_id=?, gallery_media_ids=?, og_image_media_id=?, updated_at=?
           WHERE id=?`,
        ).run(cover, JSON.stringify(gallery), og, nowIso(), item.id);
      }
    }
    db.prepare(
      `UPDATE site_content SET about_photo_media_id = NULL, updated_at = ? WHERE about_photo_media_id = ?`,
    ).run(nowIso(), id);
    db.prepare("DELETE FROM media_asset WHERE id = ?").run(id);
    writeAudit(db, {
      action: "media_delete",
      entityType: "MediaAsset",
      entityId: id,
      summary: `Hapus media ${media.originalFilename}`,
    });
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
  if (!mediaStillReferenced(db, id)) deleteMediaFile(uploadDir, media);
  return { ok: true, value: { id } };
}

export function deleteItemWithMedia(db: Db, uploadDir: string, item: PortfolioItem): void {
  const media = itemMedia(db, item.id);
  db.prepare("DELETE FROM media_asset WHERE owner_item_id = ?").run(item.id);
  for (const asset of media) {
    if (!mediaStillReferenced(db, asset.id, item.id)) deleteMediaFile(uploadDir, asset);
  }
}

export function mediaFilePath(uploadDir: string, media: MediaAsset): string | null {
  return containedFile(uploadDir, media.storedName);
}
