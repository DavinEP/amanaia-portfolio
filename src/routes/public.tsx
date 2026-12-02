import { Hono } from "hono";
import fs from "node:fs";
import type { AppBindings } from "../app-context.js";
import { COOKIE, readCookie } from "../lib/http.js";
import { readSession } from "../services/auth.js";
import { featuredPublicItems, publicItemBySlug, publicItems } from "../services/items.js";
import { mediaById, mediaFilePath, publicMediaAllowed } from "../services/media.js";
import { getSite } from "../services/site.js";
import {
  AboutPage,
  ContactPage,
  DetailPage,
  ErrorPage,
  HomePage,
  NotFoundPage,
  WorksPage,
} from "../views/public.js";

export const publicRoutes = new Hono<AppBindings>();

publicRoutes.get("/", (c) => {
  const db = c.get("db");
  const site = getSite(db);
  return c.html(<HomePage site={site} featured={featuredPublicItems(db)} />);
});

publicRoutes.get("/tentang", (c) => {
  const site = getSite(c.get("db"));
  return c.html(<AboutPage site={site} />);
});

publicRoutes.get("/karya", (c) => {
  const db = c.get("db");
  const site = getSite(db);
  const category = c.req.query("kategori") || "all";
  const items = publicItems(db, category === "all" ? undefined : category);
  const all = publicItems(db);
  const filteredEmpty = all.length > 0 && items.length === 0;
  return c.html(
    <WorksPage site={site} items={items} category={category} filteredEmpty={filteredEmpty} />,
  );
});

publicRoutes.get("/karya/:slug", (c) => {
  const db = c.get("db");
  const site = getSite(db);
  const slug = c.req.param("slug").toLowerCase();
  const item = publicItemBySlug(db, slug);
  if (!item) return c.html(<NotFoundPage site={site} />, 404);
  return c.html(<DetailPage site={site} item={item} />);
});

publicRoutes.get("/kontak", (c) => {
  return c.html(<ContactPage site={getSite(c.get("db"))} />);
});

publicRoutes.get("/media/:id", (c) => {
  const db = c.get("db");
  const media = mediaById(db, c.req.param("id"));
  if (!media) return c.html(<NotFoundPage site={getSite(db)} />, 404);
  const session = readSession(db, readCookie(c.req.header("cookie"), COOKIE));
  if (!publicMediaAllowed(db, media) && !session) {
    return c.html(<NotFoundPage site={getSite(db)} />, 404);
  }
  const filePath = mediaFilePath(c.get("uploadDir"), media);
  if (!filePath || !fs.existsSync(filePath)) return c.html(<NotFoundPage site={getSite(db)} />, 404);
  const buf = fs.readFileSync(filePath);
  return c.body(new Uint8Array(buf), 200, {
    "Content-Type": media.contentType,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private, max-age=3600",
  });
});

publicRoutes.get("/healthz", (c) => c.json({ ok: true }));

export function notFound(c: { get: (k: "db") => ReturnType<typeof c.get> } | any) {
  try {
    return c.html(<NotFoundPage site={getSite(c.get("db"))} />, 404);
  } catch {
    return c.html(<ErrorPage />, 404);
  }
}
