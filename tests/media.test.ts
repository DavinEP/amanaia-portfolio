import assert from "node:assert/strict";
import { test } from "node:test";
import { inspectImage } from "../src/lib/media-type.js";
import { createItem } from "../src/services/items.js";
import { publicMediaAllowed, saveUpload } from "../src/services/media.js";
import { PNG_1x1, draftInput, makeTestApp, publishedInput } from "./helpers.js";

test("accepts png and rejects svg, empty, and oversized", () => {
  assert.equal(inspectImage(PNG_1x1).ok, true);
  assert.equal(inspectImage(Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'></svg>")).ok, false);
  assert.equal(inspectImage(Buffer.alloc(0)).ok, false);
  const big = Buffer.alloc(5_242_881, 0xff);
  big[0] = 0xff;
  big[1] = 0xd8;
  big[2] = 0xff;
  assert.equal(inspectImage(big).ok, false);
});

test("draft cover is not public", async () => {
  const { db, uploadDir } = await makeTestApp();
  const item = createItem(db, draftInput({ title: "Dengan sampul" }));
  assert.ok(item.ok);
  const uploaded = saveUpload(db, uploadDir, {
    buffer: PNG_1x1,
    filename: "cover.png",
    ownerItemId: item.value.id,
    slot: "cover",
  });
  assert.ok(uploaded.ok);
  assert.equal(publicMediaAllowed(db, uploaded.value), false);
});

test("published cover is public", async () => {
  const { db, uploadDir } = await makeTestApp();
  const item = createItem(db, publishedInput({ slug: "dengan-gambar" }));
  assert.ok(item.ok);
  const uploaded = saveUpload(db, uploadDir, {
    buffer: PNG_1x1,
    filename: "cover.png",
    ownerItemId: item.value.id,
    slot: "cover",
  });
  assert.ok(uploaded.ok);
  assert.equal(publicMediaAllowed(db, uploaded.value), true);
});
