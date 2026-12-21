import { randomBytes, randomInt } from "node:crypto";
import {
  createSchema,
  numberedSlug,
  suggestSlug,
  type Availability,
  type Celebration,
  type CelebrationData,
  type CreatedCelebration,
  type Media,
  type UpdateCelebration,
} from "@dearly/shared";
import {
  type CelebrationMedia,
  Prisma,
} from "../../generated/prisma/client.js";
import { db } from "../../lib/db.js";
import { digest, type Owner } from "../../middleware/owner.js";
import { ApiFailure, missing } from "../../middleware/errors.js";
import { storage } from "../../storage/index.js";
import { cleanup } from "../../storage/cleanup.js";

const include = { media: { orderBy: { sortOrder: "asc" } } } as const;
type Row = Prisma.CelebrationGetPayload<{ include: typeof include }>;

export function presentMedia(row: CelebrationMedia): Media {
  const { id, mimeType, size, width, height, altText, sortOrder, createdAt } =
    row;
  return {
    id,
    mimeType,
    size,
    width,
    height,
    altText,
    sortOrder,
    url: storage.url(id),
    createdAt: createdAt.toISOString(),
  };
}

function editable({ type, templateKey, title, content, settings }: Row) {
  return createSchema.parse({ type, templateKey, title, content, settings });
}

function present(row: Row): Celebration {
  return {
    ...editable(row),
    id: row.id,
    slug: row.slug,
    status: row.status,
    publishedAt: row.publishedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    media: row.media.map(presentMedia),
  };
}

// Serialize all writes per celebration, including concurrent uploads and deletion.
export function mutate<T>(
  owner: Owner,
  action: (tx: Prisma.TransactionClient, row: Row) => Promise<T>,
) {
  return db.$transaction(async (tx) => {
    const { id } = owner;
    await tx.$queryRaw`SELECT id FROM "Celebration" WHERE id = ${id}::uuid FOR UPDATE`;
    const row = await tx.celebration.findUnique({ where: { id }, include });
    if (!row) throw missing();
    // Recovery can invalidate a session during image processing or lock waits.
    if (owner.editTokenHash !== row.editTokenHash)
      throw new ApiFailure(401, "UNAUTHORIZED", "Editing access has changed.");
    return action(tx, row);
  });
}

export async function create(
  data: CelebrationData,
): Promise<CreatedCelebration> {
  const editToken = randomBytes(32).toString("base64url");
  const row = await db.celebration.create({
    data: {
      ...data,
      editTokenHash: digest(editToken),
    },
    include,
  });
  return { ...present(row), editToken };
}

export async function get(
  where: Owner | { slug: string; status: "PUBLISHED" },
) {
  const row = await db.celebration.findUnique({ where, include });
  if (!row) throw missing();
  return present(row);
}

export function update(owner: Owner, patch: UpdateCelebration) {
  return mutate(owner, async (tx, row) => {
    const current = editable(row);
    const data = createSchema.parse({
      ...current,
      ...patch,
      settings: { ...current.settings, ...patch.settings },
    });
    return present(
      await tx.celebration.update({ where: { id: owner.id }, data, include }),
    );
  });
}

export async function availability(slug: string): Promise<Availability> {
  const options = [2, 3, 4, 5, 6, randomInt(10, 100), randomInt(100, 1000)]
    .map((n) => numberedSlug(slug, n));
  const rows = await db.celebration.findMany({
    where: { status: "PUBLISHED", slug: { in: [slug, ...options] } },
    select: { slug: true },
  });
  const taken = new Set(rows.map((row) => row.slug));
  return taken.has(slug)
    ? { available: false, alternative: options.find((option) => !taken.has(option)) }
    : { available: true };
}

export async function publish(owner: Owner, requested?: string) {
  try {
    return await mutate(owner, async (tx, row) => {
      if (row.status === "PUBLISHED") {
        if (requested && requested !== row.slug)
          throw new ApiFailure(409, "LINK_FIXED", "Your published link cannot be changed.");
        return present(row);
      }
      // The unique index decides the winner, even if two checks just succeeded.
      const slug = requested ?? suggestSlug(editable(row).content);
      return present(
        await tx.celebration.update({
          where: { id: owner.id },
          data: { slug, status: "PUBLISHED", publishedAt: new Date() },
          include,
        }),
      );
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002")
      throw new ApiFailure(409, "SLUG_TAKEN", "That link is taken. Please choose another.");
    throw error;
  }
}

export async function remove(owner: Owner) {
  const keys = await mutate(owner, async (tx, row) => {
    const objects = row.media.flatMap(({ storageKey, mobileKey }) =>
      mobileKey
        ? [{ storageKey }, { storageKey: mobileKey }]
        : [{ storageKey }],
    );
    if (objects.length) await tx.pendingDeletion.createMany({ data: objects });
    await tx.celebration.delete({ where: { id: owner.id } });
    return objects.map((obj) => obj.storageKey);
  });
  if (keys.length) await cleanup(keys);
}

export function recoveryCode(owner: Owner, revoke: boolean) {
  return mutate(owner, async (tx, row) => {
    const code = revoke ? null : randomBytes(32).toString("base64url");
    const expires = code ? new Date(Date.now() + 365 * 86400_000) : null;
    await tx.celebration.update({
      where: { id: row.id },
      data: { recoveryHash: code && digest(code), recoveryExpiresAt: expires },
    });
    return code ? { code } : null;
  });
}

// A single conditional update consumes the code and replaces the editing
// credential. A second concurrent exchange cannot match the same row.
export async function recover(code: string): Promise<CreatedCelebration> {
  const editToken = randomBytes(32).toString("base64url");
  const row = await db.celebration.update({
    where: { recoveryHash: digest(code), recoveryExpiresAt: { gt: new Date() } },
    data: { editTokenHash: digest(editToken), recoveryHash: null, recoveryExpiresAt: null },
    include,
  }).catch((error: unknown) => {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025")
      throw new ApiFailure(401, "INVALID_CODE", "This code is incorrect, expired or already used.");
    throw error;
  });
  return { ...present(row), editToken };
}
