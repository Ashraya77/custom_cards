import { config } from "dotenv";
import { resolve } from "node:path";
import { z } from "zod";

config({ path: "../../.env", quiet: true });
const origin = z.url({ protocol: /^https?$/ })
  .refine((s) => new URL(s).origin === s, "Use an origin without a trailing slash");
const schema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  API_HOST: z.enum(["127.0.0.1", "0.0.0.0"]).default("127.0.0.1"),
  BEHIND_PROXY: z.stringbool().default(false),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  API_ORIGIN: origin,
  WEB_ORIGIN: origin,
}).and(z.discriminatedUnion("STORAGE_DRIVER", [
  z.object({
    STORAGE_DRIVER: z.literal("local"),
    LOCAL_STORAGE_DIR: z.string().trim().min(1).transform((path) => resolve("../..", path)),
  }),
  z.object({
    STORAGE_DRIVER: z.literal("r2"),
    R2_ACCOUNT_ID: z.string().regex(/^[a-f0-9]{32}$/),
    R2_ACCESS_KEY_ID: z.string().trim().min(1),
    R2_SECRET_ACCESS_KEY: z.string().trim().min(1),
    R2_BUCKET: z.string().trim().min(1),
  }),
]));
const result = schema.safeParse(process.env);
if (!result.success) {
  throw new Error("Check environment variables " + result.error.issues.map(i => i.path.join(".")).join(", "));
}
export const env = result.data;
