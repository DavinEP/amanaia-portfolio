import assert from "node:assert/strict";
import { test } from "node:test";
import { validateItemInput } from "../src/lib/validate.js";
import { draftInput, publishedInput } from "./helpers.js";

test("draft without slug is allowed", () => {
  const parsed = validateItemInput(draftInput({ title: "Judul" }));
  assert.deepEqual(parsed.errors, {});
  assert.equal(parsed.value.status, "draft");
});

test("rejects empty title", () => {
  const parsed = validateItemInput(draftInput({ title: "  " }));
  assert.equal(parsed.errors.title, "Judul wajib diisi.");
});

test("publish requires slug summary description", () => {
  const parsed = validateItemInput(publishedInput({ slug: "", summary: "", description: "" }));
  assert.ok(parsed.errors.slug);
  assert.ok(parsed.errors.summary);
  assert.ok(parsed.errors.description);
});

test("rejects javascript link", () => {
  const parsed = validateItemInput(
    publishedInput({
      links: [{ label: "x", url: "javascript:alert(1)" }],
    }),
  );
  assert.ok(parsed.errors["links.0.url"]);
});
