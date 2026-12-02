import fs from "node:fs";
import path from "node:path";

function loadDotEnv(filePath: string) {
  if (!fs.existsSync(filePath)) return;
  const text = fs.readFileSync(filePath, "utf8");
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

loadDotEnv(path.resolve(process.cwd(), ".env"));

export const env = {
  port: Number(process.env.PORT || 3000),
  listenHost: process.env.LISTEN_HOST || "127.0.0.1",
  databasePath: process.env.DATABASE_PATH || "./data/amanaia.db",
  uploadDir: process.env.UPLOAD_DIR || "./data/uploads",
  sessionSecret: process.env.SESSION_SECRET || "",
  sessionSecure: process.env.SESSION_SECURE === "true",
  adminLoginId: process.env.ADMIN_LOGIN_ID || "",
  adminPassword: process.env.ADMIN_PASSWORD || "",
  adminDisplayName: process.env.ADMIN_DISPLAY_NAME || "Amanaia",
  idleSessionHours: 8,
  absoluteSessionHours: 24,
};

export function assertRuntimeEnv() {
  if (!env.sessionSecret || env.sessionSecret.length < 16) {
    throw new Error("SESSION_SECRET must be set to at least 16 characters");
  }
}
