import type { HttpBindings } from "@hono/node-server";
import type { Db } from "./db/client.js";

export type AppBindings = {
  Bindings: HttpBindings;
  Variables: {
    db: Db;
    uploadDir: string;
  };
};
