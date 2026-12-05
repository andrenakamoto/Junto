-- Découvrir : heure de début inconnue (DATAtourisme sans heure), pour ne pas afficher « 00:00 »
ALTER TABLE "DiscoverEvent" ADD COLUMN "noTime" BOOLEAN NOT NULL DEFAULT false;
