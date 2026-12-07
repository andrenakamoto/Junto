-- Album sans événement (page /nouvel-album, 2026-12-07) : créé directement, avec ou sans compte ; email facultatif de l'organisateur
-- sans compte (lien de l'album, rappel la veille de l'effacement)
ALTER TABLE "PhotoAlbum" ADD COLUMN "standalone" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "PhotoAlbum" ADD COLUMN "ownerEmail" TEXT;
ALTER TABLE "PhotoAlbum" ADD COLUMN "ownerNoticeAt" TIMESTAMP(3);
