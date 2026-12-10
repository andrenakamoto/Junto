// Album souvenir d'une soirée (serveur : routes/albums.ts). Ouvert à qui a le lien, sans compte : l'appareil reçoit un identifiant
// (pour retirer ses propres photos et compter ses cœurs) et le prénom est retenu, dans le navigateur seulement.
import { publicOrigin } from './siteUrl';

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:3001/api') as string;
const DEVICE_KEY = 'evly_album_device';
const NAME_KEY = 'evly_album_name';

export type AlbumPhoto = { id: string; key: string; width: number; height: number; author: string; createdAt: string; takenAt?: string | null; hidden: boolean; likes: number; liked: boolean; mine: boolean; n?: number };
export type AlbumView = {
  id: string; title: string; token: string; eventEnd: string; expiresAt: string; planId: string | null; canManage: boolean;
  /** Téléchargement permis par l'organisation (2026-12-01) ; `canDownload` : permis à cette personne (l'organisation l'est toujours) */
  allowDownload?: boolean; canDownload?: boolean;
  photoCount: number; contributorCount: number; myCount: number; maxPerDevice: number; full: boolean; photos: AlbumPhoto[];
  /** Personne connectée qui voit le Plan (bouton « Retour au Plan ») ; son prénom, utilisé sans le demander (2026-11-24) */
  canOpenPlan?: boolean; me?: { name: string } | null;
  /** Album sans compte (2026-12-07) : 100 photos et 3 jours ; total = photos comptées pour la limite (masquées comprises) */
  free?: boolean; maxPhotos?: number; total?: number; standalone?: boolean;
};
export type OwnAlbum = { id: string; token: string; expiresAt: string; title: string; photoCount: number };

const safeGet = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const safeSet = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* stockage indisponible */ } };

export function albumDevice(): string {
  let id = safeGet(DEVICE_KEY);
  if (!id || !/^[A-Za-z0-9_-]{16,64}$/.test(id)) {
    const b = new Uint8Array(18); crypto.getRandomValues(b);
    id = btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    safeSet(DEVICE_KEY, id);
  }
  return id;
}
export const albumName = () => safeGet(NAME_KEY) ?? '';
export const saveAlbumName = (n: string) => safeSet(NAME_KEY, n.trim());

export const albumLink = (token: string) => `${publicOrigin()}/album?t=${encodeURIComponent(token)}`;
export const albumPhotoUrl = (token: string, key: string, thumb = false) => `${API_BASE}/albums/files/${token}/${key}${thumb ? '-s' : ''}.jpg`;
export const albumZipUrl = (token: string) => `${API_BASE}/albums/public/${token}/zip`;

/**
 * Photo réduite dans le téléphone avant l'envoi (2048 px, JPEG) : beaucoup plus rapide sur le réseau d'une salle pleine.
 * Si le navigateur ne sait pas la lire (format rare), on envoie l'original : le serveur s'en charge.
 */
export async function shrinkPhoto(file: File, max = 2048): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions);
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    c.getContext('2d')!.drawImage(bmp, 0, 0, w, h);
    bmp.close?.();
    const blob = await new Promise<Blob | null>(r => c.toBlob(r, 'image/jpeg', 0.88));
    return blob ?? file;
  } catch {
    return file;
  }
}

// Photos déjà enregistrées sur cet appareil (2026-12-07, demande de l'utilisateur : tout retélécharger donnait des doublons) :
// « Enregistrer les nouvelles photos » ne reprend ni celles-ci ni les siennes. Gardé dans le navigateur seulement.
const savedKey = (albumId: string) => `evly_album_saved_${albumId}`;
export function albumSavedIds(albumId: string): Set<string> {
  try { return new Set(JSON.parse(safeGet(savedKey(albumId)) ?? '[]') as string[]); } catch { return new Set(); }
}
export function markAlbumSaved(albumId: string, ids: string[]): Set<string> {
  const all = albumSavedIds(albumId);
  ids.forEach(id => all.add(id));
  safeSet(savedKey(albumId), JSON.stringify([...all].slice(-1200)));
  return all;
}

/** Adresse du ZIP de quelques photos seulement : la liste est envoyée d'abord, le serveur renvoie une clé de 10 minutes */
export const albumZipPickUrl = (token: string, key: string) => `${albumZipUrl(token)}?k=${encodeURIComponent(key)}`;

// Nom d'une photo téléchargée : « Mariage de Léa et Tom - Julie - 003.jpg » (2026-12-07). Miroir de albumPhotoName du serveur.
// Lettres (accents compris), chiffres, espaces et ponctuation simple seulement : emojis et symboles retirés (ZIP sous Windows,
// galeries Android, anciennes apps) ; ni point ni espace en fin de nom (refusés par Windows).
const cleanFilePart = (s: string, max: number) => s.normalize('NFC').replace(/[’‘ʼ`´]/g, "'")
  .replace(/[^\p{L}\p{M}\p{N} \-_.,'()&!+]/gu, ' ')
  .replace(/\s+/g, ' ').trim().slice(0, max).replace(/[ .]+$/, '').trim();
export function albumPhotoName(title: string, author: string, n: number): string {
  return `${cleanFilePart(title, 60) || 'Album'} - ${cleanFilePart(author, 30) || 'Photo'} - ${String(n).padStart(3, '0')}.jpg`;
}
