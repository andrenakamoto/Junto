import type { Dict } from '../fr';

const photos: Dict['photos'] = {
  add: "Aggiungi una foto",
  change: "Cambia foto",
  remove: "Rimuovi",
  profileTitle: "La tua foto del profilo",
  profileHint: "Visibile alle persone con cui condividi un Cerchio o un evento.",
  circleLabel: "Foto del Cerchio",
  circleTitle: "Foto del Cerchio",
  circleHint: "Mostrata in alto nella scheda del Cerchio e sopra l’elenco degli eventi.",
  cropHint: "Trascina la foto per inquadrarla; pizzica o usa il cursore per lo zoom.",
  unreadable: "Questa immagine non può essere letta. Prova con un’altra foto.",
  report: "Segnala la foto",
  reportReason: "Perché? (facoltativo)",
  reportSend: "Segnala",
  reported: "Grazie, la foto è stata segnalata. Verrà esaminata rapidamente.",
  historyPhoto: "foto",
  // Enregistrer toutes les photos d’un événement ou d’un album (2026-12-01)
  save: {
      "saveAll": "Salva nelle mie foto ({{count}})",
      "saveShort": "Salva nelle mie foto",
      "title": "Salva le foto",
      "preparing": "Preparazione delle foto… {{done}} / {{total}}",
      "saving": "Salvataggio… {{done}} / {{total}}",
      "done_one": "{{count}} foto salvata nelle tue foto.",
      "done_other": "{{count}} foto salvate nelle tue foto.",
      "androidAlbum": "Le trovi nell’album «EvLY» della tua galleria.",
      "failed_one": "{{count}} foto non è stata salvata.",
      "failed_other": "{{count}} foto non sono state salvate.",
      "ready": "Le foto sono pronte. Tocca il pulsante, poi scegli «Salva immagini» (o la tua galleria).",
      "readyBatches": "Le foto sono pronte, in {{count}} gruppi. Tocca ogni pulsante, poi scegli «Salva immagini» (o la tua galleria).",
      "shareAll": "Salva le {{count}} foto",
      "shareBatch": "Salva le foto da {{from}} a {{to}}",
      "batchDone": "Fatto",
      "zipInstead": "Scarica piuttosto un file ZIP",
      "error": "Impossibile salvare le foto. Riprova.",
      "permission": "EvLY non ha il permesso di aggiungere foto. Concedilo nelle impostazioni del telefono e riprova.",
      "close": "Chiudi"
  },
};
export default photos;
