import { serve } from "@hono/node-server";
import { assertRuntimeEnv, env } from "./env.js";
import { createApp } from "./app.js";
import { seed } from "./db/seed.js";

assertRuntimeEnv();
const db = await seed();
const app = createApp(db, env.uploadDir);

serve({ fetch: app.fetch, port: env.port, hostname: env.listenHost }, (info) => {
  const host = info.address.replace(/^::ffff:/i, "");
  console.info(`Amanaia Portfolio listening on http://${host}:${info.port}`);
});
