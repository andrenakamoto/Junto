import type { Dict } from '../fr';

const photos: Dict['photos'] = {
  add: "Foto hinzufügen",
  change: "Foto ändern",
  remove: "Entfernen",
  profileTitle: "Dein Profilfoto",
  profileHint: "Sichtbar für Personen, mit denen du einen Kreis oder ein Event teilst.",
  circleLabel: "Foto des Kreises",
  circleTitle: "Foto des Kreises",
  circleHint: "Wird oben auf der Karte des Kreises und über der Liste der Events angezeigt.",
  cropHint: "Zieh das Foto, um den Ausschnitt zu wählen; zum Zoomen mit zwei Fingern ziehen oder den Regler benutzen.",
  unreadable: "Dieses Bild kann nicht gelesen werden. Versuch es mit einem anderen Foto.",
  report: "Foto melden",
  reportReason: "Warum? (optional)",
  reportSend: "Melden",
  reported: "Danke, das Foto wurde gemeldet. Es wird rasch geprüft.",
  historyPhoto: "Foto",
  // Enregistrer toutes les photos d’un événement ou d’un album (2026-12-01)
  save: {
      "saveAll": "In meinen Fotos speichern ({{count}})",
      "saveShort": "In meinen Fotos speichern",
      "title": "Fotos speichern",
      "preparing": "Fotos werden vorbereitet… {{done}} / {{total}}",
      "saving": "Wird gespeichert… {{done}} / {{total}}",
      "done_one": "{{count}} Foto in deinen Fotos gespeichert.",
      "done_other": "{{count}} Fotos in deinen Fotos gespeichert.",
      "androidAlbum": "Du findest sie im Album «EvLY» deiner Galerie.",
      "failed_one": "{{count}} Foto konnte nicht gespeichert werden.",
      "failed_other": "{{count}} Fotos konnten nicht gespeichert werden.",
      "ready": "Die Fotos sind bereit. Tippe auf die Schaltfläche und wähle «Bilder sichern» (oder deine Galerie).",
      "readyBatches": "Die Fotos sind bereit, in {{count}} Paketen. Tippe auf jede Schaltfläche und wähle «Bilder sichern» (oder deine Galerie).",
      "shareAll": "Die {{count}} Fotos speichern",
      "shareBatch": "Fotos {{from}} bis {{to}} speichern",
      "batchDone": "Erledigt",
      "zipInstead": "Lieber eine ZIP-Datei herunterladen",
      "error": "Die Fotos konnten nicht gespeichert werden. Versuch es nochmals.",
      "permission": "EvLY darf keine Fotos hinzufügen. Erlaube es in den Einstellungen des Telefons und versuch es nochmals.",
      "close": "Schliessen"
  },
};
export default photos;
