import { randomUUID } from "node:crypto";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import { rateLimit } from "express-rate-limit";
import { env } from "./config/env.js";
import { db } from "./lib/db.js";
import { log } from "./lib/log.js";
import { ApiFailure, handleError, missing, send } from "./middleware/errors.js";
import {
  celebrationRoutes,
  checkAvailability,
  publicCelebration,
  recover,
} from "./modules/celebrations/routes.js";
import { deliver } from "./modules/media/routes.js";
import { listTemplates } from "./modules/templates/routes.js";

export const app = express();
app.disable("x-powered-by");
app.disable("etag");
if (env.BEHIND_PROXY) app.set("trust proxy", 1);
app.use((req, res, next) => {
  const start = performance.now();
  const requestId = randomUUID();
  res.locals.requestId = requestId;
  res.set({ "X-Request-Id": requestId, "Cache-Control": "private, no-store" });
  res.on("finish", () =>
    log.info(
      {
        requestId,
        method: req.method,
        route: req.route?.path,
        status: res.statusCode,
        durationMs: Math.round(performance.now() - start),
      },
      "HTTP request",
    ),
  );
  next();
});
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(
  cors({
    origin: [env.WEB_ORIGIN],
    allowedHeaders: ["Content-Type", "Authorization"],
    methods: ["GET", "POST", "PATCH", "DELETE"],
  }),
);
app.use(
  rateLimit({
    skip: (req) => req.path === "/api/v1/health",
    windowMs: 60_000,
    limit: 120,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_req, _res, next) =>
      next(new ApiFailure(429, "RATE_LIMIT", "Try again later")),
  }),
);
app.use(express.json({ limit: "64kb" }));

const api = express.Router();
api.get("/health", async (_req, res) => {
  try {
    await db.$queryRaw`SELECT 1`;
    send(res, { status: "ok" });
  } catch {
    throw new ApiFailure(503, "DATABASE_UNAVAILABLE", "Database unavailable");
  }
});
api.get("/templates", listTemplates);
const quota = (limit: number) =>
  rateLimit({
    windowMs: 60000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_req, _res, next) =>
      next(new ApiFailure(429, "RATE_LIMIT", "Please wait a minute and retry")),
  });
api.post("/celebrations", quota(15));
api.post("/recover", quota(8), recover);
api.post("/celebrations/:id/recovery", quota(12));
api.post("/links/availability", quota(45), checkAvailability);
api.post("/celebrations/:id/media", quota(36));
api.use("/celebrations", celebrationRoutes);
api.get("/public/celebrations/:slug", publicCelebration);
api.get("/media/:mediaId", deliver);
app.use("/api/v1", api);
app.use(() => {
  throw missing();
});
app.use(handleError);
