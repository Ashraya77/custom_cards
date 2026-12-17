import { createServer } from "node:net";
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";

const local = existsSync(".env") ? parseEnv(readFileSync(".env", "utf8")) : {};
const web = Number(process.env.WEB_PORT ?? local.WEB_PORT ?? 3000);
const api = Number(process.env.API_PORT ?? local.API_PORT ?? 4000);
if (web === api) throw new Error("WEB_PORT and API_PORT must be different");
for (const port of [web, api]) {
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid port");
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => server.close(resolve));
  });
}
const child = spawn("pnpm", ["-r", "--parallel", "dev"], {
  env: { ...process.env, PORT: String(web) },
  stdio: "inherit",
});
child.on("exit", (code) => { process.exitCode = code ?? 1; });
