import { Hono } from "hono";
import type { AppBindings } from "../app-context.js";
import { fileBuffer, files, parseBody } from "../lib/forms.js";
import { COOKIE, asPageStatus, clearCookie, clientIp, csrfMatch, jsonError, readCookie, sameOrigin, sessionCookie } from "../lib/http.js";
import type { ItemInput } from "../lib/validate.js";
import { listAudit } from "../services/audit.js";
import { login, logout, requireAdmin } from "../services/auth.js";
import {
  cmsItems,
  createItem,
  deleteItem,
  itemById,
  publicItemBySlug,
  publicItems,
  toInput,
  updateItem,
} from "../services/items.js";
import { deleteItemWithMedia, saveUpload } from "../services/media.js";
import { getSite, toSiteInput, updateSite } from "../services/site.js";
import type { Result } from "../types/models.js";
import { nowIso } from "../lib/time.js";

export const apiRoutes = new Hono<AppBindings>();

function sid(c: { req: { header: (n: string) => string | undefined } }) {
  return readCookie(c.req.header("cookie"), COOKIE);
}

function fail(c: any, result: Extract<Result<unknown>, { ok: false }>) {
  return c.json(jsonError(result), asPageStatus(result.status));
}

function csrfOk(c: any, token: string) {
  const provided = c.req.header("x-csrf-token") || "";
  return sameOrigin(c) && csrfMatch(token, provided);
}

apiRoutes.post("/api/login", async (c) => {
  if (!sameOrigin(c)) {
    return c.json({ error: { code: "CSRF", message: "Tidak dapat menyelesaikan, coba lagi." } }, 400);
  }
  const body = await c.req.json<{ loginId?: string; password?: string }>();
  const result = await login(c.get("db"), {
    loginId: body.loginId ?? "",
    password: body.password ?? "",
    ip: clientIp(c),
  });
  if (!result.ok) return fail(c, result);
  c.header("Set-Cookie", sessionCookie(result.value.session.id, 24 * 3600));
  return c.json({ ok: true, csrfToken: result.value.session.csrfToken });
});

apiRoutes.post("/api/logout", async (c) => {
  const auth = requireAdmin(c.get("db"), sid(c));
  if (auth.ok && !csrfOk(c, auth.value.session.csrfToken)) {
    return c.json({ error: { code: "CSRF", message: "Tidak dapat menyelesaikan, coba lagi." } }, 400);
  }
  logout(c.get("db"), sid(c));
  c.header("Set-Cookie", clearCookie());
  return c.json({ ok: true });
});

apiRoutes.get("/api/public/karya", (c) => {
  return c.json({ items: publicItems(c.get("db"), c.req.query("kategori") || undefined) });
});

apiRoutes.get("/api/public/karya/:slug", (c) => {
  const item = publicItemBySlug(c.get("db"), c.req.param("slug"));
  if (!item) return c.json({ error: { code: "NOT_FOUND", message: "Tidak ditemukan." } }, 404);
  return c.json({ item });
});

apiRoutes.get("/api/public/situs", (c) => c.json({ site: getSite(c.get("db")) }));

apiRoutes.post("/api/admin/karya", async (c) => {
  const db = c.get("db");
  const auth = requireAdmin(db, sid(c));
  if (!auth.ok) return fail(c, auth);
  if (!csrfOk(c, auth.value.session.csrfToken)) {
    return c.json({ error: { code: "CSRF", message: "Tidak dapat menyelesaikan, coba lagi." } }, 400);
  }
  const key = c.req.header("idempotency-key");
  if (key) {
    const existing = db.prepare("SELECT response_status, response_body FROM idempotency_key WHERE key = ?").get(key) as
      | { response_status: number; response_body: string }
      | undefined;
    if (existing) return c.json(JSON.parse(existing.response_body), existing.response_status as 200);
  }
  const body = (await c.req.json()) as ItemInput;
  const created = createItem(db, body);
  if (!created.ok) return fail(c, created);
  const payload = { item: created.value, warning: created.warning };
  if (key) {
    db.prepare(
      `INSERT OR IGNORE INTO idempotency_key (key, admin_id, method, path, response_status, response_body, created_at)
       VALUES (?, ?, 'POST', '/api/admin/karya', ?, ?, ?)`,
    ).run(key, auth.value.admin.id, 201, JSON.stringify(payload), nowIso());
  }
  return c.json(payload, 201);
});

