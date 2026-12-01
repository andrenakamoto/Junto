-- Équipes : joueurs ajoutés à la main, sans compte (2026-12-01)
CREATE TABLE "TeamGuest" (
    "id" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "level" INTEGER NOT NULL DEFAULT 2,
    "teamId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "TeamGuest_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "TeamGuest_planId_idx" ON "TeamGuest"("planId");
ALTER TABLE "TeamGuest" ADD CONSTRAINT "TeamGuest_planId_fkey" FOREIGN KEY ("planId") REFERENCES "TeamDraw"("planId") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TeamGuest" ADD CONSTRAINT "TeamGuest_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE SET NULL ON UPDATE CASCADE;
