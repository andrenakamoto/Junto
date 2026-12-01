-- CreateTable
CREATE TABLE "ScoreGame" (
    "id" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "mode" TEXT NOT NULL DEFAULT 'rounds',
    "direction" TEXT NOT NULL DEFAULT 'high',
    "target" INTEGER,
    "players" JSONB NOT NULL DEFAULT '[]',
    "entries" JSONB NOT NULL DEFAULT '[]',
    "scorerId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "endedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ScoreGame_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ScoreGame_planId_idx" ON "ScoreGame"("planId");

-- AddForeignKey
ALTER TABLE "ScoreGame" ADD CONSTRAINT "ScoreGame_planId_fkey" FOREIGN KEY ("planId") REFERENCES "Plan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

