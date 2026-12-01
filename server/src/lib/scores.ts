import crypto from 'crypto';
import { isCircleManager } from './circleRoles';

// Compteur de points d'une soirée jeux (2026-12-01, demande de l'utilisateur : jeux de société). Fonction à activer `points`
// (groupe « Jouer »). Une partie (ScoreGame) par jeu : ses joueurs (participants de l'événement, équipes de la rubrique Équipes ou
// prénoms ajoutés à la main, sans compte) et ses saisies. Deux façons de compter : `rounds` (tableau des manches, une saisie = les
// points de chaque joueur pour une manche) et `counter` (boutons + / − : une saisie = un changement pour un joueur). Le plus haut ou
// le plus bas gagne ; un objectif (ou une limite, pour « le plus bas gagne ») termine la partie tout seul. Seul le marqueur saisit.

export const POINTS_FEATURE = 'points';
export const POINTS_DISABLED_ERROR = 'Le compteur de points n’est pas activé pour cet événement';
export const MAX_GAMES = 30;
export const MAX_PLAYERS = 20;
export const MAX_ENTRIES = 300;
export const NAME_MAX = 40;
export const PLAYER_NAME_MAX = 30;
export const POINTS_MAX = 100_000;
export const PLAYER_COLORS = ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#ec4899', '#14b8a6', '#f97316', '#6366f1', '#84cc16',
  '#06b6d4', '#e11d48', '#0ea5e9', '#d946ef', '#65a30d', '#ea580c', '#7c3aed', '#059669', '#b45309', '#475569'];
// Classement de la soirée : points donnés selon la place dans chaque partie terminée
export const PLACE_POINTS = [3, 2, 1];

export type ScoreMode = 'rounds' | 'counter';
export type Direction = 'high' | 'low';
export interface ScorePlayer { id: string; name: string; color: string; userId?: string | null; teamId?: string | null }
export interface ScoreEntry { id: string; at: string; points: Record<string, number> }
export interface RankRow { playerId: string; total: number; rank: number }

export function pointsEnabled(plan: { enabledFeatures: string[] }) {
  return plan.enabledFeatures.includes(POINTS_FEATURE);
}

// Organisation : créateur de l'événement et organisateurs du Cercle (supprimer une partie, changer de marqueur)
export async function canManageScores(userId: string, plan: { creatorId: string; circleId: string }) {
  return plan.creatorId === userId || isCircleManager(userId, plan.circleId);
}

export const newId = () => crypto.randomBytes(6).toString('base64url');

const cleanName = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '');
const intOrNull = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) && Math.abs(v) <= POINTS_MAX ? v : null);

// Réglages d'une partie (création, modification)
export function parseGameInput(b: any): { error: string } | { name: string; mode: ScoreMode; direction: Direction; target: number | null } {
  const name = cleanName(b?.name, NAME_MAX);
  if (!name) return { error: 'Donne un nom à la partie' };
  const mode: ScoreMode = b?.mode === 'counter' ? 'counter' : 'rounds';
  const direction: Direction = b?.direction === 'low' ? 'low' : 'high';
  let target: number | null = null;
  if (b?.target != null && b.target !== '') {
    const n = Number(b.target);
    if (!Number.isInteger(n) || n < 1 || n > POINTS_MAX) return { error: 'Objectif invalide' };
    target = n;
  }
  return { name, mode, direction, target };
}

// Joueurs reçus : { name, userId? , teamId? } ; doublons de nom écartés, couleur attribuée
export function parsePlayers(list: unknown, allowedUserIds: Set<string>, existing: ScorePlayer[] = []): ScorePlayer[] {
  const out: ScorePlayer[] = [...existing];
  const seen = new Set(out.map(p => p.name.toLowerCase()));
  for (const raw of Array.isArray(list) ? list : []) {
    if (out.length >= MAX_PLAYERS) break;
    const name = cleanName((raw as any)?.name, PLAYER_NAME_MAX);
    if (!name || seen.has(name.toLowerCase())) continue;
    const userId = typeof (raw as any)?.userId === 'string' && allowedUserIds.has((raw as any).userId) ? (raw as any).userId : null;
    const teamId = typeof (raw as any)?.teamId === 'string' ? (raw as any).teamId.slice(0, 40) : null;
    seen.add(name.toLowerCase());
    out.push({ id: newId(), name, color: PLAYER_COLORS[out.length % PLAYER_COLORS.length], userId, teamId });
  }
  return out;
}

// Points d'une saisie : seulement des joueurs de la partie, des entiers ; au moins une valeur
export function parsePoints(raw: unknown, players: ScorePlayer[]): Record<string, number> | null {
  if (!raw || typeof raw !== 'object') return null;
  const ids = new Set(players.map(p => p.id));
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const n = intOrNull(typeof v === 'string' && v.trim() !== '' ? Number(v) : v);
    if (ids.has(k) && n !== null) out[k] = n;
  }
  return Object.keys(out).length ? out : null;
}

export function totals(players: ScorePlayer[], entries: ScoreEntry[]): Record<string, number> {
  const t: Record<string, number> = Object.fromEntries(players.map(p => [p.id, 0]));
  for (const e of entries) for (const [id, n] of Object.entries(e.points)) if (id in t) t[id] += n;
  return t;
}

// Classement : ex aequo à la même place (1, 1, 3…)
export function ranking(players: ScorePlayer[], tot: Record<string, number>, direction: Direction): RankRow[] {
  const rows = players.map(p => ({ playerId: p.id, total: tot[p.id] ?? 0 }))
    .sort((a, b) => (direction === 'low' ? a.total - b.total : b.total - a.total));
  return rows.map((r, i) => ({ ...r, rank: rows.findIndex(x => x.total === r.total) + 1 }));
}

// L'objectif (ou la limite) est atteint : la partie se termine
export function targetReached(target: number | null, tot: Record<string, number>): boolean {
  return target != null && Object.values(tot).some(v => v >= target);
}

// Classement de la soirée : 3, 2, 1 points selon la place dans chaque partie terminée ; une même personne d'une partie à
// l'autre = même compte, sinon même prénom
export function eveningRanking(games: { players: ScorePlayer[]; entries: ScoreEntry[]; direction: Direction; endedAt: Date | null }[]) {
  const board = new Map<string, { key: string; name: string; userId: string | null; points: number; wins: number; games: number }>();
  for (const g of games) {
    if (!g.endedAt || g.players.length < 2) continue;
    const rows = ranking(g.players, totals(g.players, g.entries), g.direction);
    for (const r of rows) {
      const p = g.players.find(x => x.id === r.playerId)!;
      const key = p.userId ? `u:${p.userId}` : `n:${p.name.toLowerCase()}`;
      const cur = board.get(key) ?? { key, name: p.name, userId: p.userId ?? null, points: 0, wins: 0, games: 0 };
      cur.points += PLACE_POINTS[r.rank - 1] ?? 0;
      cur.wins += r.rank === 1 ? 1 : 0;
      cur.games += 1;
      board.set(key, cur);
    }
  }
  const rows = [...board.values()].sort((a, b) => b.points - a.points || b.wins - a.wins || a.name.localeCompare(b.name, 'fr'));
  return rows.map(r => ({ ...r, rank: rows.findIndex(x => x.points === r.points && x.wins === r.wins) + 1 }));
}
