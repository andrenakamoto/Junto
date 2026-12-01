import prisma from '../prisma';
import { syncSource } from './sync';
import { FR_DEPARTMENTS, FR_REGIONS } from './france';
import { frenchDepartmentsAround, isFrenchCode } from './geo';
import { CANTONS, Region } from './model';

// Idées de sorties de toute la France, chargées à la demande (étape 2, 2026-12-01) : charger d'avance les 96 départements ferait des
// centaines de milliers de lieux et des heures de requêtes sur les serveurs publics d'OpenStreetMap. La première fois que quelqu'un
// regarde un coin de France (lieu et rayon, département ou région), le serveur crée la source OpenStreetMap de chaque département
// touché et la charge en arrière-plan, un département à la fois ; elle est ensuite rafraîchie une fois par mois (sync.ts,
// `config.onDemand`). En attendant, la réponse de Découvrir porte `ideasLoading: true` (« Les idées de sorties arrivent… »).

const ODBL = { license: 'ODbL', licenseUrl: 'https://www.openstreetmap.org/copyright', attribution: '© les contributeurs d’OpenStreetMap' };
const queue: string[] = [];
let running = false;

// Départements concernés par une recherche de Découvrir
export function departmentsFor(q: { canton?: string | null; point?: { lat: number; lon: number; radius: number } | null }): string[] {
  if (q.canton) {
    if (/^R\d{2}$/.test(q.canton)) return FR_REGIONS[q.canton.slice(1)]?.departments ?? [];
    return isFrenchCode(q.canton) ? [q.canton] : [];
  }
  return q.point ? frenchDepartmentsAround(q.point, q.point.radius) : [];
}

// Crée au besoin les sources des départements et lance leur chargement ; vrai si l'un d'eux n'est pas encore chargé
export async function ensureFrenchIdeas(codes: string[]): Promise<boolean> {
  const wanted = codes.filter(c => FR_DEPARTMENTS[c]).slice(0, 12);
  if (!wanted.length) return false;
  const keys = wanted.map(c => `osm-f${c}`);
  const existing = await prisma.discoverSource.findMany({ where: { key: { in: keys } }, select: { key: true, lastSyncAt: true, status: true } });
  const known = new Map(existing.map(s => [s.key, s]));
  let loading = false;
  for (const code of wanted) {
    const key = `osm-f${code}`;
    const region = `f${code}` as Region;
    const s = known.get(key);
    if (!s) {
      await prisma.discoverSource.upsert({
        where: { key },
        create: { key, name: `OpenStreetMap – ${CANTONS[region].name}`, type: 'osm', region, status: 'active', autoPublish: true,
          config: { area: CANTONS[region].iso, onDemand: true }, ...ODBL },
        update: {},
      });
    } else if (s.status !== 'active' || s.lastSyncAt) continue;
    loading = true;
    if (!queue.includes(key)) queue.push(key);
  }
  if (loading) void work();
  return loading;
}

// Un département à la fois, 20 s entre deux (ménager Overpass, service public partagé)
async function work() {
  if (running) return;
  running = true;
  try {
    while (queue.length) {
      const key = queue.shift()!;
      const source = await prisma.discoverSource.findUnique({ where: { key } });
      if (!source || source.status !== 'active' || source.lastSyncAt) continue;
      const r = await syncSource(source);
      console.log(`[discover à la demande] ${key} :`, 'error' in r ? r.error : `${r.count} lieux`);
      if (queue.length) await new Promise(res => setTimeout(res, 20_000));
    }
  } finally { running = false; }
}
