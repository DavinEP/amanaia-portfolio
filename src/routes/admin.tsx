import { Hono } from "hono";
import type { AppBindings } from "../app-context.js";
import { fileBuffer, files, itemFromBody, parseBody, siteFromBody, str } from "../lib/forms.js";
import { COOKIE, asPageStatus, clearCookie, clientIp, csrfMatch, readCookie, sameOrigin, sessionCookie } from "../lib/http.js";
import { login, logout, requireAdmin } from "../services/auth.js";
import { listAudit } from "../services/audit.js";
import { cmsItems, counts, createItem, deleteItem, itemById, toInput, updateItem } from "../services/items.js";
import { deleteItemWithMedia, deleteMedia, saveUpload } from "../services/media.js";
import { getSite, updateSite } from "../services/site.js";
import {
  AuditPage,
  CmsListPage,
  DashboardPage,
  EditorPage,
  LoginPage,
  SitePage,
} from "../views/cms.js";

export const adminRoutes = new Hono<AppBindings>();

function sessionId(c: { req: { header: (n: string) => string | undefined } }) {
  return readCookie(c.req.header("cookie"), COOKIE);
}

function csrfOk(c: Parameters<typeof sameOrigin>[0], token: string, provided: string) {
  return sameOrigin(c) && csrfMatch(token, provided);
}

adminRoutes.get("/admin/login", (c) => {
  const auth = requireAdmin(c.get("db"), sessionId(c));
  if (auth.ok) return c.redirect("/admin");
  return c.html(<LoginPage error={c.req.query("e") || undefined} expired={c.req.query("expired") === "1"} />);
});

adminRoutes.post("/admin/login", async (c) => {
  if (!sameOrigin(c)) return c.html(<LoginPage error="Tidak dapat menyelesaikan, coba lagi." />, 400);
  const body = await parseBody(c);
  const result = await login(c.get("db"), {
    loginId: str(body, "loginId"),
    password: str(body, "password"),
    ip: clientIp(c),
  });
  if (!result.ok) {
    return c.html(<LoginPage error={result.message} />, asPageStatus(result.status));
  }
  c.header("Set-Cookie", sessionCookie(result.value.session.id, 24 * 3600));
  return c.redirect("/admin");
});

adminRoutes.post("/admin/logout", async (c) => {
  const auth = requireAdmin(c.get("db"), sessionId(c));
  if (auth.ok) {
    const body = await parseBody(c);
    if (!csrfOk(c, auth.value.session.csrfToken, str(body, "csrf"))) {
      return c.html(<LoginPage error="Tidak dapat menyelesaikan, coba lagi." />, 400);
    }
    logout(c.get("db"), sessionId(c));
  }
  c.header("Set-Cookie", clearCookie());
  return c.redirect("/admin/login");
});

adminRoutes.use("/admin/*", async (c, next) => {
  if (c.req.path === "/admin/login") return next();
  const auth = requireAdmin(c.get("db"), sessionId(c));
  if (!auth.ok) {
    if (c.req.method !== "GET") {
      c.header("Set-Cookie", clearCookie());
      return c.redirect("/admin/login?expired=1");
    }
    return c.redirect("/admin/login");
  }
  c.set("csrf" as never, auth.value.session.csrfToken as never);
  await next();
});

adminRoutes.get("/admin", (c) => {
  const auth = requireAdmin(c.get("db"), sessionId(c));
  if (!auth.ok) return c.redirect("/admin/login");
  return c.html(
    <DashboardPage csrf={auth.value.session.csrfToken} counts={counts(c.get("db"))} toast={c.req.query("ok") || undefined} />,
  );
});

adminRoutes.get("/admin/karya", (c) => {
  const auth = requireAdmin(c.get("db"), sessionId(c));
  if (!auth.ok) return c.redirect("/admin/login");
  return c.html(
    <CmsListPage csrf={auth.value.session.csrfToken} items={cmsItems(c.get("db"))} toast={c.req.query("ok") || undefined} />,
  );
});

