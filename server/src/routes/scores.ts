import { Router } from 'express';
import prisma from '../lib/prisma';
import { AuthRequest } from '../middleware/auth';
import { getPlanAccess } from '../lib/planAccess';
import {
  MAX_ENTRIES, MAX_GAMES, POINTS_DISABLED_ERROR, canManageScores, eveningRanking, newId, parseGameInput, parsePlayers, parsePoints,
  pointsEnabled, ranking, targetReached, totals, type Direction, type ScoreEntry, type ScorePlayer,
} from '../lib/scores';

// Compteur de points (lib/scores.ts), monté dans le routeur des Plans (/api/plans). Lecture : tout le monde qui voit l'événement ;
// saisie : le marqueur de la partie seul ; supprimer une partie ou changer de marqueur : le marqueur ou l'organisation.
const router = Router();
type Game = NonNullable<Awaited<ReturnType<typeof prisma.scoreGame.findUnique>>>;
const players = (g: Game) => (g.players as unknown as ScorePlayer[]) ?? [];
const entries = (g: Game) => (g.entries as unknown as ScoreEntry[]) ?? [];

async function loadPlan(req: AuthRequest, res: any, planId: string) {
  const access = await getPlanAccess(req.userId!, planId);
  if (!access?.canView) { res.status(404).json({ error: 'Événement introuvable' }); return null; }
  const plan = await prisma.plan.findUnique({ where: { id: planId }, select: { id: true, circleId: true, creatorId: true, enabledFeatures: true } });
  if (!plan || !pointsEnabled(plan)) { res.status(403).json({ error: POINTS_DISABLED_ERROR }); return null; }
  return plan;
}

async function loadGame(req: AuthRequest, res: any) {
  const game = await prisma.scoreGame.findUnique({ where: { id: req.params.gameId } });
  if (!game) { res.status(404).json({ error: 'Partie introuvable' }); return null; }
  const plan = await loadPlan(req, res, game.planId);
  if (!plan) return null;
  return { game, plan };
}

function requireScorer(req: AuthRequest, res: any, game: Game) {
  if (game.scorerId === req.userId) return true;
  res.status(403).json({ error: 'Seul le marqueur saisit les scores' });
  return false;
}

// Participants avec un compte (« Je suis in » et « Peut-être ») : joueurs proposés et marqueurs possibles
async function accountParticipants(planId: string) {
  const m = await prisma.planMember.findMany({ where: { planId, rsvp: { in: ['in', 'maybe'] }, user: { isLight: false } }, select: { userId: true } });
  return new Set(m.map(x => x.userId));
}

function view(g: Game, me: string, manager: boolean) {
  const ps = players(g); const es = entries(g);
  const tot = totals(ps, es);
  return {
    id: g.id, name: g.name, mode: g.mode, direction: g.direction, target: g.target, players: ps, entries: es,
    totals: tot, ranking: ranking(ps, tot, g.direction as Direction), scorerId: g.scorerId, isScorer: g.scorerId === me,
    canManage: g.scorerId === me || manager, endedAt: g.endedAt, createdAt: g.createdAt,
  };
}

// GET /:id/scores — parties de l'événement et classement de la soirée
router.get('/:id/scores', async (req: AuthRequest, res) => {
  const plan = await loadPlan(req, res, req.params.id); if (!plan) return;
  const manager = await canManageScores(req.userId!, plan);
  const games = await prisma.scoreGame.findMany({ where: { planId: plan.id }, orderBy: { createdAt: 'desc' } });
  const scorerIds = [...new Set(games.map(g => g.scorerId))];
  const scorers = await prisma.user.findMany({ where: { id: { in: scorerIds } }, select: { id: true, pseudo: true, firstName: true } });
  res.json({
    canManage: manager,
    games: games.map(g => ({ ...view(g, req.userId!, manager), scorer: scorers.find(s => s.id === g.scorerId) ?? null })),
    evening: eveningRanking(games.map(g => ({ players: players(g), entries: entries(g), direction: g.direction as Direction, endedAt: g.endedAt }))),
  });
});

