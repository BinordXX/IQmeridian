CREATE TABLE "AssessmentGraphic" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "archivedAt" TIMESTAMP(3),
    CONSTRAINT "AssessmentGraphic_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AssessmentGraphic_archivedAt_createdAt_idx" ON "AssessmentGraphic"("archivedAt", "createdAt");
