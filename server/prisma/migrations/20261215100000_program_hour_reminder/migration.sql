-- Déroulé : rappel une heure avant, par responsable (2026-12-03)
ALTER TABLE "PlanProgramAssignee" ADD COLUMN "hourRemindedStart" TIMESTAMP(3);

-- Déroulé : programme des invités ou préparation de l'équipe (2026-12-03)
ALTER TABLE "PlanProgramItem" ADD COLUMN "audience" TEXT NOT NULL DEFAULT 'guests';
