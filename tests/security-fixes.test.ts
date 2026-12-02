import assert from "node:assert/strict";
import path from "node:path";
import { test } from "node:test";
import { sanitizeRichText } from "../src/lib/sanitize.js";
import { containedFile } from "../src/services/media.js";
import { login } from "../src/services/auth.js";
import { ADMIN_LOGIN, ADMIN_PASSWORD, loginApi, makeTestApp } from "./helpers.js";

test("origin absent is rejected on login mutation", async () => {
  const { app } = await makeTestApp();
  const res = await app.request("/api/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ loginId: ADMIN_LOGIN, password: ADMIN_PASSWORD }),
  });
  assert.equal(res.status, 400);
});

test("rotating X-Forwarded-For does not reset login rate limit", async () => {
  const { app } = await makeTestApp();
  let last = 0;
  for (let i = 0; i < 11; i += 1) {
    const res = await app.request("/api/login", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost",
        "x-forwarded-for": `203.0.113.${i}`,
      },
      body: JSON.stringify({ loginId: ADMIN_LOGIN, password: "wrong-password-1" }),
    });
    last = res.status;
  }
  assert.equal(last, 429);
});

test("unknown login id still fails generically", async () => {
  const { db } = await makeTestApp();
  const result = await login(db, {
    loginId: "nobody@example.com",
    password: "wrong-password-1",
    ip: "9.9.9.9",
  });
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.message, "Kredensial tidak cocok.");
});

test("sanitizer uses allowlist and does not slice mid-tag", () => {
  const result = sanitizeRichText(
    `<p>aman</p><script>alert(1)</script><a href="javascript:alert(1)">x</a><a href="https://example.com">ok</a>`,
    5000,
  );
  assert.equal(result.stripped, true);
  assert.match(result.html, /ok/);
  assert.doesNotMatch(result.html, /script/i);
  assert.doesNotMatch(result.html, /javascript:/i);
  assert.match(result.html, />$/);
});

test("media stored_name traversal stays inside upload dir or is rejected", () => {
  const root = path.resolve("C:\\tmp\\amanaia-uploads");
  assert.equal(containedFile(root, "../secret.txt"), null);
  assert.equal(containedFile(root, "..\\secret.txt"), null);
  assert.equal(containedFile(root, "foo/bar.png"), null);
  const ok = containedFile(root, "abc.png");
  assert.ok(ok);
  assert.equal(ok, path.resolve(root, "abc.png"));
});

test("loginApi still works with Origin", async () => {
  const { app } = await makeTestApp();
  const session = await loginApi(app);
  assert.equal(session.status, 200);
  assert.ok(session.csrf);
});
