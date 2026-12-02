import assert from "node:assert/strict";
import { test } from "node:test";
import { updateSite } from "../src/services/site.js";
import { authHeaders, loginApi, makeTestApp } from "./helpers.js";

test("site content updates appear on public pages", async () => {
  const { db } = await makeTestApp();
  const saved = updateSite(db, {
    siteName: "Amanaia Portfolio",
    tagline: "Dari kebutuhan ke spesifikasi",
    ownerName: "Amanaia",
    roleHeadline: "Business analyst",
    homeIntro: "Intro beranda dari CMS.",
    aboutBody: "Teks tentang dari CMS.",
    skills: ["User story"],
    cvUrl: "",
    contactEmail: "recruiter@example.com",
    contactLinkedIn: "",
    contactGitHub: "",
    contactOtherLabel: "",
    contactOtherUrl: "",
    defaultMetaTitle: "",
    defaultMetaDescription: "",
    aboutPhotoMediaId: null,
  });
  assert.ok(saved.ok);
  const { app } = await makeTestApp();
  const session = await loginApi(app);
  const patch = await app.request("/api/admin/situs", {
    method: "PATCH",
    headers: authHeaders(session.cookie, session.csrf, { "content-type": "application/json" }),
    body: JSON.stringify({
      homeIntro: "Intro lewat API",
      aboutBody: "Tentang lewat API",
      contactEmail: "hello@example.com",
      ownerName: "Amanaia",
      siteName: "Amanaia Portfolio",
    }),
  });
  assert.equal(patch.status, 200);
  const home = await app.request("/");
  const about = await app.request("/tentang");
  const contact = await app.request("/kontak");
  assert.match(await home.text(), /Intro lewat API/);
  assert.match(await about.text(), /Tentang lewat API/);
  assert.match(await contact.text(), /hello@example.com/);
});
