import { runBrowser } from "./browser.js";
import { randomBytes } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { config } from "dotenv";
import pg from "pg";

config({ path: "../../.env", quiet: true });
const url = new URL(process.env.DATABASE_URL ?? "");
if (
  !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
  !["postgresql:", "postgres:"].includes(url.protocol)
) {
  throw new Error("Integration tests require a local PostgreSQL server");
}
url.search = "";
url.hash = "";
url.pathname = "/postgres";
const admin = new pg.Client({ connectionString: url.href });
const name = "dearly_test_" + randomBytes(12).toString("hex");
const directory = await mkdtemp(join(tmpdir(), "dearly-"));
try {
  await admin.connect();
  await admin.query(`CREATE DATABASE "${name}"`);
  try {
    url.pathname = "/" + name;
    const env = {
      ...process.env,
      NODE_ENV: "test",
      DATABASE_URL: url.href,
      STORAGE_DRIVER: "local",
      LOCAL_STORAGE_DIR: directory,
      DEARLY_TEST_DB: name,
    };
    execFileSync("prisma", ["migrate", "deploy"], { env, stdio: "inherit" });
    if (process.argv.includes("--browser")) await runBrowser(env);
    else execFileSync("vitest", ["run"], { env, stdio: "inherit" });
  } finally {
    await admin.query(`DROP DATABASE "${name}" WITH (FORCE)`);
  }
} finally {
  await admin.end();
  await rm(directory, { recursive: true, force: true });
}
