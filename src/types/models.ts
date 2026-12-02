import type { Category, ItemLink, ItemStatus } from "../lib/validate.js";

export type AdminAccount = {
  id: string;
  loginId: string;
  passwordHash: string;
  displayName: string;
  createdAt: string;
  lastLoginAt: string | null;
};

export type SessionRow = {
  id: string;
  adminId: string;
  csrfToken: string;
  createdAt: string;
  lastSeenAt: string;
  idleExpiresAt: string;
  absoluteExpiresAt: string;
};

export type SiteContent = {
  id: 1;
  siteName: string;
  tagline: string;
  ownerName: string;
  roleHeadline: string;
  homeIntro: string;
  aboutBody: string;
  aboutPhotoMediaId: string | null;
  skills: string[];
  cvUrl: string;
  contactEmail: string;
  contactLinkedIn: string;
  contactGitHub: string;
  contactOtherLabel: string;
  contactOtherUrl: string;
  defaultMetaTitle: string;
  defaultMetaDescription: string;
  updatedAt: string;
};

export type PortfolioItem = {
  id: string;
  title: string;
  slug: string | null;
  summary: string | null;
  description: string;
  category: Category;
  status: ItemStatus;
  displayOrder: number;
  featured: boolean;
  coverMediaId: string | null;
  galleryMediaIds: string[];
  links: ItemLink[];
  metaTitle: string | null;
  metaDescription: string | null;
  ogImageMediaId: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type MediaAsset = {
  id: string;
  kind: "image";
  originalFilename: string;
  storedName: string;
  contentType: string;
  byteSize: number;
  width: number | null;
  height: number | null;
  altText: string | null;
  uploadedAt: string;
  ownerItemId: string | null;
  ownerSite: boolean;
};

export type AuditEvent = {
  id: string;
  at: string;
  actor: string;
  action: string;
  entityType: string | null;
  entityId: string | null;
  summary: string;
};

export type Result<T> =
  | { ok: true; value: T; warning?: string }
  | { ok: false; status: number; code: string; message: string; fields?: Record<string, string> };
