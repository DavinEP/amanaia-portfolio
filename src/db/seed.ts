import path from "node:path";
import { fileURLToPath } from "node:url";
import { env } from "../env.js";
import { provisionAdmin } from "../services/auth.js";
import { getSite } from "../services/site.js";
import { migrateFile } from "./migrate.js";

export async function seed(dbPath = env.databasePath) {
  const db = migrateFile(dbPath);
  getSite(db);
  await provisionAdmin(db);
  return db;
}

const entry = process.argv[1];
if (entry && path.normalize(fileURLToPath(import.meta.url)) === path.normalize(path.resolve(entry))) {
  seed().catch((err) => {
    console.error(err instanceof Error ? err.message : "Seed failed");
    process.exit(1);
  });
}
