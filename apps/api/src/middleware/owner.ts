import { createHash, timingSafeEqual } from "node:crypto";
import { idSchema, tokenSchema } from "@dearly/shared";
import type { RequestHandler } from "express";
import { db } from "../lib/db.js";
import { ApiFailure, missing } from "./errors.js";

export type Owner = { id: string; editTokenHash: string };

export const digest = (token: string) => createHash("sha256").update(token).digest("hex");

export function checkToken(header: string | undefined, hash: string) {
  const parsed = tokenSchema.safeParse(/^Bearer (\S+)$/i.exec(header ?? "")?.[1]);
  if (!parsed.success || !timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(digest(parsed.data), "hex"))) {
    throw new ApiFailure(401, "UNAUTHORIZED", "Valid edit token required");
  }
}

// Authenticate before parsing multipart bodies or processing images.
export const requireOwner: RequestHandler = async (req, res, next) => {
  const id = idSchema.parse(req.params.id);
  const record = await db.celebration.findUnique({ where: { id }, select: { editTokenHash: true } });
  if (!record) throw missing();
  checkToken(req.headers.authorization, record.editTokenHash);
  res.locals.owner = { id, editTokenHash: record.editTokenHash } satisfies Owner;
  next();
};
