import type { Dict } from '../fr';

const photos: Dict['photos'] = {
  add: "Add a photo",
  change: "Change photo",
  remove: "Remove",
  profileTitle: "Your profile photo",
  profileHint: "Visible to people you share a Circle or an event with.",
  circleLabel: "Circle photo",
  circleTitle: "Circle photo",
  circleHint: "Shown at the top of the Circle’s card and above its list of events.",
  cropHint: "Drag the photo to frame it; pinch or use the slider to zoom.",
  unreadable: "This image can’t be read. Try another photo.",
  report: "Report photo",
  reportReason: "Why? (optional)",
  reportSend: "Report",
  reported: "Thanks, the photo has been reported. It will be reviewed quickly.",
  historyPhoto: "photo",
  // Enregistrer toutes les photos d’un événement ou d’un album (2026-12-01)
  save: {
      "saveAll": "Save to my photos ({{count}})",
      "saveShort": "Save to my photos",
      "title": "Save the photos",
      "preparing": "Getting the photos ready… {{done}} / {{total}}",
      "saving": "Saving… {{done}} / {{total}}",
      "done_one": "{{count}} photo saved to your photos.",
      "done_other": "{{count}} photos saved to your photos.",
      "androidAlbum": "You’ll find them in the “EvLY” album of your gallery.",
      "failed_one": "{{count}} photo could not be saved.",
      "failed_other": "{{count}} photos could not be saved.",
      "ready": "The photos are ready. Tap the button, then choose “Save Images” (or your gallery).",
      "readyBatches": "The photos are ready, in {{count}} batches. Tap each button, then choose “Save Images” (or your gallery).",
      "shareAll": "Save the {{count}} photos",
      "shareBatch": "Save photos {{from}} to {{to}}",
      "batchDone": "Done",
      "zipInstead": "Download a ZIP file instead",
      "error": "The photos could not be saved. Try again.",
      "permission": "EvLY isn’t allowed to add photos. Allow it in your phone settings, then try again.",
      "close": "Close"
  },
};
export default photos;
