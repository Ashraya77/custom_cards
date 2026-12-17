import { randomBytes } from "node:crypto";
import {
  createSchema,
  type Celebration,
  type CelebrationData,
  type CreatedCelebration,
  type Media,
  type UpdateCelebration,
} from "@dearly/shared";
import type {
  CelebrationMedia,
  Prisma,
} from "../../generated/prisma/client.js";
import { db } from "../../lib/db.js";
import { digest } from "../../middleware/owner.js";
import { missing } from "../../middleware/errors.js";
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
  id: string,
  action: (tx: Prisma.TransactionClient, row: Row) => Promise<T>,
) {
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Celebration" WHERE id = ${id}::uuid FOR UPDATE`;
    const row = await tx.celebration.findUnique({ where: { id }, include });
    if (!row) throw missing();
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
      slug: randomBytes(18).toString("base64url"),
      editTokenHash: digest(editToken),
    },
    include,
  });
  return { ...present(row), editToken };
}

export async function get(
  where: { id: string } | { slug: string; status: "PUBLISHED" },
) {
  const row = await db.celebration.findUnique({ where, include });
  if (!row) throw missing();
  return present(row);
}

export function update(id: string, patch: UpdateCelebration) {
  return mutate(id, async (tx, row) => {
    const current = editable(row);
    const data = createSchema.parse({
      ...current,
      ...patch,
      settings: { ...current.settings, ...patch.settings },
    });
    return present(
      await tx.celebration.update({ where: { id }, data, include }),
    );
  });
}

export function publish(id: string) {
  return mutate(id, async (tx, row) => {
    if (row.status === "PUBLISHED") return present(row);
    return present(
      await tx.celebration.update({
        where: { id },
        data: { status: "PUBLISHED", publishedAt: new Date() },
        include,
      }),
    );
  });
}

export async function remove(id: string) {
  const keys = await mutate(id, async (tx, row) => {
    const objects = row.media.flatMap(({ storageKey, mobileKey }) =>
      mobileKey
        ? [{ storageKey }, { storageKey: mobileKey }]
        : [{ storageKey }],
    );
    if (objects.length) await tx.pendingDeletion.createMany({ data: objects });
    await tx.celebration.delete({ where: { id } });
    return objects.map((obj) => obj.storageKey);
  });
  if (keys.length) await cleanup(keys);
}
