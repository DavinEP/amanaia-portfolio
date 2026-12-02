import { createHash, timingSafeEqual } from "node:crypto";
import type { IncomingMessage } from "node:http";
import type { Context } from "hono";
import { env } from "../env.js";
import type { Result } from "../types/models.js";

export const COOKIE = "amanaia_session";

export function sessionCookie(id: string, maxAgeSec: number): string {
  const parts = [
    `${COOKIE}=${id}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAgeSec}`,
  ];
  if (env.sessionSecure) parts.push("Secure");
  return parts.join("; ");
}

export function clearCookie(): string {
  const parts = [`${COOKIE}=`, "Path=/", "HttpOnly", "SameSite=Lax", "Max-Age=0"];
  if (env.sessionSecure) parts.push("Secure");
  return parts.join("; ");
}

export function readCookie(header: string | undefined, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === name) return rest.join("=");
  }
  return undefined;
}

function incomingSocket(c: Context): IncomingMessage | undefined {
  const envBag = c.env as { incoming?: IncomingMessage } | undefined;
  return envBag?.incoming;
}

/** Client IP from the TCP socket only. Never X-Forwarded-For. */
export function clientIp(c: Context): string {
  const addr = incomingSocket(c)?.socket?.remoteAddress;
  if (!addr) return "local";
  return addr.replace(/^::ffff:/i, "");
}

function hostOf(value: string): string | null {
  try {
    return new URL(value).host;
  } catch {
    return null;
  }
}

export function sameOrigin(c: Context): boolean {
  const origin = c.req.header("origin");
  const referer = c.req.header("referer");
  let requestHost: string;
  try {
    requestHost = new URL(c.req.url).host;
  } catch {
    return false;
  }
  if (origin) return hostOf(origin) === requestHost;
  if (referer) return hostOf(referer) === requestHost;
  return false;
}

export function csrfMatch(expected: string, provided: string): boolean {
  const a = createHash("sha256").update(expected ?? "").digest();
  const b = createHash("sha256").update(provided ?? "").digest();
  return timingSafeEqual(a, b) && Boolean(expected) && Boolean(provided);
}

export function jsonError(result: Extract<Result<unknown>, { ok: false }>) {
  return {
    error: {
      code: result.code,
      message: result.message,
      fields: result.fields,
    },
  };
}

export type PageStatus = 200 | 400 | 401 | 404 | 422 | 429 | 500;

export function asPageStatus(status: number): PageStatus {
  if (status === 200 || status === 400 || status === 401 || status === 404 || status === 422 || status === 429 || status === 500) {
    return status;
  }
  return 400;
}

export function publicMeta(siteTitle: string, pageTitle: string, description: string) {
  return {
    title: pageTitle.includes(siteTitle) ? pageTitle : `${pageTitle} — ${siteTitle}`,
    description,
  };
}
