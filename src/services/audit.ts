import { newId } from "../lib/ids.js";
import { nowIso } from "../lib/time.js";
import type { Db } from "../db/client.js";
import type { AuditEvent } from "../types/models.js";

export type AuditAction =
  | "login_success"
  | "login_failure"
  | "logout"
  | "item_create"
  | "item_update"
  | "item_delete"
  | "item_publish"
  | "item_unpublish"
  | "media_upload"
  | "media_delete"
  | "site_update";

export function writeAudit(
  db: Db,
  input: {
    action: AuditAction;
    entityType?: string;
    entityId?: string | null;
    summary: string;
    required?: boolean;
  },
): void {
  const summary = input.summary.slice(0, 200);
  try {
    db.prepare(
      `INSERT INTO audit_event (id, at, actor, action, entity_type, entity_id, summary)
       VALUES (?, ?, 'admin', ?, ?, ?, ?)`,
    ).run(newId(), nowIso(), input.action, input.entityType ?? null, input.entityId ?? null, summary);
  } catch (err) {
    if (input.required) throw err;
  }
}

export function listAudit(db: Db, limit = 200): AuditEvent[] {
  const rows = db.prepare(
    `SELECT id, at, actor, action, entity_type, entity_id, summary
     FROM audit_event ORDER BY at DESC LIMIT ?`,
  ).all(limit) as Record<string, unknown>[];
  return rows.map((row) => ({
    id: String(row.id),
    at: String(row.at),
    actor: String(row.actor),
    action: String(row.action),
    entityType: row.entity_type ? String(row.entity_type) : null,
    entityId: row.entity_id ? String(row.entity_id) : null,
    summary: String(row.summary),
  }));
}

export function maskLoginId(loginId: string): string {
  const value = loginId.trim();
  if (value.length <= 3) return "***";
  return `${value.slice(0, 2)}***${value.slice(-1)}`;
}