adminRoutes.get("/admin/karya/baru", (c) => {
  const auth = requireAdmin(c.get("db"), sessionId(c));
  if (!auth.ok) return c.redirect("/admin/login");
  return c.html(<EditorPage csrf={auth.value.session.csrfToken} />);
});

adminRoutes.get("/admin/karya/:id", (c) => {
  const auth = requireAdmin(c.get("db"), sessionId(c));
  if (!auth.ok) return c.redirect("/admin/login");
  const item = itemById(c.get("db"), c.req.param("id"));
  if (!item) return c.redirect("/admin/karya");
  return c.html(
    <EditorPage csrf={auth.value.session.csrfToken} item={item} toast={c.req.query("ok") || undefined} />,
  );
});

adminRoutes.post("/admin/karya", async (c) => {
  const db = c.get("db");
  const auth = requireAdmin(db, sessionId(c));
  if (!auth.ok) return c.redirect("/admin/login?expired=1");
  const body = await parseBody(c);
  if (!csrfOk(c, auth.value.session.csrfToken, str(body, "csrf"))) {
    return c.html(<EditorPage csrf={auth.value.session.csrfToken} errorBanner="Tidak dapat menyelesaikan, coba lagi." />, 400);
  }
  const input = itemFromBody(body);
  const created = createItem(db, input);
  if (!created.ok) {
    return c.html(
      <EditorPage csrf={auth.value.session.csrfToken} errors={created.fields} errorBanner={created.message} />,
      asPageStatus(created.status),
    );
  }
  const cover = files(body, "cover")[0];
  if (cover) {
    const uploaded = saveUpload(db, c.get("uploadDir"), {
      buffer: await fileBuffer(cover),
      filename: cover.name,
      ownerItemId: created.value.id,
      slot: "cover",
    });
    if (uploaded.ok) {
      updateItem(db, created.value.id, { ...toInput(created.value), coverMediaId: uploaded.value.id });
    } else {
      return c.html(
        <EditorPage
          csrf={auth.value.session.csrfToken}
          item={itemById(db, created.value.id)!}
          errorBanner={uploaded.message}
        />,
        asPageStatus(uploaded.status),
      );
    }
  }
  const galleryFiles = files(body, "gallery");
  for (const file of galleryFiles) {
    const uploaded = saveUpload(db, c.get("uploadDir"), {
      buffer: await fileBuffer(file),
      filename: file.name,
      ownerItemId: created.value.id,
      slot: "gallery",
    });
    if (uploaded.ok) {
      const latest = itemById(db, created.value.id)!;
      updateItem(db, latest.id, toInput({ ...latest, galleryMediaIds: [...latest.galleryMediaIds, uploaded.value.id] }));
    }
  }
  return c.redirect("/admin/karya?ok=Karya+disimpan");
});

adminRoutes.post("/admin/karya/:id", async (c) => {
  const db = c.get("db");
  const auth = requireAdmin(db, sessionId(c));
  if (!auth.ok) return c.redirect("/admin/login?expired=1");
  const item = itemById(db, c.req.param("id"));
  if (!item) return c.redirect("/admin/karya");
  const body = await parseBody(c);
  if (!csrfOk(c, auth.value.session.csrfToken, str(body, "csrf"))) {
    return c.html(<EditorPage csrf={auth.value.session.csrfToken} item={item} errorBanner="Tidak dapat menyelesaikan, coba lagi." />, 400);
  }
  let next = itemFromBody(body, toInput(item));
  const cover = files(body, "cover")[0];
  if (cover) {
    const uploaded = saveUpload(db, c.get("uploadDir"), {
      buffer: await fileBuffer(cover),
      filename: cover.name,
      ownerItemId: item.id,
      slot: "cover",
    });
    if (!uploaded.ok) {
      return c.html(<EditorPage csrf={auth.value.session.csrfToken} item={item} errorBanner={uploaded.message} />, asPageStatus(uploaded.status));
    }
    next = { ...next, coverMediaId: uploaded.value.id };
  }
  const galleryFiles = files(body, "gallery");
  const galleryIds = [...next.galleryMediaIds];
  for (const file of galleryFiles) {
    const uploaded = saveUpload(db, c.get("uploadDir"), {
      buffer: await fileBuffer(file),
      filename: file.name,
      ownerItemId: item.id,
      slot: "gallery",
    });
    if (uploaded.ok) galleryIds.push(uploaded.value.id);
    else {
      return c.html(<EditorPage csrf={auth.value.session.csrfToken} item={item} errorBanner={uploaded.message} />, asPageStatus(uploaded.status));
    }
  }
  next = { ...next, galleryMediaIds: galleryIds };
  const saved = updateItem(db, item.id, next);
  if (!saved.ok) {
    return c.html(
      <EditorPage csrf={auth.value.session.csrfToken} item={item} errors={saved.fields} errorBanner={saved.message} />,
      asPageStatus(saved.status),
    );
  }
  const msg = saved.value.status === "published" ? "Diterbitkan" : "Karya disimpan";
  return c.redirect(`/admin/karya/${item.id}?ok=${encodeURIComponent(msg)}`);
});

