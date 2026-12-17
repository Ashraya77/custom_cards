import { execFileSync, spawn } from "node:child_process";
import { createServer } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import { once } from "node:events";

export async function runBrowser(testEnv: NodeJS.ProcessEnv) {
  for (const port of [3011, 4011]) {
    const server = createServer().listen(port, "127.0.0.1");
    await once(server, "listening");
    server.close();
    await once(server, "close");
  }
  const env = {
    ...testEnv,
    NODE_ENV: "production",
    API_HOST: "127.0.0.1",
    API_PORT: "4011",
    WEB_ORIGIN: "http://localhost:3011",
    API_ORIGIN: "http://127.0.0.1:4011",
    INTERNAL_API_ORIGIN: "",
    STANDALONE: "0",
    DEARLY_E2E: "isolated",
  };
  const startApi = () =>
    spawn(process.execPath, ["dist/server.js"], {
      env,
      stdio: ["ignore", "ignore", "inherit"],
    });
  let api = startApi();
  const next = "../web/node_modules/next/dist/bin/next";
  let web;
  try {
    execFileSync(process.execPath, [next, "build"], {
      env,
      cwd: "../web",
      stdio: "inherit",
    });
    web = spawn(
      process.execPath,
      [next, "start", "-H", "127.0.0.1", "-p", "3011"],
      { env, cwd: "../web", stdio: "inherit" },
    );
    for (const url of [
      env.API_ORIGIN + "/api/v1/health",
      env.WEB_ORIGIN + "/icon.svg",
    ]) {
      let ok = false;
      for (let tries = 0; tries < 40; tries++) {
        ok = await fetch(url).then(
          (r) => r.ok,
          () => false,
        );
        if (ok) break;
        await delay(250);
      }
      if (!ok || web.exitCode !== null || api.exitCode !== null)
        throw Error("Test services unavailable");
    }
    // Give each engine an independent IP rate-limit window on loopback.
    // Keep the deployment limits enabled throughout the workflow.
    for (const project of [
      "chromium",
      "firefox",
      "birthday",
      "wedding",
      "metrics",
    ]) {
      if (project === "metrics" && process.env.MEASURE !== "1") break;
      if (project !== "chromium") {
        const stopped = once(api, "exit");
        api.kill();
        await stopped;
        api = startApi();
        for (let attempt = 0; attempt < 40; attempt++) {
          if (
            await fetch(env.API_ORIGIN + "/api/v1/health").then(
              (r) => r.ok,
              () => false,
            )
          )
            break;
          if (api.exitCode !== null || attempt === 39)
            throw Error("API failed to restart");
          await delay(250);
        }
      }
      const options = { cwd: "../..", env, stdio: "inherit" } as const;
      if (project === "metrics")
        execFileSync(process.execPath, ["e2e/measure.mjs"], options);
      else
        execFileSync(
          "node_modules/.bin/playwright",
          ["test", "--config=e2e/playwright.config.ts", "--project=" + project],
          options,
        );
    }
  } finally {
    web?.kill();
    api.kill();
    execFileSync(process.execPath, [next, "build"], {
      cwd: "../web",
      stdio: "inherit",
      env: { ...process.env, NODE_ENV: "production" },
    });
  }
}
