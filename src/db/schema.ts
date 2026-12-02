export const SCHEMA = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS admin_account (
  id TEXT PRIMARY KEY,
  login_id TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  display_name TEXT NOT NULL,
  created_at TEXT NOT NULL,
  last_login_at TEXT
);

CREATE TABLE IF NOT EXISTS session (
  id TEXT PRIMARY KEY,
  admin_id TEXT NOT NULL,
  csrf_token TEXT NOT NULL,
  created_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  idle_expires_at TEXT NOT NULL,
  absolute_expires_at TEXT NOT NULL,
  FOREIGN KEY (admin_id) REFERENCES admin_account(id)
);

CREATE TABLE IF NOT EXISTS site_content (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  site_name TEXT NOT NULL,
  tagline TEXT,
  owner_name TEXT NOT NULL,
  role_headline TEXT,
  home_intro TEXT,
  about_body TEXT,
  about_photo_media_id TEXT,
  skills TEXT NOT NULL DEFAULT '[]',
  cv_url TEXT,
  contact_email TEXT,
  contact_linkedin TEXT,
  contact_github TEXT,
  contact_other_label TEXT,
  contact_other_url TEXT,
  default_meta_title TEXT,
  default_meta_description TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS portfolio_item (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT UNIQUE,
  summary TEXT,
  description TEXT,
  category TEXT NOT NULL DEFAULT 'lainnya',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  display_order INTEGER NOT NULL DEFAULT 100,
  featured INTEGER NOT NULL DEFAULT 0 CHECK (featured IN (0, 1)),
  cover_media_id TEXT,
  gallery_media_ids TEXT NOT NULL DEFAULT '[]',
  links TEXT NOT NULL DEFAULT '[]',
  meta_title TEXT,
  meta_description TEXT,
  og_image_media_id TEXT,
  published_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS media_asset (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL DEFAULT 'image',
  original_filename TEXT NOT NULL,
  stored_name TEXT NOT NULL,
  content_type TEXT NOT NULL,
  byte_size INTEGER NOT NULL,
  width INTEGER,
  height INTEGER,
  alt_text TEXT,
  uploaded_at TEXT NOT NULL,
  owner_item_id TEXT,
  owner_site INTEGER NOT NULL DEFAULT 0 CHECK (owner_site IN (0, 1))
);

CREATE TABLE IF NOT EXISTS audit_event (
  id TEXT PRIMARY KEY,
  at TEXT NOT NULL,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id TEXT,
  summary TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS login_attempt (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  login_id TEXT NOT NULL,
  ip TEXT NOT NULL,
  at TEXT NOT NULL,
  success INTEGER NOT NULL CHECK (success IN (0, 1))
);

CREATE TABLE IF NOT EXISTS idempotency_key (
  key TEXT PRIMARY KEY,
  admin_id TEXT NOT NULL,
  method TEXT NOT NULL,
  path TEXT NOT NULL,
  response_status INTEGER NOT NULL,
  response_body TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_item_public
  ON portfolio_item(status, display_order, published_at, title);
CREATE INDEX IF NOT EXISTS idx_audit_at ON audit_event(at);
CREATE INDEX IF NOT EXISTS idx_login_attempt ON login_attempt(login_id, ip, at);
CREATE INDEX IF NOT EXISTS idx_session_admin ON session(admin_id);
`;
