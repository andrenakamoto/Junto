-- Historique des signalements : administrateur qui a traité chaque signalement
ALTER TABLE "MessageReport" ADD COLUMN "resolvedById" TEXT;
ALTER TABLE "PhotoReport" ADD COLUMN "resolvedById" TEXT;
