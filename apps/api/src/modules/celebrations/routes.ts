import { Router, type RequestHandler } from "express";
import type { ZodType } from "zod";
import {
  availabilitySchema, createSchema, tokenSchema, lookupSlugSchema, publishSchema, updateSchema,
} from "@dearly/shared";
import { ApiFailure, missing, send } from "../../middleware/errors.js";
import { requireOwner } from "../../middleware/owner.js";
import { mediaRoutes } from "../media/routes.js";
import * as celebrations from "./service.js";

export const celebrationRoutes = Router();
celebrationRoutes.post("/", async (req, res) => {
  send(res, await celebrations.create(createSchema.parse(req.body)), 201);
});
celebrationRoutes.use("/:id", requireOwner);
celebrationRoutes.get("/:id", async (_req, res) => {
  send(res, await celebrations.get(res.locals.owner));
});
celebrationRoutes.patch("/:id", async (req, res) => {
  send(res, await celebrations.update(res.locals.owner, updateSchema.parse(req.body)));
});
celebrationRoutes.delete("/:id", async (_req, res) => {
  await celebrations.remove(res.locals.owner);
  send(res, null);
});

function linkInput<T>(schema: ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new ApiFailure(400, "INVALID_SLUG",
      issue?.path[0] === "slug" && issue.code !== "invalid_type"
        ? issue.message : "Enter a valid link.");
  }
  return result.data;
}
celebrationRoutes.post("/:id/publish", async (req, res) => {
  const { slug } = linkInput(publishSchema, req.body === undefined ? {} : req.body);
  send(res, await celebrations.publish(res.locals.owner, slug));
});
celebrationRoutes.use("/:id/media", mediaRoutes);
celebrationRoutes.post("/:id/recovery", async (_req, res) => {
  send(res, await celebrations.recoveryCode(res.locals.owner, false));
});
celebrationRoutes.delete("/:id/recovery", async (_req, res) => {
  send(res, await celebrations.recoveryCode(res.locals.owner, true));
});

export const recover: RequestHandler = async (req, res) => {
  const code = tokenSchema.safeParse(req.body?.code);
  if (!code.success)
    throw new ApiFailure(400, "INVALID_CODE", "Enter the full private recovery code.");
  send(res, await celebrations.recover(code.data));
};

export const checkAvailability: RequestHandler = async (req, res) => {
  const { slug } = linkInput(availabilitySchema, req.body);
  send(res, await celebrations.availability(slug));
};

export const publicCelebration: RequestHandler = async (req, res) => {
  const slug = lookupSlugSchema.safeParse(req.params.slug);
  if (!slug.success) throw missing();
  const c = await celebrations.get({ slug: slug.data, status: "PUBLISHED" });
  send(res, {
    type: c.type, templateKey: c.templateKey, content: c.content, settings: c.settings,
    status: c.status, slug: c.slug, media: c.media,
  });
};
