-- Album souvenir : téléchargement des photos permis ou non (2026-12-01)
ALTER TABLE "PhotoAlbum" ADD COLUMN "allowDownload" BOOLEAN NOT NULL DEFAULT true;
