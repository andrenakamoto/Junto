import { Capacitor } from '@capacitor/core';
import { saveImage } from './saveFile';

// Enregistrer toutes les photos d'un événement ou d'un album (2026-12-01, demande de l'utilisateur : « pourquoi un ZIP ? »).
// - Apps : chaque photo va directement dans la galerie (album « EvLY » sur Android, Photos sur iPhone).
// - Site sur téléphone : menu de partage du téléphone avec les photos (« Enregistrer les images ») — par paquets, et seulement
//   s'il sait partager des fichiers.
// - Ordinateur (ou téléphone qui ne sait pas partager) : le ZIP, comme avant.

export type PhotoSource = { name: string; fetch: () => Promise<Blob> };
export type SaveMode = 'native' | 'share' | 'zip';

// Les téléphones refusent parfois un partage de trop de fichiers : 30 par paquet
export const SHARE_BATCH = 30;

export function savePhotosMode(): SaveMode {
  if (Capacitor.isNativePlatform()) return 'native';
  try {
    const touch = window.matchMedia?.('(pointer: coarse)').matches;
    const probe = new File([new Blob(['x'], { type: 'image/jpeg' })], 'x.jpg', { type: 'image/jpeg' });
    if (touch && typeof navigator.canShare === 'function' && navigator.canShare({ files: [probe] })) return 'share';
  } catch { /* pas de partage de fichiers */ }
  return 'zip';
}

const blobToDataUrl = (blob: Blob) => new Promise<string>((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(String(r.result));
  r.onerror = () => reject(r.error);
  r.readAsDataURL(blob);
});

const cleanName = (name: string, i: number, type: string) => {
  const ext = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : type === 'image/heic' ? 'heic' : 'jpg';
  const base = name.replace(/\.[a-z0-9]+$/i, '').replace(/[/\\:*?"<>|]/g, '_').slice(0, 60) || `photo-${i + 1}`;
  return `${base}.${ext}`;
};

/** Apps : une photo après l'autre dans la galerie. Renvoie le nombre d'échecs ; lève 'permission' si l'accès aux photos est refusé. */
export async function saveToGallery(items: PhotoSource[], onProgress: (done: number) => void): Promise<number> {
  let failed = 0;
  for (let i = 0; i < items.length; i++) {
    try {
      const blob = await items[i].fetch();
      await saveImage(await blobToDataUrl(blob), cleanName(items[i].name, i, blob.type));
    } catch (e) {
      if (/permission|denied|not authorized|access/i.test(String((e as Error)?.message ?? e))) throw new Error('permission');
      failed++;
    }
    onProgress(i + 1);
  }
  return failed;
}

/** Site sur téléphone : télécharge les photos et les range en paquets à partager (le partage demande un toucher par paquet). */
export async function prepareShare(items: PhotoSource[], onProgress: (done: number) => void): Promise<{ batches: File[][]; failed: number }> {
  const files: File[] = [];
  let failed = 0;
  for (let i = 0; i < items.length; i++) {
    try {
      const blob = await items[i].fetch();
      const type = blob.type || 'image/jpeg';
      files.push(new File([blob], cleanName(items[i].name, i, type), { type }));
    } catch { failed++; }
    onProgress(i + 1);
  }
  const batches: File[][] = [];
  for (let i = 0; i < files.length; i += SHARE_BATCH) batches.push(files.slice(i, i + SHARE_BATCH));
  return { batches, failed };
}

/** Ouvre le menu de partage pour un paquet ; faux si la personne l'a fermé sans rien choisir. */
export async function shareBatch(files: File[], title: string): Promise<boolean> {
  try {
    await navigator.share({ files, title });
    return true;
  } catch (e) {
    if ((e as Error)?.name === 'AbortError') return false;
    throw e;
  }
}
