-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "CelebrationType" AS ENUM ('BIRTHDAY', 'WEDDING');

-- CreateEnum
CREATE TYPE "CelebrationStatus" AS ENUM ('DRAFT', 'PUBLISHED');

-- CreateTable
CREATE TABLE "Celebration" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(24) NOT NULL,
    "type" "CelebrationType" NOT NULL,
    "templateKey" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" JSONB NOT NULL,
    "settings" JSONB NOT NULL,
    "status" "CelebrationStatus" NOT NULL DEFAULT 'DRAFT',
    "editTokenHash" CHAR(64) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "publishedAt" TIMESTAMPTZ(3),

    CONSTRAINT "Celebration_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CelebrationMedia" (
    "id" UUID NOT NULL,
    "celebrationId" UUID NOT NULL,
    "storageKey" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "altText" TEXT,
    "sortOrder" INTEGER NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CelebrationMedia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PendingDeletion" (
    "storageKey" TEXT NOT NULL,
    "dueAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PendingDeletion_pkey" PRIMARY KEY ("storageKey")
);

-- CreateIndex
CREATE UNIQUE INDEX "Celebration_slug_key" ON "Celebration"("slug");

-- CreateIndex
CREATE INDEX "Celebration_status_publishedAt_idx" ON "Celebration"("status", "publishedAt");

-- CreateIndex
CREATE UNIQUE INDEX "CelebrationMedia_storageKey_key" ON "CelebrationMedia"("storageKey");

-- CreateIndex
CREATE UNIQUE INDEX "CelebrationMedia_celebrationId_sortOrder_key" ON "CelebrationMedia"("celebrationId", "sortOrder");

-- CreateIndex
CREATE INDEX "PendingDeletion_dueAt_idx" ON "PendingDeletion"("dueAt");

-- AddForeignKey
ALTER TABLE "CelebrationMedia" ADD CONSTRAINT "CelebrationMedia_celebrationId_fkey" FOREIGN KEY ("celebrationId") REFERENCES "Celebration"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Allow swaps within a transaction while enforcing a unique final position.
ALTER TABLE "CelebrationMedia" ADD CONSTRAINT "CelebrationMedia_celebrationId_sortOrder_key"
  UNIQUE USING INDEX "CelebrationMedia_celebrationId_sortOrder_key" DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE "CelebrationMedia" ADD CONSTRAINT "valid_media" CHECK
  ("size" > 0 AND "width" > 0 AND "height" > 0 AND "sortOrder" BETWEEN 0 AND 9);
ALTER TABLE "Celebration" ADD CONSTRAINT "publication_date" CHECK
  (("status" = 'PUBLISHED') = ("publishedAt" IS NOT NULL));
