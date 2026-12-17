import { Router, type RequestHandler } from "express";
import { createSchema, slugSchema, updateSchema } from "@dearly/shared";
import { send } from "../../middleware/errors.js";
import { requireOwner } from "../../middleware/owner.js";
import { mediaRoutes } from "../media/routes.js";
import * as celebrations from "./service.js";

export const celebrationRoutes = Router();
celebrationRoutes.post("/", async (req, res) => {
  send(res, await celebrations.create(createSchema.parse(req.body)), 201);
});
celebrationRoutes.use("/:id", requireOwner);
celebrationRoutes.get("/:id", async (_req, res) => {
  send(res, await celebrations.get({ id: res.locals.id }));
});
celebrationRoutes.patch("/:id", async (req, res) => {
  send(res, await celebrations.update(res.locals.id, updateSchema.parse(req.body)));
});
celebrationRoutes.delete("/:id", async (_req, res) => {
  await celebrations.remove(res.locals.id);
  send(res, null);
});
celebrationRoutes.post("/:id/publish", async (_req, res) => {
  send(res, await celebrations.publish(res.locals.id));
});
celebrationRoutes.use("/:id/media", mediaRoutes);

export const publicCelebration: RequestHandler = async (req, res) => {
  const slug = slugSchema.parse(req.params.slug);
  send(res, await celebrations.get({ slug, status: "PUBLISHED" }));
};
