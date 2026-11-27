-- Invoice list covers software, training and demo charges, including a course
-- billed to a company that is not an organisation in HSEQ Nova.

ALTER TABLE "Invoice" ADD COLUMN IF NOT EXISTS "kinds" TEXT NOT NULL DEFAULT 'SOFTWARE';
ALTER TABLE "Invoice" ADD COLUMN IF NOT EXISTS "companyName" TEXT;
ALTER TABLE "Invoice" ADD COLUMN IF NOT EXISTS "engagementId" TEXT;
ALTER TABLE "Invoice" ALTER COLUMN "tenantId" DROP NOT NULL;

CREATE INDEX IF NOT EXISTS "Invoice_engagementId_idx" ON "Invoice" ("engagementId");
