import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createApp } from "../src/app.js";
import { openMemoryDb } from "../src/db/client.js";
import { migrate } from "../src/db/migrate.js";
import { newId } from "../src/lib/ids.js";
import { hashPassword } from "../src/lib/password.js";
import { nowIso } from "../src/lib/time.js";
import { getSite } from "../src/services/site.js";

export const ADMIN_LOGIN = "admin@example.com";
export const ADMIN_PASSWORD = "CorrectHorse9x";

export const PNG_1x1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

export async function makeTestApp() {
  const db = openMemoryDb();
  migrate(db);
  getSite(db);
  const passwordHash = await hashPassword(ADMIN_PASSWORD);
  db.prepare(
    `INSERT INTO admin_account (id, login_id, password_hash, display_name, created_at)
     VALUES (?, ?, ?, 'Amanaia', ?)`,
  ).run(newId(), ADMIN_LOGIN, passwordHash, nowIso());
  const uploadDir = fs.mkdtempSync(path.join(os.tmpdir(), "amanaia-"));
  const app = createApp(db, uploadDir);
  return { app, db, uploadDir };
}

export async function loginApi(app: ReturnType<typeof createApp>) {
  const res = await app.request("/api/login", {
    method: "POST",
    headers: { "content-type": "application/json", origin: "http://localhost" },
    body: JSON.stringify({ loginId: ADMIN_LOGIN, password: ADMIN_PASSWORD }),
  });
  const json = (await res.json()) as { csrfToken?: string };
  const setCookie = res.headers.get("set-cookie") ?? "";
  return { status: res.status, cookie: setCookie.split(";")[0] ?? "", csrf: json.csrfToken ?? "" };
}

export function authHeaders(cookie: string, csrf: string, extra?: Record<string, string>) {
  return {
    cookie,
    "x-csrf-token": csrf,
    origin: "http://localhost",
    ...extra,
  };
}

export function draftInput(over: Record<string, unknown> = {}) {
  return {
    title: "Draf uji",
    slug: "",
    summary: "",
    description: "",
    category: "lainnya",
    status: "draft",
    displayOrder: 10,
    featured: false,
    links: [],
    metaTitle: "",
    metaDescription: "",
    coverMediaId: null,
    galleryMediaIds: [],
    ogImageMediaId: null,
    ...over,
  };
}

export function publishedInput(over: Record<string, unknown> = {}) {
  return draftInput({
    title: "Karya terbit uji",
    slug: "karya-terbit-uji",
    summary: "Ringkasan cukup untuk kartu dan meta.",
    description: "Deskripsi lengkap karya terbit untuk uji.",
    category: "business-analysis",
    status: "published",
    displayOrder: 1,
    ...over,
  });
}