// POST /:id/scores { name, mode, direction, target, players: [{ name, userId?, teamId? }] } — nouvelle partie ; la personne qui la
// crée en est le marqueur
router.post('/:id/scores', async (req: AuthRequest, res) => {
  const plan = await loadPlan(req, res, req.params.id); if (!plan) return;
  const allowed = await accountParticipants(plan.id);
  if (!allowed.has(req.userId!) && !(await canManageScores(req.userId!, plan))) { res.status(403).json({ error: 'Réponds « Je suis in » pour lancer une partie' }); return; }
  const input = parseGameInput(req.body);
  if ('error' in input) { res.status(400).json({ error: input.error }); return; }
  const ps = parsePlayers(req.body?.players, allowed);
  if (ps.length < 1) { res.status(400).json({ error: 'Ajoute au moins un joueur' }); return; }
  if ((await prisma.scoreGame.count({ where: { planId: plan.id } })) >= MAX_GAMES) { res.status(400).json({ error: `${MAX_GAMES} parties au plus par événement` }); return; }
  const g = await prisma.scoreGame.create({ data: { planId: plan.id, ...input, players: ps as any, scorerId: req.userId!, createdById: req.userId! } });
  res.json(view(g, req.userId!, false));
});

// PUT /scores/:gameId { name?, mode?, direction?, target?, addPlayers?, removePlayerId?, renamePlayer? } — réglages (marqueur)
router.put('/scores/:gameId', async (req: AuthRequest, res) => {
  const ctx = await loadGame(req, res); if (!ctx) return;
  const { game } = ctx;
  if (!requireScorer(req, res, game)) return;
  const data: Record<string, unknown> = {};
  if (req.body?.name !== undefined || req.body?.target !== undefined || req.body?.direction !== undefined || req.body?.mode !== undefined) {
    const input = parseGameInput({ name: game.name, mode: game.mode, direction: game.direction, target: game.target, ...req.body });
    if ('error' in input) { res.status(400).json({ error: input.error }); return; }
    Object.assign(data, input);
  }
  let ps = players(game);
  if (Array.isArray(req.body?.addPlayers)) {
    // Joueur arrivé en cours de partie : à 0, ou au score du dernier si demandé (une saisie le met à niveau)
    const before = ps.length;
    ps = parsePlayers(req.body.addPlayers, await accountParticipants(game.planId), ps);
    if (req.body?.catchUp === true && ps.length > before && entries(game).length) {
      const tot = totals(players(game), entries(game));
      const vals = Object.values(tot);
      const last = game.direction === 'low' ? Math.max(...vals) : Math.min(...vals);
      if (last) data.entries = [...entries(game), { id: newId(), at: new Date().toISOString(), points: Object.fromEntries(ps.slice(before).map(p => [p.id, last])) }] as any;
    }
  }
  if (typeof req.body?.removePlayerId === 'string') {
    ps = ps.filter(p => p.id !== req.body.removePlayerId);
    if (!ps.length) { res.status(400).json({ error: 'Il faut au moins un joueur' }); return; }
  }
  if (req.body?.renamePlayer && typeof req.body.renamePlayer.id === 'string') {
    const name = String(req.body.renamePlayer.name ?? '').trim().slice(0, 30);
    if (name) ps = ps.map(p => (p.id === req.body.renamePlayer.id ? { ...p, name } : p));
  }
  data.players = ps as any;
  const g = await prisma.scoreGame.update({ where: { id: game.id }, data });
  res.json(view(g, req.userId!, false));
});

// POST /scores/:gameId/entries { points: { playerId: n } } — une manche (ou un + / −) ; objectif atteint = partie terminée
router.post('/scores/:gameId/entries', async (req: AuthRequest, res) => {
  const ctx = await loadGame(req, res); if (!ctx) return;
  const { game } = ctx;
  if (!requireScorer(req, res, game)) return;
  if (game.endedAt) { res.status(409).json({ error: 'La partie est terminée' }); return; }
  const points = parsePoints(req.body?.points, players(game));
  if (!points) { res.status(400).json({ error: 'Indique des points' }); return; }
  if (entries(game).length >= MAX_ENTRIES) { res.status(400).json({ error: 'Trop de saisies pour cette partie' }); return; }
  const es = [...entries(game), { id: newId(), at: new Date().toISOString(), points }];
  const ended = game.mode === 'rounds' && targetReached(game.target, totals(players(game), es));
  const g = await prisma.scoreGame.update({ where: { id: game.id }, data: { entries: es as any, ...(ended ? { endedAt: new Date() } : {}) } });
  res.json(view(g, req.userId!, false));
});

