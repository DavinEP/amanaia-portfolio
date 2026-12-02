import fs from "node:fs";
import path from "node:path";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import type { AppBindings } from "./app-context.js";
import type { Db } from "./db/client.js";
import { env } from "./env.js";
import { getSite } from "./services/site.js";
import { adminRoutes } from "./routes/admin.js";
import { apiRoutes } from "./routes/api.js";
import { notFound, publicRoutes } from "./routes/public.js";
import { ErrorPage } from "./views/public.js";

const SECURITY: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Content-Security-Policy":
    "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
};

const PUBLIC_FILES: Record<string, { name: string; type: string }> = {
  "/styles.css": { name: "styles.css", type: "text/css; charset=utf-8" },
  "/nav.js": { name: "nav.js", type: "text/javascript; charset=utf-8" },
  "/favicon.svg": { name: "favicon.svg", type: "image/svg+xml" },
};

function sendPublicFile(pathname: string) {
  const meta = PUBLIC_FILES[pathname];
  if (!meta) return null;
  const root = path.resolve("public");
  const dest = path.resolve(root, meta.name);
  const rel = path.relative(root, dest);
  if (!rel || rel.startsWith("..") || path.isAbsolute(rel)) return null;
  if (!fs.existsSync(dest)) return null;
  return { dest, type: meta.type };
}

export function createApp(db: Db, uploadDir: string) {
  const app = new Hono<AppBindings>();

  app.use(
    "*",
    bodyLimit({
      maxSize: 6 * 1024 * 1024,
      onError: (c) => c.json({ error: { code: "PAYLOAD", message: "Berkas terlalu besar." } }, 413),
    }),
  );

  app.use("*", async (c, next) => {
    c.set("db", db);
    c.set("uploadDir", uploadDir);
    for (const [key, value] of Object.entries(SECURITY)) c.header(key, value);
    if (env.sessionSecure) {
      c.header("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    }
    await next();
  });

  app.onError((_err, c) => {
    console.error("app_error");
    try {
      return c.html(<ErrorPage site={getSite(c.get("db"))} />, 500);
    } catch {
      return c.html(<ErrorPage />, 500);
    }
  });

  app.route("/", publicRoutes);
  app.route("/", adminRoutes);
  app.route("/", apiRoutes);

  app.get("/styles.css", (c) => {
    const file = sendPublicFile("/styles.css");
    if (!file) return c.body("not found", 404);
    return c.body(new Uint8Array(fs.readFileSync(file.dest)), 200, {
      "Content-Type": file.type,
      "X-Content-Type-Options": "nosniff",
    });
  });
  app.get("/nav.js", (c) => {
    const file = sendPublicFile("/nav.js");
    if (!file) return c.body("not found", 404);
    return c.body(new Uint8Array(fs.readFileSync(file.dest)), 200, {
      "Content-Type": file.type,
      "X-Content-Type-Options": "nosniff",
    });
  });
  app.get("/favicon.svg", (c) => {
    const file = sendPublicFile("/favicon.svg");
    if (!file) return c.body("not found", 404);
    return c.body(new Uint8Array(fs.readFileSync(file.dest)), 200, {
      "Content-Type": file.type,
      "X-Content-Type-Options": "nosniff",
    });
  });

  app.notFound((c) => notFound(c));
  return app;
}
