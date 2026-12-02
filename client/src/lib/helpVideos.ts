import { Capacitor } from '@capacitor/core';
import { currentLang } from '../i18n';

// Vidéos d'aide (2026-12-02, bouton « ? » de la colonne des Cercles et page d'accueil du site) : la démo filmée sur un
// téléphone, sans voix, avec des légendes. Fichiers hors du code (pour ne pas alourdir les apps), sur le serveur dans
// /srv/evly/videos, servis à l'adresse www.evly.ch/aide/videos/<langue>-<n°>.mp4 (+ .jpg pour l'image d'attente).
// Sources et fabrication : ~/Desktop/01-EvLY/03_Marketing/04_Videos/Vidéos d'aide (sources)/.

export const HELP_VIDEOS = [1, 2, 3, 4, 5, 6, 7] as const;
export type HelpVideo = typeof HELP_VIDEOS[number];

// Vidéos déjà tournées, par langue, avec leur durée en secondes (une vidéo absente n'apparaît pas)
export const HELP_AVAILABLE: Record<string, Partial<Record<HelpVideo, number>>> = {
  fr: { 1: 28, 2: 25, 3: 27, 4: 28, 5: 36, 6: 26, 7: 21 },
};

const BASE = (import.meta.env.VITE_HELP_VIDEOS as string | undefined)
  ?? `${Capacitor.isNativePlatform() ? 'https://www.evly.ch' : ''}/aide/videos`;

/** Langue des vidéos : celle de l'app si elles existent, sinon le français */
export function helpLang(): string {
  const l = currentLang();
  return Object.keys(HELP_AVAILABLE[l] ?? {}).length ? l : 'fr';
}

export const helpVideoUrl = (lang: string, n: HelpVideo) => `${BASE}/${lang}-${n}.mp4`;
export const helpPosterUrl = (lang: string, n: HelpVideo) => `${BASE}/${lang}-${n}.jpg`;

// Vidéos regardées jusqu'au bout, sur cet appareil
const SEEN_KEY = 'evly_help_seen';
export function seenVideos(): string[] {
  try { return JSON.parse(localStorage.getItem(SEEN_KEY) || '[]'); } catch { return []; }
}
export function markSeen(lang: string, n: HelpVideo) {
  try {
    const list = new Set(seenVideos()); list.add(`${lang}-${n}`);
    localStorage.setItem(SEEN_KEY, JSON.stringify([...list]));
  } catch { /* stockage indisponible */ }
}
