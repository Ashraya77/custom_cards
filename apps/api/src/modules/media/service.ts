import { randomBytes } from "node:crypto";
import sharp from "sharp";
import { mediaLimits, type UploadFields } from "@dearly/shared";
import { db } from "../../lib/db.js";
import { ApiFailure, missing } from "../../middleware/errors.js";
import { checkToken, type Owner } from "../../middleware/owner.js";
import { storage } from "../../storage/index.js";
import { cleanup } from "../../storage/cleanup.js";
import { mutate, presentMedia } from "../celebrations/service.js";

async function optimize(file: Express.Multer.File) {
  const invalid = new ApiFailure(
    415,
    "UNSUPPORTED_MEDIA",
    "Expected a valid JPEG, PNG or WebP photo",
  );
  try {
    const image = sharp(file.buffer, {
      limitInputPixels: 50_000_000,
      failOn: "warning",
    });
    const { format, pages, width, height } = await image.metadata();
    const supported = mediaLimits.formats;
    if (
      !width ||
      !height ||
      Math.max(width, height) > 16000 ||
      !Object.hasOwn(supported, format) ||
      supported[format as keyof typeof supported] !== file.mimetype ||
      (pages ?? 1) !== 1
    )
      throw invalid;
    // Sharp drops EXIF, XMP, GPS and other metadata by default.
    return await image
      .rotate()
      .resize(2048, 2048, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 84 })
      .toBuffer({ resolveWithObject: true });
  } catch {
    throw invalid;
  }
}

export async function upload(
  owner: Owner,
  file: Express.Multer.File | undefined,
  fields: UploadFields,
) {
  const { id } = owner;
  if (!file)
    throw new ApiFailure(
      400,
      "MISSING_FILE",
      "Attach a photo in the file field",
    );
  if (
    (await db.celebrationMedia.count({ where: { celebrationId: id } })) >=
    mediaLimits.count
  )
    throw new ApiFailure(409, "MEDIA_LIMIT", "Photo limit reached");
  const { data, info } = await optimize(file);
  const storageKey = randomBytes(24).toString("hex") + ".webp";
  const mobileKey =
    Math.max(info.width, info.height) > 960
      ? randomBytes(24).toString("hex") + ".webp"
      : null;
  const keys = mobileKey ? [storageKey, mobileKey] : [storageKey];
  const dueAt = new Date(Date.now() + 3600_000);
  await db.pendingDeletion.createMany({
    data: keys.map((storageKey) => ({ storageKey, dueAt })),
  });
  try {
    await storage.upload(storageKey, data);
    if (mobileKey)
      await storage.upload(
        mobileKey,
        await sharp(data)
          .resize(960, 960, { fit: "inside" })
          .webp({ quality: 80 })
          .toBuffer(),
      );
    return await mutate(owner, async (tx, row) => {
      if (row.media.length >= mediaLimits.count) {
        throw new ApiFailure(409, "MEDIA_LIMIT", "Photo limit reached");
      }
      for (const key of keys)
        await tx.pendingDeletion.delete({ where: { storageKey: key, dueAt } });
      const media = await tx.celebrationMedia.create({
        data: {
          celebrationId: id,
          storageKey,
          mobileKey,
          sortOrder: row.media.length,
          mimeType: "image/webp",
          width: info.width,
          height: info.height,
          size: data.length,
          altText: fields.altText,
        },
      });
      await tx.celebration.update({
        where: { id },
        data: { updatedAt: new Date() },
      });
      return presentMedia(media);
    });
  } catch (error) {
    await cleanup(keys);
    throw error;
  }
}

export function reorder(owner: Owner, mediaIds: string[]) {
  return mutate(owner, async (tx, row) => {
    const id = owner.id;
    const current = new Set(row.media.map((m) => m.id));
    if (
      mediaIds.length !== current.size ||
      mediaIds.some((key) => !current.has(key))
    ) {
      throw new ApiFailure(
        400,
        "INVALID_ORDER",
        "Provide every photo ID exactly once",
      );
    }
    const result = [];
    for (const [sortOrder, mediaId] of mediaIds.entries()) {
      result.push(
        presentMedia(
          await tx.celebrationMedia.update({
            where: { id: mediaId },
            data: { sortOrder },
          }),
        ),
      );
    }
    await tx.celebration.update({
      where: { id },
      data: { updatedAt: new Date() },
    });
    return result;
  });
}

export async function remove(owner: Owner, mediaId: string) {
  const key = await mutate(owner, async (tx, row) => {
    const id = owner.id;
    const media = row.media.find((m) => m.id === mediaId);
    if (!media) throw missing();
    const keys = media.mobileKey
      ? [media.storageKey, media.mobileKey]
      : [media.storageKey];
    await tx.pendingDeletion.createMany({
      data: keys.map((storageKey) => ({ storageKey })),
    });
    await tx.celebrationMedia.delete({ where: { id: mediaId } });
    await tx.celebrationMedia.updateMany({
      where: { celebrationId: id, sortOrder: { gt: media.sortOrder } },
      data: { sortOrder: { decrement: 1 } },
    });
    await tx.celebration.update({
      where: { id },
      data: { updatedAt: new Date() },
    });
    return keys;
  });
  await cleanup(key);
}

export async function read(id: string, authorization?: string, mobile = false) {
  const media = await db.celebrationMedia.findUnique({
    where: { id },
    select: {
      storageKey: true,
      mobileKey: true,
      celebration: { select: { status: true, editTokenHash: true } },
    },
  });
  if (!media) throw missing();
  if (media.celebration.status !== "PUBLISHED")
    checkToken(authorization, media.celebration.editTokenHash);
  return storage.read(
    mobile && media.mobileKey ? media.mobileKey : media.storageKey,
  );
}

export function caption(owner: Owner, mediaId: string, altText?: string) {
  return mutate(owner, async (tx, row) => {
    const id = owner.id;
    if (!row.media.some((m) => m.id === mediaId)) throw missing();
    const result = await tx.celebrationMedia.update({
      where: { id: mediaId },
      data: { altText: altText ?? null },
    });
    await tx.celebration.update({
      where: { id },
      data: { updatedAt: new Date() },
    });
    return presentMedia(result);
  });
}
