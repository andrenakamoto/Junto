-- Covoiturage à plusieurs (2026-12-01) : places prises / cherchées, la personne comprise
ALTER TABLE "RidePassenger" ADD COLUMN "seats" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "RideRequest" ADD COLUMN "seats" INTEGER NOT NULL DEFAULT 1;
