ALTER TABLE "CelebrationMedia" ADD COLUMN "mobileKey" TEXT;
CREATE UNIQUE INDEX "CelebrationMedia_mobileKey_key" ON "CelebrationMedia"("mobileKey");