// PUT /scores/:gameId/entries/:entryId { points } — corriger une manche ; DELETE — l'annuler (marqueur)
router.put('/scores/:gameId/entries/:entryId', async (req: AuthRequest, res) => {
  const ctx = await loadGame(req, res); if (!ctx) return;
  const { game } = ctx;
  if (!requireScorer(req, res, game)) return;
  const points = parsePoints(req.body?.points, players(game));
  if (!points) { res.status(400).json({ error: 'Indique des points' }); return; }
  const es = entries(game).map(e => (e.id === req.params.entryId ? { ...e, points } : e));
  const g = await prisma.scoreGame.update({ where: { id: game.id }, data: { entries: es as any } });
  res.json(view(g, req.userId!, false));
});
router.delete('/scores/:gameId/entries/:entryId', async (req: AuthRequest, res) => {
  const ctx = await loadGame(req, res); if (!ctx) return;
  const { game } = ctx;
  if (!requireScorer(req, res, game)) return;
  const es = entries(game).filter(e => e.id !== req.params.entryId);
  // Annuler la manche qui avait atteint l'objectif rouvre la partie
  const reopen = game.endedAt && game.mode === 'rounds' && !targetReached(game.target, totals(players(game), es));
  const g = await prisma.scoreGame.update({ where: { id: game.id }, data: { entries: es as any, ...(reopen ? { endedAt: null } : {}) } });
  res.json(view(g, req.userId!, false));
});

// POST /scores/:gameId/end { ended } — terminer la partie à la main (ou la reprendre) (marqueur)
router.post('/scores/:gameId/end', async (req: AuthRequest, res) => {
  const ctx = await loadGame(req, res); if (!ctx) return;
  if (!requireScorer(req, res, ctx.game)) return;
  const g = await prisma.scoreGame.update({ where: { id: ctx.game.id }, data: { endedAt: req.body?.ended === false ? null : new Date() } });
  res.json(view(g, req.userId!, false));
});

// POST /scores/:gameId/replay — rejouer : nouvelle partie, mêmes réglages et joueurs, scores à zéro (marqueur)
router.post('/scores/:gameId/replay', async (req: AuthRequest, res) => {
  const ctx = await loadGame(req, res); if (!ctx) return;
  const { game } = ctx;
  if (!requireScorer(req, res, game)) return;
  if ((await prisma.scoreGame.count({ where: { planId: game.planId } })) >= MAX_GAMES) { res.status(400).json({ error: `${MAX_GAMES} parties au plus par événement` }); return; }
  const g = await prisma.scoreGame.create({ data: {
    planId: game.planId, name: game.name, mode: game.mode, direction: game.direction, target: game.target,
    players: players(game) as any, scorerId: req.userId!, createdById: req.userId!,
  } });
  res.json(view(g, req.userId!, false));
});

// PUT /scores/:gameId/scorer { userId } — confier la saisie à un autre participant (marqueur ou organisation)
router.put('/scores/:gameId/scorer', async (req: AuthRequest, res) => {
  const ctx = await loadGame(req, res); if (!ctx) return;
  const { game, plan } = ctx;
  if (game.scorerId !== req.userId && !(await canManageScores(req.userId!, plan))) { res.status(403).json({ error: 'Réservé au marqueur ou à l’organisation' }); return; }
  const userId = typeof req.body?.userId === 'string' ? req.body.userId : '';
  if (!(await accountParticipants(game.planId)).has(userId)) { res.status(400).json({ error: 'Choisis un participant de l’événement' }); return; }
  const g = await prisma.scoreGame.update({ where: { id: game.id }, data: { scorerId: userId } });
  res.json(view(g, req.userId!, false));
});

// DELETE /scores/:gameId — supprimer la partie (marqueur ou organisation)
router.delete('/scores/:gameId', async (req: AuthRequest, res) => {
  const ctx = await loadGame(req, res); if (!ctx) return;
  const { game, plan } = ctx;
  if (game.scorerId !== req.userId && !(await canManageScores(req.userId!, plan))) { res.status(403).json({ error: 'Réservé au marqueur ou à l’organisation' }); return; }
  await prisma.scoreGame.delete({ where: { id: game.id } });
  res.json({ ok: true });
});

export default router;
