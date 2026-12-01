import { Capacitor } from '@capacitor/core';

// Jeton de session (localStorage `estelle_token`). Remplacé sans changer de compte après « Se déconnecter de tous les
// appareils » ou un changement de mot de passe (serveur lib/sessions.ts) : AuthContext compare les comptes, pas les jetons.
//
// Apps (2026-12-01) : le WebView d'Android n'écrit localStorage sur le disque que quelques secondes après un changement.
// Fermer l'app juste après une déconnexion puis une connexion avec un autre compte perdait ces changements : à la
// réouverture, l'ancien compte revenait. Chaque écriture du jeton est donc aussi gardée dans IndexedDB (écrite sur le
// disque à la fin de la transaction), et cette copie fait foi au lancement de l'app (`restoreSessionToken`).
const KEY = 'estelle_token';
const native = () => { try { return Capacitor.isNativePlatform(); } catch { return false; } };

let dbPromise: Promise<IDBDatabase> | null = null;
function db(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open('evly-session', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('kv');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => { dbPromise = null; reject(req.error); };
    });
  }
  return dbPromise;
}

function mirror(token: string | null): Promise<void> {
  if (!native()) return Promise.resolve();
  return db().then(d => new Promise<void>((resolve, reject) => {
    const tx = d.transaction('kv', 'readwrite');
    tx.objectStore('kv').put({ token }, KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = tx.onabort = () => reject(tx.error);
  })).catch(() => { /* stockage indisponible : localStorage reste */ });
}

function readMirror(): Promise<{ token: string | null } | undefined> {
  return db().then(d => new Promise((resolve, reject) => {
    const req = d.transaction('kv', 'readonly').objectStore('kv').get(KEY);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  }));
}

/** Écrit (ou efface, avec null) le jeton de session de l'appareil */
export function writeSessionToken(token: string | null): Promise<void> {
  try {
    if (token) localStorage.setItem(KEY, token);
    else localStorage.removeItem(KEY);
  } catch { /* stockage indisponible */ }
  return mirror(token);
}

/** Apps : au lancement, remet dans localStorage le jeton gardé dans IndexedDB (avant toute lecture de la session) */
export async function restoreSessionToken(): Promise<void> {
  if (!native()) return;
  try {
    const rec = await Promise.race([readMirror(), new Promise<undefined>((_, rej) => setTimeout(() => rej(new Error('timeout')), 1500))]);
    if (!rec) { await mirror(localStorage.getItem(KEY)); return; } // première ouverture avec cette version
    if (rec.token) localStorage.setItem(KEY, rec.token);
    else localStorage.removeItem(KEY);
  } catch { /* on garde localStorage */ }
}

export function replaceSessionToken(token: unknown) {
  if (typeof token !== 'string' || !token) return;
  writeSessionToken(token);
}

// Session fermée par le serveur (autre appareil, mot de passe changé, compte supprimé) : retour à la connexion
let ending = false;
export function endSession() {
  if (ending) return;
  ending = true;
  writeSessionToken(null).finally(() => window.location.assign('/auth'));
}
