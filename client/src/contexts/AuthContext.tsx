import { clearOfflineCache } from '../lib/offlineCache';
import { clearDrafts } from '../lib/chatDraft';
import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';
import { registerPush, unregisterPush } from '../lib/push';
import { clearLightToken } from '../lib/lightGuest';
import { restoreSessionToken, writeSessionToken } from '../lib/session';
import { DEMO_TOKEN, exitDemo, isDemo, loadDemo } from '../lib/demo';
import { User } from '../types';
import { asLang, currentLang, setLanguage } from '../i18n';

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (token: string, user: User) => void;
  logout: () => void;
  setUser: (user: User) => void;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType>(null!);

/** Compte d'un jeton de session (contenu du JWT, sans vérification : seulement pour comparer deux jetons) */
function sessionUserId(tok: string | null): string | null {
  if (!tok) return null;
  try {
    const p = JSON.parse(atob(tok.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return typeof p.userId === 'string' ? p.userId : tok;
  } catch { return tok; }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Démo sans compte (lib/demo.ts) : session fictive d'Alex, rien n'est envoyé au serveur. Sur /demo même, rien :
    // la page redirige aussitôt, et un chargement interrompu par la redirection ferait quitter la démo.
    if (window.location.pathname === '/demo') { setLoading(false); return; }
    if (isDemo()) {
      loadDemo()
        .then(() => api.get('/auth/me'))
        .then(res => { setToken(DEMO_TOKEN); setUser(res.data); })
        .catch(() => exitDemo())
        .finally(() => setLoading(false));
      return;
    }
    let stopped = false;
    let retry: number | undefined;
    // Sans réseau, on garde la session et on réessaie (au retour du réseau, sinon toutes les 5 s) ;
    // le jeton n'est effacé que si le serveur le refuse vraiment
    function loadMe() {
      api.get('/auth/me')
        .then(res => { if (!stopped) { setUser(res.data); setLoading(false); } })
        .catch(err => {
          if (stopped) return;
          const status = err?.response?.status;
          if (status === 401 || status === 403 || status === 404) {
            writeSessionToken(null);
            clearOfflineCache();
            setToken(null);
            setLoading(false);
          } else {
            window.clearTimeout(retry);
            retry = window.setTimeout(loadMe, 5000);
          }
        });
    }
    function onOnline() { window.clearTimeout(retry); loadMe(); }
    window.addEventListener('evly-online', onOnline);
    // Apps : la copie du jeton gardée dans IndexedDB fait foi (lib/session.ts), avant de lire la session
    restoreSessionToken().then(() => {
      if (stopped) return;
      const stored = localStorage.getItem('estelle_token');
      if (!stored) { setLoading(false); return; }
      setToken(stored);
      loadMe();
    });
    return () => { stopped = true; window.clearTimeout(retry); window.removeEventListener('evly-online', onOnline); };
  }, []);

  // Plusieurs onglets partagent le même jeton (localStorage) : se connecter avec un autre compte (ou se déconnecter)
  // dans un onglet change la session de tous. L'onglet resté ouvert affichait encore l'ancien compte tout en appelant le
  // serveur avec le nouveau jeton ; on le recharge donc dès que le jeton change ailleurs (événement `storage`), et au
  // retour sur l'onglet par sécurité (un événement manqué pendant la mise en veille).
  useEffect(() => {
    if (isDemo()) return;
    // Comparé par compte, pas par jeton : le jeton est renouvelé chaque jour (session glissante) sans changer de compte
    const check = () => {
      if (sessionUserId(localStorage.getItem('estelle_token')) !== sessionUserId(token)) window.location.reload();
    };
    const onStorage = (e: StorageEvent) => { if (e.key === 'estelle_token' || e.key === null) check(); };
    const onVisible = () => { if (document.visibilityState === 'visible') check(); };
    window.addEventListener('storage', onStorage);
    document.addEventListener('visibilitychange', onVisible);
    return () => { window.removeEventListener('storage', onStorage); document.removeEventListener('visibilitychange', onVisible); };
  }, [token]);

  // Langue : celle du compte s'applique ; un compte sans langue reçoit celle de l'appareil
  const accountLocale = user?.locale;
  useEffect(() => {
    if (!user || isDemo()) return;
    const account = asLang(accountLocale);
    if (!account) api.put('/auth/locale', { locale: currentLang() }).catch(() => {});
    else if (account !== currentLang()) setLanguage(account);
  }, [user?.id, accountLocale]);

  // Apps : enregistre l'appareil pour les notifications push une fois connecté
  const userId = user?.id;
  useEffect(() => {
    if (userId) registerPush();
  }, [userId]);

  function login(t: string, u: User) {
    // Les réponses sans compte de cet appareil ont été transférées au compte (serveur)
    clearLightToken();
    writeSessionToken(t);
    setToken(t);
    setUser(u);
    // Profil complet (personnes masquées…), absent des réponses de connexion
    api.get('/auth/me').then(res => setUser(res.data)).catch(() => {});
  }

  function logout() {
    clearOfflineCache();
    clearDrafts();
    if (isDemo()) { exitDemo(); return; }
    unregisterPush(localStorage.getItem('estelle_token'));
    writeSessionToken(null);
    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, token, login, logout, setUser, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() { return useContext(AuthContext); }
