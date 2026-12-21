BEGIN;
ALTER TABLE "Celebration"
  ADD COLUMN "recoveryHash" CHAR(64),
  ADD COLUMN "recoveryExpiresAt" TIMESTAMPTZ(3);
CREATE UNIQUE INDEX "Celebration_recoveryHash_key" ON "Celebration"("recoveryHash");
COMMIT;
