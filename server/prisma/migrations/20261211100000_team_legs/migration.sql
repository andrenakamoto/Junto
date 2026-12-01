-- Championnat : nombre de fois que chaque équipe rencontre les autres (2026-12-01)
ALTER TABLE "TeamDraw" ADD COLUMN "legs" INTEGER NOT NULL DEFAULT 1;
