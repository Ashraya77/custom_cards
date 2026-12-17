BEGIN;
-- Retain the existing unique index and every published identifier. Unpublished
-- random identifiers were never shareable and must not reserve addresses.
ALTER TABLE "Celebration"
  ALTER COLUMN "slug" TYPE VARCHAR(80),
  ALTER COLUMN "slug" DROP NOT NULL;
UPDATE "Celebration" SET "slug" = NULL WHERE "status" = 'DRAFT';
ALTER TABLE "Celebration" ADD CONSTRAINT "publication_slug" CHECK (
  ("status" = 'PUBLISHED') = ("slug" IS NOT NULL)
);
COMMIT;
