import { mapSite, one, type Db } from "../db/client.js";
import { nowIso } from "../lib/time.js";
import { type SiteInput, validateSiteInput } from "../lib/validate.js";
import type { Result, SiteContent } from "../types/models.js";
import { writeAudit } from "./audit.js";

export function getSite(db: Db): SiteContent {
  const existing = one(db, "SELECT * FROM site_content WHERE id = 1", [], mapSite);
  if (existing) return existing;
  const now = nowIso();
  db.prepare(
    `INSERT INTO site_content (id, site_name, tagline, owner_name, role_headline, home_intro, about_body, skills, updated_at)
     VALUES (1, 'Amanaia Portfolio', '', 'Amanaia', '', '', '', '[]', ?)`,
  ).run(now);
  return one(db, "SELECT * FROM site_content WHERE id = 1", [], mapSite)!;
}

export function updateSite(db: Db, raw: SiteInput): Result<SiteContent> {
  const parsed = validateSiteInput(raw);
  if (Object.keys(parsed.errors).length) {
    return { ok: false, status: 422, code: "VALIDATION", message: "Periksa field yang ditandai.", fields: parsed.errors };
  }
  getSite(db);
  const v = parsed.value;
  const now = nowIso();
  db.prepare(
    `UPDATE site_content SET
      site_name=?, tagline=?, owner_name=?, role_headline=?, home_intro=?, about_body=?,
      about_photo_media_id=?, skills=?, cv_url=?, contact_email=?, contact_linkedin=?, contact_github=?,
      contact_other_label=?, contact_other_url=?, default_meta_title=?, default_meta_description=?, updated_at=?
     WHERE id=1`,
  ).run(
    v.siteName,
    v.tagline,
    v.ownerName,
    v.roleHeadline,
    v.homeIntro,
    v.aboutBody,
    v.aboutPhotoMediaId,
    JSON.stringify(v.skills),
    v.cvUrl,
    v.contactEmail,
    v.contactLinkedIn,
    v.contactGitHub,
    v.contactOtherLabel,
    v.contactOtherUrl,
    v.defaultMetaTitle,
    v.defaultMetaDescription,
    now,
  );
  writeAudit(db, {
    action: "site_update",
    entityType: "SiteContent",
    entityId: "1",
    summary: "Mengubah konten situs",
  });
  return { ok: true, value: getSite(db), warning: parsed.warning };
}

export function contactChannels(site: SiteContent): { label: string; href: string; external: boolean; note?: string }[] {
  const channels: { label: string; href: string; external: boolean; note?: string }[] = [];
  if (site.contactEmail) {
    channels.push({ label: "Email", href: `mailto:${site.contactEmail}`, external: false, note: site.contactEmail });
  }
  if (site.contactLinkedIn) {
    channels.push({ label: "LinkedIn", href: site.contactLinkedIn, external: true });
  }
  if (site.contactGitHub) {
    channels.push({ label: "GitHub", href: site.contactGitHub, external: true });
  }
  if (site.contactOtherLabel && site.contactOtherUrl) {
    channels.push({ label: site.contactOtherLabel, href: site.contactOtherUrl, external: true });
  }
  return channels;
}

export function toSiteInput(site: SiteContent): SiteInput {
  return {
    siteName: site.siteName,
    tagline: site.tagline,
    ownerName: site.ownerName,
    roleHeadline: site.roleHeadline,
    homeIntro: site.homeIntro,
    aboutBody: site.aboutBody,
    skills: site.skills,
    cvUrl: site.cvUrl,
    contactEmail: site.contactEmail,
    contactLinkedIn: site.contactLinkedIn,
    contactGitHub: site.contactGitHub,
    contactOtherLabel: site.contactOtherLabel,
    contactOtherUrl: site.contactOtherUrl,
    defaultMetaTitle: site.defaultMetaTitle,
    defaultMetaDescription: site.defaultMetaDescription,
    aboutPhotoMediaId: site.aboutPhotoMediaId,
  };
}
