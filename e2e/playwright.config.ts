import { defineConfig } from "@playwright/test";
if (process.env.DEARLY_E2E !== "isolated")
  throw new Error("Use pnpm e2e for database isolation");
export default defineConfig({
  testDir: ".",
  workers: 1,
  timeout: 75000,
  reporter: "list",
  use: {
    actionTimeout: 9000,
    baseURL: "http://localhost:3011",
    reducedMotion: "reduce",
    viewport: { width: 390, height: 844 },
  },
  projects: [
    {
      name: "access",
      testMatch: "access.spec.ts",
      use: { browserName: "chromium", channel: process.env.CHROME_CHANNEL },
    },
    {
      name: "invitations",
      testMatch: "invitations.spec.ts",
      use: { browserName: "chromium", channel: process.env.CHROME_CHANNEL },
    },
    {
      name: "chromium",
      testMatch: "workflow.spec.ts",
      use: { browserName: "chromium", channel: process.env.CHROME_CHANNEL },
    },
    ...["birthday", "wedding"].map((name) => ({
      name,
      testMatch: "collection.spec.ts",
      grep: new RegExp(name + "-"),
      use: {
        browserName: "chromium" as const,
        channel: process.env.CHROME_CHANNEL,
      },
    })),
    {
      name: "firefox",
      testMatch: "workflow.spec.ts",
      use: { browserName: "firefox" },
    },
  ],
});
