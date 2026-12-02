import path from "node:path";
import { fileURLToPath } from "node:url";
import { env } from "../env.js";
import { openDb, type Db } from "./client.js";
import { SCHEMA } from "./schema.js";

export function migrate(db: Db): void {
  db.exec(SCHEMA);
}

export function migrateFile(dbPath = env.databasePath): Db {
  const db = openDb(dbPath);
  migrate(db);
  return db;
}

const entry = process.argv[1];
if (entry && path.normalize(fileURLToPath(import.meta.url)) === path.normalize(path.resolve(entry))) {
  migrateFile();
}
