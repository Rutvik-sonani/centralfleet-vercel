-- Add explicit versioning fields for rates used by historical rate edits.
ALTER TABLE "rates"
ADD COLUMN "is_disabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "superseded_by_rate_id" VARCHAR(30),
ADD COLUMN "superseded_at" TIMESTAMP(3);

CREATE INDEX "rates_is_disabled_idx" ON "rates"("is_disabled");
