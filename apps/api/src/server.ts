import { app } from "./app.js";
import { env } from "./config/env.js";
import { db } from "./lib/db.js";
import { log } from "./lib/log.js";
import { cleanup } from "./storage/cleanup.js";

await db.$connect();
await db.$queryRaw`SELECT 1`;
const server = app.listen(env.API_PORT, env.API_HOST, () => {
  log.info({ port: env.API_PORT }, "Dearly API listening");
});
let work = cleanup();
const timer = setInterval(() => { work = work.then(() => cleanup()); }, 60_000);
let stopping = false;
function shutdown() {
  if (stopping) return;
  stopping = true;
  clearInterval(timer);
  log.info("Stopping API");
  setTimeout(() => process.exit(1), 15_000).unref();
  server.close(async () => {
    await work;
    await db.$disconnect();
    log.info("API stopped");
  });
}
process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
