import { env } from "../env.js";
import { mapAdmin, mapSession, one, type Db } from "../db/client.js";
import { newId, newToken } from "../lib/ids.js";
import bcrypt from "bcryptjs";
import { hashPassword, passwordPolicyError, verifyPassword } from "../lib/password.js";
import { addHours, isPast, minutesAgoIso, nowIso } from "../lib/time.js";
import { loginIdError, trim } from "../lib/validate.js";
import type { AdminAccount, Result, SessionRow } from "../types/models.js";
import { maskLoginId, writeAudit } from "./audit.js";

const FAIL_WINDOW_MIN = 10;
const FAIL_MAX = 10;
const GENERIC = "Kredensial tidak cocok.";
const DUMMY_HASH = bcrypt.hashSync("__amanaia_dummy_compare_never_used__", 12);

export function getAdmin(db: Db): AdminAccount | null {
  return one(db, "SELECT * FROM admin_account LIMIT 1", [], mapAdmin);
}

export async function provisionAdmin(db: Db): Promise<void> {
  if (getAdmin(db)) return;
  const loginId = trim(env.adminLoginId).toLowerCase();
  const password = env.adminPassword;
  const loginErr = loginIdError(loginId);
  if (loginErr) throw new Error("ADMIN_LOGIN_ID is invalid");
  const policy = passwordPolicyError(loginId, password);
  if (policy) throw new Error("ADMIN_PASSWORD does not meet policy");
  const passwordHash = await hashPassword(password);
  db.prepare(
    `INSERT INTO admin_account (id, login_id, password_hash, display_name, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(newId(), loginId, passwordHash, env.adminDisplayName.slice(0, 80), nowIso());
}

function recentFailures(db: Db, loginId: string, ip: string): number {
  const since = minutesAgoIso(FAIL_WINDOW_MIN);
  const row = db.prepare(
    `SELECT COUNT(*) AS n FROM login_attempt
     WHERE login_id = ? AND ip = ? AND success = 0 AND at >= ?`,
  ).get(loginId, ip, since) as { n: number };
  return Number(row?.n ?? 0);
}

function recordAttempt(db: Db, loginId: string, ip: string, success: boolean) {
  db.prepare(`INSERT INTO login_attempt (login_id, ip, at, success) VALUES (?, ?, ?, ?)`).run(
    loginId,
    ip,
    nowIso(),
    success ? 1 : 0,
  );
}

export async function login(
  db: Db,
  input: { loginId: string; password: string; ip: string },
): Promise<Result<{ session: SessionRow; admin: AdminAccount }>> {
  const loginId = trim(input.loginId).toLowerCase();
  const password = input.password ?? "";
  if (loginIdError(loginId) || password.length < 1 || password.length > 128) {
    return { ok: false, status: 400, code: "VALIDATION", message: "Lengkapi email dan kata sandi." };
  }
  if (recentFailures(db, loginId, input.ip) >= FAIL_MAX) {
    writeAudit(db, {
      action: "login_failure",
      entityType: "Session",
      summary: `Terlalu banyak percobaan (${maskLoginId(loginId)})`,
    });
    return { ok: false, status: 429, code: "RATE_LIMIT", message: GENERIC };
  }
  const admin = one(
    db,
    "SELECT * FROM admin_account WHERE login_id = ?",
    [loginId],
    mapAdmin,
  );
  const ok = await verifyPassword(password, admin ? admin.passwordHash : DUMMY_HASH);
  if (!admin || !ok) {
    recordAttempt(db, loginId, input.ip, false);
    writeAudit(db, {
      action: "login_failure",
      entityType: "Session",
      summary: `Masuk gagal (${maskLoginId(loginId)})`,
    });
    return { ok: false, status: 401, code: "AUTH", message: GENERIC };
  }
  recordAttempt(db, loginId, input.ip, true);
  const now = nowIso();
  const session: SessionRow = {
    id: newToken(32),
    adminId: admin.id,
    csrfToken: newToken(24),
    createdAt: now,
    lastSeenAt: now,
    idleExpiresAt: addHours(now, env.idleSessionHours),
    absoluteExpiresAt: addHours(now, env.absoluteSessionHours),
  };
  db.prepare(
    `INSERT INTO session (id, admin_id, csrf_token, created_at, last_seen_at, idle_expires_at, absolute_expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    session.id,
    session.adminId,
    session.csrfToken,
    session.createdAt,
    session.lastSeenAt,
    session.idleExpiresAt,
    session.absoluteExpiresAt,
  );
  db.prepare("UPDATE admin_account SET last_login_at = ? WHERE id = ?").run(now, admin.id);
  writeAudit(db, { action: "login_success", entityType: "Session", entityId: session.id, summary: "Masuk berhasil" });
  return { ok: true, value: { session, admin } };
}

export function readSession(db: Db, sessionId: string | undefined): SessionRow | null {
  if (!sessionId) return null;
  const session = one(db, "SELECT * FROM session WHERE id = ?", [sessionId], mapSession);
  if (!session) return null;
  const now = nowIso();
  if (isPast(session.idleExpiresAt, now) || isPast(session.absoluteExpiresAt, now)) {
    db.prepare("DELETE FROM session WHERE id = ?").run(session.id);
    return null;
  }
  const idle = addHours(now, env.idleSessionHours);
  db.prepare("UPDATE session SET last_seen_at = ?, idle_expires_at = ? WHERE id = ?").run(now, idle, session.id);
  return { ...session, lastSeenAt: now, idleExpiresAt: idle };
}

export function logout(db: Db, sessionId: string | undefined): void {
  if (!sessionId) return;
  db.prepare("DELETE FROM session WHERE id = ?").run(sessionId);
  writeAudit(db, { action: "logout", entityType: "Session", summary: "Keluar" });
}

export function requireAdmin(db: Db, sessionId: string | undefined): Result<{ session: SessionRow; admin: AdminAccount }> {
  const session = readSession(db, sessionId);
  if (!session) {
    return {
      ok: false,
      status: 401,
      code: "SESSION",
      message: "Sesi berakhir, masuk lagi.",
    };
  }
  const admin = one(db, "SELECT * FROM admin_account WHERE id = ?", [session.adminId], mapAdmin);
  if (!admin) {
    return { ok: false, status: 401, code: "SESSION", message: "Sesi berakhir, masuk lagi." };
  }
  return { ok: true, value: { session, admin } };
}
