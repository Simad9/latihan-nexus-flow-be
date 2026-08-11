// dev.ts (khusus running lokal)

import app from "@/index.js";
import { env } from "./env";

export default {
  port: Number(env.PORT) || 5000,
  fetch: app.fetch,
};
