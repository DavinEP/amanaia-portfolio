import assert from "node:assert/strict";
import { test } from "node:test";
import { createItem, publicItemBySlug, publicItems, updateItem } from "../src/services/items.js";
import { login } from "../src/services/auth.js";
import {
  ADMIN_LOGIN,
  authHeaders,
  draftInput,
  loginApi,
  makeTestApp,
  publishedInput,
} from "./helpers.js";

test("draft is omitted from public list and slug is 404", async () => {
  const { db } = await makeTestApp();
  const created = createItem(db, draftInput({ title: "Rahasia", slug: "contoh-draf" }));
  assert.equal(created.ok, true);
  if (!created.ok) return;
  assert.equal(publicItems(db).length, 0);
  assert.equal(publicItemBySlug(db, "contoh-draf"), null);
});

test("published item appears on public list and detail", async () => {
  const { db } = await makeTestApp();
  const created = createItem(db, publishedInput({ slug: "onboarding" }));
  assert.equal(created.ok, true);
  assert.equal(publicItems(db).length, 1);
  assert.equal(publicItemBySlug(db, "onboarding")?.title, "Karya terbit uji");
});

test("unpublish hides public detail", async () => {
  const { db } = await makeTestApp();
  const created = createItem(db, publishedInput({ slug: "hilang" }));
  assert.ok(created.ok);
  const pulled = updateItem(db, created.value.id, {
    ...publishedInput({ slug: "hilang" }),
    status: "draft",
    title: created.value.title,
    summary: created.value.summary ?? "",
    description: created.value.description,
  });
  assert.ok(pulled.ok);
  assert.equal(publicItemBySlug(db, "hilang"), null);
});

test("duplicate slug is rejected", async () => {
  const { db } = await makeTestApp();
  assert.ok(createItem(db, publishedInput({ slug: "sama" })).ok);
  const second = createItem(db, publishedInput({ slug: "sama", title: "Lain" }));
  assert.equal(second.ok, false);
  if (!second.ok) assert.equal(second.fields?.slug, "Slug sudah dipakai.");
});

test("seventh published featured is rejected", async () => {
  const { db } = await makeTestApp();
  for (let i = 0; i < 6; i += 1) {
    const result = createItem(
      db,
      publishedInput({ slug: `feat-${i}`, title: `Feat ${i}`, featured: true, displayOrder: i }),
    );
    assert.ok(result.ok, `feat ${i}`);
  }
  const seventh = createItem(
    db,
    publishedInput({ slug: "feat-6", title: "Feat 6", featured: true }),
  );
  assert.equal(seventh.ok, false);
  if (!seventh.ok) assert.match(seventh.fields?.featured ?? "", /Maksimal 6/);
});

test("wrong login is generic and creates no session", async () => {
  const { db } = await makeTestApp();
  const result = await login(db, { loginId: ADMIN_LOGIN, password: "wrong-password-1", ip: "1.1.1.1" });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.message, "Kredensial tidak cocok.");
    assert.doesNotMatch(result.message, /sandi/i);
  }
});

test("HTTP draft slug and missing slug both 404 without draft body", async () => {
  const { app, db } = await makeTestApp();
  createItem(db, draftInput({ title: "Draf rahasia isi", slug: "contoh-draf", description: "ISI DRAF RAHASIA" }));
  const draftRes = await app.request("/karya/contoh-draf");
  const missingRes = await app.request("/karya/tidak-ada-slug");
  assert.equal(draftRes.status, 404);
  assert.equal(missingRes.status, 404);
  const draftHtml = await draftRes.text();
  const missingHtml = await missingRes.text();
  assert.match(draftHtml, /Halaman tidak ditemukan/);
  assert.doesNotMatch(draftHtml, /ISI DRAF RAHASIA/);
  assert.doesNotMatch(draftHtml, /Draf rahasia isi/);
  assert.match(missingHtml, /Halaman tidak ditemukan/);
});

test("admin API CRUD and public reflection", async () => {
  const { app } = await makeTestApp();
  const session = await loginApi(app);
  assert.equal(session.status, 200);
  const created = await app.request("/api/admin/karya", {
    method: "POST",
    headers: authHeaders(session.cookie, session.csrf, { "content-type": "application/json" }),
    body: JSON.stringify(publishedInput({ slug: "api-karya" })),
  });
  assert.equal(created.status, 201);
  const publicRes = await app.request("/api/public/karya/api-karya");
  assert.equal(publicRes.status, 200);
  const cms = await app.request("/admin/karya");
  assert.equal(cms.status, 302);
  const withCookie = await app.request("/admin/karya", { headers: { cookie: session.cookie } });
  assert.equal(withCookie.status, 200);
  const guest = await app.request("/admin/karya");
  assert.equal(guest.status, 302);
});

test("login failure then success", async () => {
  const { app } = await makeTestApp();
  const bad = await app.request("/api/login", {
    method: "POST",
    headers: { "content-type": "application/json", origin: "http://localhost" },
    body: JSON.stringify({ loginId: ADMIN_LOGIN, password: "nope-nope-nope1" }),
  });
  assert.equal(bad.status, 401);
  const ok = await loginApi(app);
  assert.equal(ok.status, 200);
});

test("empty public list and contact empty states", async () => {
  const { app } = await makeTestApp();
  const karya = await app.request("/karya");
  const kontak = await app.request("/kontak");
  assert.equal(karya.status, 200);
  assert.match(await karya.text(), /Belum ada karya yang diterbitkan/);
  assert.match(await kontak.text(), /Kanal kontak belum diisi/);
});
