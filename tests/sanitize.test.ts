import assert from "node:assert/strict";
import { test } from "node:test";
import { sanitizeRichText } from "../src/lib/sanitize.js";

test("plain text becomes paragraphs", () => {
  const result = sanitizeRichText("Halo\n\nDunia", 1000);
  assert.equal(result.html, "<p>Halo</p><p>Dunia</p>");
  assert.equal(result.stripped, false);
});

test("strips script and javascript urls", () => {
  const result = sanitizeRichText(
    `<p>aman</p><script>alert(1)</script><a href="javascript:alert(1)">x</a><a href="https://example.com">ok</a>`,
    5000,
  );
  assert.equal(result.stripped, true);
  assert.match(result.html, /<p>aman<\/p>/);
  assert.doesNotMatch(result.html, /script/i);
  assert.doesNotMatch(result.html, /javascript:/i);
  assert.match(result.html, /https:\/\/example.com/);
});

test("strips event handlers and keeps emphasis", () => {
  const result = sanitizeRichText(`<p onclick="evil()">tebal <b>ok</b></p>`, 1000);
  assert.equal(result.stripped, true);
  assert.match(result.html, /<strong>ok<\/strong>/);
  assert.doesNotMatch(result.html, /onclick/);
});
