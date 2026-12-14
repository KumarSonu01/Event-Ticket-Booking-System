-- Replace the shared TOTP credential with per-admin email + password auth.
ALTER TABLE "public"."User" DROP COLUMN IF EXISTS "encryptedTotpSecret";
ALTER TABLE "public"."User" DROP COLUMN IF EXISTS "totpSecret";

-- Publication state and artwork for events.
CREATE TYPE "public"."EventStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'CANCELLED');

ALTER TABLE "public"."Event"
ADD COLUMN "imageDataUrl" TEXT;

ALTER TABLE "public"."Event"
ADD COLUMN "status" "public"."EventStatus" NOT NULL DEFAULT 'PUBLISHED';

CREATE INDEX "Event_status_dateTime_idx" ON "public"."Event"("status", "dateTime");
