// Brouillons des chats (2026-12-05) : un message écrit mais pas envoyé reste dans le champ quand on quitte le chat et
// qu'on y revient, même après avoir fermé l'app. Gardé sur l'appareil seulement, par compte et par chat ; effacé à
// l'envoi, quand le champ est vidé, et oublié après 14 jours.
const PREFIX = 'evly_draft_';
const MAX_AGE_MS = 14 * 24 * 3600e3;

export function readDraft(key: string | null): string {
  if (!key) return '';
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (!raw) return '';
    const { text, at } = JSON.parse(raw) as { text: string; at: number };
    if (typeof text !== 'string' || Date.now() - at > MAX_AGE_MS) { localStorage.removeItem(PREFIX + key); return ''; }
    return text;
  } catch { return ''; }
}

export function saveDraft(key: string | null, text: string) {
  if (!key) return;
  try {
    if (text.trim()) localStorage.setItem(PREFIX + key, JSON.stringify({ text, at: Date.now() }));
    else localStorage.removeItem(PREFIX + key);
  } catch { /* stockage indisponible */ }
}

// Au démarrage : brouillons trop anciens effacés
export function pruneDrafts() {
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith(PREFIX)) readDraft(k.slice(PREFIX.length));
  } catch { /* stockage indisponible */ }
}

// Déconnexion : plus aucun brouillon sur l'appareil
export function clearDrafts() {
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith(PREFIX)) localStorage.removeItem(k);
  } catch { /* stockage indisponible */ }
}