apiRoutes.patch("/api/admin/karya/:id", async (c) => {
  const db = c.get("db");
  const auth = requireAdmin(db, sid(c));
  if (!auth.ok) return fail(c, auth);
  if (!csrfOk(c, auth.value.session.csrfToken)) {
    return c.json({ error: { code: "CSRF", message: "Tidak dapat menyelesaikan, coba lagi." } }, 400);
  }
  const body = (await c.req.json()) as ItemInput;
  const saved = updateItem(db, c.req.param("id"), body);
  if (!saved.ok) return fail(c, saved);
  return c.json({ item: saved.value, warning: saved.warning });
});

apiRoutes.delete("/api/admin/karya/:id", async (c) => {
  const db = c.get("db");
  const auth = requireAdmin(db, sid(c));
  if (!auth.ok) return fail(c, auth);
  if (!csrfOk(c, auth.value.session.csrfToken)) {
    return c.json({ error: { code: "CSRF", message: "Tidak dapat menyelesaikan, coba lagi." } }, 400);
  }
  const item = itemById(db, c.req.param("id"));
  if (!item) return c.json({ error: { code: "NOT_FOUND", message: "Karya tidak ditemukan." } }, 404);
  deleteItemWithMedia(db, c.get("uploadDir"), item);
  const removed = deleteItem(db, item.id);
  if (!removed.ok) return fail(c, removed);
  return c.json({ ok: true });
});

apiRoutes.post("/api/admin/media", async (c) => {
  const db = c.get("db");
  const auth = requireAdmin(db, sid(c));
  if (!auth.ok) return fail(c, auth);
  if (!csrfOk(c, auth.value.session.csrfToken)) {
    return c.json({ error: { code: "CSRF", message: "Tidak dapat menyelesaikan, coba lagi." } }, 400);
  }
  const body = await parseBody(c);
  const file = files(body, "file")[0];
  if (!file) return c.json({ error: { code: "MEDIA", message: "Berkas wajib." } }, 422);
  const ownerItemId = String(body.ownerItemId ?? "") || null;
  const slot = String(body.slot ?? "gallery") as "cover" | "gallery" | "og" | "about";
  const uploaded = saveUpload(db, c.get("uploadDir"), {
    buffer: await fileBuffer(file),
    filename: file.name,
    ownerItemId,
    ownerSite: slot === "about",
    slot,
  });
  if (!uploaded.ok) return fail(c, uploaded);
  if (ownerItemId && (slot === "cover" || slot === "gallery" || slot === "og")) {
    const item = itemById(db, ownerItemId);
    if (item) {
      const next = toInput(item);
      if (slot === "cover") next.coverMediaId = uploaded.value.id;
      if (slot === "og") next.ogImageMediaId = uploaded.value.id;
      if (slot === "gallery") next.galleryMediaIds = [...next.galleryMediaIds, uploaded.value.id];
      updateItem(db, item.id, next);
    }
  }
  return c.json({ media: uploaded.value }, 201);
});

apiRoutes.patch("/api/admin/situs", async (c) => {
  const db = c.get("db");
  const auth = requireAdmin(db, sid(c));
  if (!auth.ok) return fail(c, auth);
  if (!csrfOk(c, auth.value.session.csrfToken)) {
    return c.json({ error: { code: "CSRF", message: "Tidak dapat menyelesaikan, coba lagi." } }, 400);
  }
  const body = await c.req.json();
  const saved = updateSite(db, { ...toSiteInput(getSite(db)), ...body });
  if (!saved.ok) return fail(c, saved);
  return c.json({ site: saved.value, warning: saved.warning });
});

apiRoutes.get("/api/admin/audit", (c) => {
  const auth = requireAdmin(c.get("db"), sid(c));
  if (!auth.ok) return fail(c, auth);
  return c.json({ events: listAudit(c.get("db")) });
});

apiRoutes.get("/api/admin/karya", (c) => {
  const auth = requireAdmin(c.get("db"), sid(c));
  if (!auth.ok) return fail(c, auth);
  return c.json({ items: cmsItems(c.get("db")) });
});
