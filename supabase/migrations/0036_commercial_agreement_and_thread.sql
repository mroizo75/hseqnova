-- Agreed package price, record links, sites, ISO authorship, daily-check and learning evidence.
-- Apply in the Supabase SQL editor. Do not prisma db push.

CREATE TABLE IF NOT EXISTS "TenantCommercialAgreement" (
  "id" TEXT PRIMARY KEY,
  "tenantId" TEXT NOT NULL UNIQUE REFERENCES "Tenant"("id") ON DELETE CASCADE,
  "monthlyPriceGbp" DOUBLE PRECISION NOT NULL,
  "billingInterval" TEXT NOT NULL DEFAULT 'month',
  "includedPackIds" JSONB NOT NULL DEFAULT '[]'::jsonb,
  "aiMode" TEXT NOT NULL DEFAULT 'off',
  "aiQuoteGbp" DOUBLE PRECISION,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "RecordLink" (
  "id" TEXT PRIMARY KEY,
  "tenantId" TEXT NOT NULL REFERENCES "Tenant"("id") ON DELETE CASCADE,
  "fromType" TEXT NOT NULL,
  "fromId" TEXT NOT NULL,
  "toType" TEXT NOT NULL,
  "toId" TEXT NOT NULL,
  "relation" TEXT NOT NULL,
  "createdById" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE ("tenantId", "fromType", "fromId", "toType", "toId", "relation")
);

CREATE INDEX IF NOT EXISTS "RecordLink_from_idx" ON "RecordLink" ("tenantId", "fromType", "fromId");
CREATE INDEX IF NOT EXISTS "RecordLink_to_idx" ON "RecordLink" ("tenantId", "toType", "toId");

CREATE TABLE IF NOT EXISTS "Site" (
  "id" TEXT PRIMARY KEY,
  "tenantId" TEXT NOT NULL REFERENCES "Tenant"("id") ON DELETE CASCADE,
  "name" TEXT NOT NULL,
  "address" TEXT,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "Site_tenant_idx" ON "Site" ("tenantId");

ALTER TABLE "Measure" ADD COLUMN IF NOT EXISTS "changeId" TEXT;
ALTER TABLE "Measure" ADD COLUMN IF NOT EXISTS "legalRequirementId" TEXT;
ALTER TABLE "Measure" ADD COLUMN IF NOT EXISTS "assetInspectionId" TEXT;
ALTER TABLE "Measure" ADD COLUMN IF NOT EXISTS "customerFeedbackId" TEXT;
ALTER TABLE "Measure" ADD COLUMN IF NOT EXISTS "trainingId" TEXT;

ALTER TABLE "IsoContextIssue" ADD COLUMN IF NOT EXISTS "createdById" TEXT;
ALTER TABLE "IsoContextIssue" ADD COLUMN IF NOT EXISTS "updatedById" TEXT;
ALTER TABLE "IsoInterestedParty" ADD COLUMN IF NOT EXISTS "createdById" TEXT;
ALTER TABLE "IsoInterestedParty" ADD COLUMN IF NOT EXISTS "updatedById" TEXT;
ALTER TABLE "IsoLegalRequirement" ADD COLUMN IF NOT EXISTS "standards" TEXT;
ALTER TABLE "IsoLegalRequirement" ADD COLUMN IF NOT EXISTS "createdById" TEXT;
ALTER TABLE "IsoLegalRequirement" ADD COLUMN IF NOT EXISTS "updatedById" TEXT;

ALTER TABLE "EnvironmentalAspect" ADD COLUMN IF NOT EXISTS "siteId" TEXT;
ALTER TABLE "EnvironmentalAspect" ADD COLUMN IF NOT EXISTS "lifecycleStage" TEXT;
ALTER TABLE "EnvironmentalAspect" ADD COLUMN IF NOT EXISTS "createdById" TEXT;
ALTER TABLE "EnvironmentalAspect" ADD COLUMN IF NOT EXISTS "updatedById" TEXT;
ALTER TABLE "EnvironmentalMeasurement" ADD COLUMN IF NOT EXISTS "createdById" TEXT;
ALTER TABLE "EnvironmentalMeasurement" ADD COLUMN IF NOT EXISTS "updatedById" TEXT;

ALTER TABLE "Asset" ADD COLUMN IF NOT EXISTS "siteId" TEXT;
ALTER TABLE "Asset" ADD COLUMN IF NOT EXISTS "operatorId" TEXT;
ALTER TABLE "Inspection" ADD COLUMN IF NOT EXISTS "siteId" TEXT;
ALTER TABLE "Inspection" ADD COLUMN IF NOT EXISTS "departmentName" TEXT;
ALTER TABLE "AssetInspection" ADD COLUMN IF NOT EXISTS "createdById" TEXT;

CREATE TABLE IF NOT EXISTS "CourseQuestion" (
  "id" TEXT PRIMARY KEY,
  "tenantId" TEXT NOT NULL REFERENCES "Tenant"("id") ON DELETE CASCADE,
  "courseKey" TEXT NOT NULL,
  "prompt" TEXT NOT NULL,
  "choices" JSONB NOT NULL,
  "correctIndex" INTEGER NOT NULL,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "CourseQuestion_course_idx" ON "CourseQuestion" ("tenantId", "courseKey");

CREATE TABLE IF NOT EXISTS "CourseAttempt" (
  "id" TEXT PRIMARY KEY,
  "tenantId" TEXT NOT NULL REFERENCES "Tenant"("id") ON DELETE CASCADE,
  "userId" TEXT NOT NULL,
  "courseKey" TEXT NOT NULL,
  "scorePercent" INTEGER NOT NULL,
  "passed" BOOLEAN NOT NULL,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "ToolboxSession" (
  "id" TEXT PRIMARY KEY,
  "tenantId" TEXT NOT NULL REFERENCES "Tenant"("id") ON DELETE CASCADE,
  "title" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "siteId" TEXT,
  "createdById" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "ToolboxAttendance" (
  "id" TEXT PRIMARY KEY,
  "tenantId" TEXT NOT NULL REFERENCES "Tenant"("id") ON DELETE CASCADE,
  "sessionId" TEXT NOT NULL REFERENCES "ToolboxSession"("id") ON DELETE CASCADE,
  "userId" TEXT NOT NULL,
  "signedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE ("sessionId", "userId")
);
