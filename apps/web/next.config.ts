import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import type { NextConfig } from "next";
import { z } from "zod";

const path = "../../.env";
const local = existsSync(path) ? parseEnv(readFileSync(path, "utf8")) : {};
const origin = z
  .url({ protocol: /^https?$/ })
  .refine((s) => new URL(s).origin === s)
  .parse(process.env.API_ORIGIN ?? local.API_ORIGIN);

const config: NextConfig = {
  output: process.env.STANDALONE==="1" ? "standalone": undefined,
  env: {
    API_ORIGIN: origin,
    WEB_ORIGIN: z
      .url({ protocol: /^https?$/ })
      .refine((s) => new URL(s).origin === s)
      .parse(process.env.WEB_ORIGIN ?? local.WEB_ORIGIN),
  },
  devIndicators: false,
  poweredByHeader: false,
};
export default config;