adminRoutes.post("/admin/karya/:id/hapus", async (c) => {
  const db = c.get("db");
  const auth = requireAdmin(db, sessionId(c));
  if (!auth.ok) return c.redirect("/admin/login?expired=1");
  const body = await parseBody(c);
  if (!csrfOk(c, auth.value.session.csrfToken, str(body, "csrf"))) {
    return c.redirect("/admin/karya");
  }
  const item = itemById(db, c.req.param("id"));
  if (!item) return c.redirect("/admin/karya");
  deleteItemWithMedia(db, c.get("uploadDir"), item);
  const removed = deleteItem(db, item.id);
  if (!removed.ok) return c.redirect("/admin/karya");
  return c.redirect("/admin/karya?ok=Dihapus");
});

adminRoutes.get("/admin/situs", (c) => {
  const auth = requireAdmin(c.get("db"), sessionId(c));
  if (!auth.ok) return c.redirect("/admin/login");
  return c.html(
    <SitePage csrf={auth.value.session.csrfToken} site={getSite(c.get("db"))} toast={c.req.query("ok") || undefined} />,
  );
});

adminRoutes.post("/admin/situs", async (c) => {
  const db = c.get("db");
  const auth = requireAdmin(db, sessionId(c));
  if (!auth.ok) return c.redirect("/admin/login?expired=1");
  const body = await parseBody(c);
  if (!csrfOk(c, auth.value.session.csrfToken, str(body, "csrf"))) {
    return c.html(<SitePage csrf={auth.value.session.csrfToken} site={getSite(db)} errors={{}} />, 400);
  }
  const site = getSite(db);
  let aboutId = site.aboutPhotoMediaId;
  if (str(body, "removeAboutPhoto") === "1" && aboutId) {
    deleteMedia(db, c.get("uploadDir"), aboutId);
    aboutId = null;
  }
  const photo = files(body, "aboutPhoto")[0];
  if (photo) {
    const uploaded = saveUpload(db, c.get("uploadDir"), {
      buffer: await fileBuffer(photo),
      filename: photo.name,
      ownerSite: true,
      slot: "about",
    });
    if (!uploaded.ok) {
      return c.html(<SitePage csrf={auth.value.session.csrfToken} site={site} errors={{ aboutPhoto: uploaded.message }} />);
    }
    aboutId = uploaded.value.id;
  }
  const saved = updateSite(db, siteFromBody(body, aboutId));
  if (!saved.ok) {
    return c.html(<SitePage csrf={auth.value.session.csrfToken} site={site} errors={saved.fields} />);
  }
  return c.redirect("/admin/situs?ok=Konten+situs+disimpan");
});

adminRoutes.get("/admin/audit", (c) => {
  const auth = requireAdmin(c.get("db"), sessionId(c));
  if (!auth.ok) return c.redirect("/admin/login");
  return c.html(<AuditPage csrf={auth.value.session.csrfToken} events={listAudit(c.get("db"))} />);
});
