import { describe, expect, it, vi } from 'vitest';
vi.mock('./circleRoles', () => ({ isCircleManager: vi.fn() }));
import { eveningRanking, parseGameInput, parsePlayers, parsePoints, ranking, targetReached, totals, type ScorePlayer } from './scores';

const players: ScorePlayer[] = [{ id: 'a', name: 'Léa', color: '#f00' }, { id: 'b', name: 'Tom', color: '#00f' }, { id: 'c', name: 'Mamie', color: '#0f0' }];

describe('compteur de points', () => {
  it('réglages : nom obligatoire, objectif entier', () => {
    expect(parseGameInput({ name: '' })).toEqual({ error: 'Donne un nom à la partie' });
    expect(parseGameInput({ name: 'Skyjo', direction: 'low', target: 100 })).toEqual({ name: 'Skyjo', mode: 'rounds', direction: 'low', target: 100 });
    expect(parseGameInput({ name: 'Uno', target: 1.5 })).toEqual({ error: 'Objectif invalide' });
  });
  it('joueurs : prénoms à la main, comptes autorisés seulement, sans doublon', () => {
    const p = parsePlayers([{ name: 'Léa', userId: 'u1' }, { name: 'léa' }, { name: 'Mamie', userId: 'intrus' }], new Set(['u1']));
    expect(p.map(x => [x.name, x.userId])).toEqual([['Léa', 'u1'], ['Mamie', null]]);
  });
  it('saisie : seulement les joueurs de la partie, entiers (négatifs permis)', () => {
    expect(parsePoints({ a: 12, b: '-3', z: 5, c: 'x' }, players)).toEqual({ a: 12, b: -3 });
    expect(parsePoints({ z: 1 }, players)).toBeNull();
  });
  it('totaux, classement avec ex aequo, plus bas gagne', () => {
    const t = totals(players, [{ id: '1', at: '', points: { a: 10, b: 5, c: 10 } }, { id: '2', at: '', points: { b: 5 } }]);
    expect(t).toEqual({ a: 10, b: 10, c: 10 });
    expect(ranking(players, { a: 30, b: 10, c: 30 }, 'high').map(r => r.rank)).toEqual([1, 1, 3]);
    expect(ranking(players, { a: 30, b: 10, c: 50 }, 'low')[0].playerId).toBe('b');
  });
  it('objectif ou limite atteint', () => {
    expect(targetReached(100, { a: 99, b: 100 })).toBe(true);
    expect(targetReached(100, { a: 99 })).toBe(false);
    expect(targetReached(null, { a: 1000 })).toBe(false);
  });
  it('classement de la soirée : 3, 2, 1 points, même personne d’une partie à l’autre', () => {
    const g = (pts: Record<string, number>, direction: 'high' | 'low' = 'high') => ({ players, entries: [{ id: 'x', at: '', points: pts }], direction, endedAt: new Date() });
    const r = eveningRanking([g({ a: 30, b: 20, c: 10 }), g({ a: 5, b: 50, c: 1 }, 'low'), { ...g({ a: 1 }), endedAt: null }]);
    expect(r.map(x => [x.name, x.points])).toEqual([['Léa', 5], ['Mamie', 4], ['Tom', 3]]);
  });
});
