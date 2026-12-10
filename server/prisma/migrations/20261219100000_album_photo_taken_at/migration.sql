-- Album souvenir (2026-12-10) : date de prise de vue lue dans la photo, pour le tri « Prise de vue » (vide si la photo n'en a pas)
ALTER TABLE "AlbumPhoto" ADD COLUMN "takenAt" TIMESTAMP(3);
