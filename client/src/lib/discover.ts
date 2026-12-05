import { t, intlLocale } from '../i18n';
import { FR_DEPARTMENT_NAMES, FR_REGION_NAMES } from './france';

// « Découvrir » : événements publics et idées de sorties (serveur : lib/discover/, GET /api/discover)
// Régions = cantons des sources (publication d'un Plan, panneau admin ; `la` = Vaud) ; la page Découvrir cherche par lieu et
// rayon, dans toute la Suisse et en France : France voisine (Ain `f01`, Haute-Savoie `f74`) depuis le 2026-11-01, toute la France
// métropolitaine depuis le 2026-12-01 (départements `f` + numéro, codes « 75 », « 2A » ; régions administratives « R53 »)
const SWISS_REGIONS = ['ge', 'la', 'vs', 'fr', 'ne', 'ju', 'be', 'so', 'bs', 'bl', 'ag', 'lu', 'zg', 'sz', 'ur', 'ow', 'nw', 'zh', 'sh',
  'tg', 'sg', 'ar', 'ai', 'gl', 'gr', 'ti'] as const;
export type DiscoverRegion = typeof SWISS_REGIONS[number] | `f${string}`;
export const REGIONS: readonly DiscoverRegion[] = [...SWISS_REGIONS, ...Object.keys(FR_DEPARTMENT_NAMES).map(c => `f${c}` as DiscoverRegion)];

export interface DiscoverEvent {
  id: string; title: string; place: string | null; city: string | null; category: string; family: boolean;
  /** Rue, NPA et ville du lieu, si la source la donne (2026-11-17) */
  address?: string | null;
  priceText: string | null; status: string; startAt: string; endAt: string | null; multiDay: boolean; dateLabel: string | null;
  /** Heure de début inconnue (2026-12-05) : seule la date compte, pas d'heure affichée */
  noTime?: boolean;
  /** Séances à plusieurs dates dont on ne connaît que la première et la dernière (Eventfrog, hors expositions et festivals) */
  sessions?: boolean;
  url: string | null; sourceId: string;
  // Annonce publiée depuis un Plan : inscription par son lien d'invitation (/invitation?token=…)
  signupPath?: string;
  // Distance depuis le lieu choisi (km), absente si l'événement n'a pas de position
  distanceKm?: number | null;
  // Position (carte), absente si inconnue
  lat?: number; lon?: number;
  // Image (Eventfrog) : copie gardée sur le serveur, crédit à afficher avec elle
  imageKey?: string | null;
  imageCredit?: string | null;
  // Auteur de la donnée, exigé par la licence (DATAtourisme : office de tourisme et date de mise à jour)
  credit?: string | null;
  // Titres du même événement chez d'autres sources (doublons retirés) : pris en compte par la recherche
  aliases?: string[];
}
export interface DiscoverPlace { id: string; name: string; kind: string; city: string | null; address?: string | null; cuisine?: string | null; website: string; family: boolean; sourceId: string; distanceKm?: number | null; lat?: number; lon?: number }
export interface DiscoverSourceInfo { id: string; name: string; type: string; attribution: string | null; license: string | null; licenseUrl: string | null }
export interface DiscoverData {
  region: DiscoverRegion; events: DiscoverEvent[]; places: DiscoverPlace[]; sources: DiscoverSourceInfo[];
  /** France : les idées de sorties d'un département regardé pour la première fois sont en train d'être chargées (2026-12-01) */
  ideasLoading?: boolean;
}

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:3001/api') as string;
export const discoverImageUrl = (key: string) => `${API_BASE}/discover/img/${key}.jpg`;
// Grande version, pour l'ouvrir en grand (fabriquée par le serveur au premier appel)
export const discoverLargeImageUrl = (key: string) => `${API_BASE}/discover/img/${key}-l.jpg`;

export const IDEAS = 'ideas';
// Catégories rangées en groupes (pas de défilement horizontal)
export const CATEGORY_GROUPS: [string, string[]][] = [
  ['sortir', ['soiree', 'concert', 'danse', 'bar']],
  ['spectacles', ['theatre', 'scene', 'festival']],
  ['culture', ['expo', 'atelier', 'animation']],
  ['activites', [IDEAS, 'jeux', 'sport', 'famille']],
];
// Idées de sorties : types de lieux rangés en groupes de tuiles (le premier qui contient le type l'emporte)
// Plein air et hiver (2026-11-14) : l'hiver passe en tête de novembre à mars, le plein air d'avril à octobre
const WINTER = [10, 11, 0, 1, 2].includes(new Date().getMonth());
// Refait le 2026-11-17 (demande de l'utilisateur : « il y a beaucoup de choses et on s'y perd ») : 5 groupes rangés par envie au lieu
// de 9 ; « En famille » devient un filtre rapide (QUICK_FILTERS). Dans « Sport et nature », la neige passe en tête l'hiver.
const SNOW = ['ski', 'luge', 'raquettes', 'ski_fond'];
const NATURE = ['randonnee', 'velo', 'nature', 'vue', 'excursion', 'plage', 'grillade', 'parc_ville'];
const SPORT = ['piscine', 'escalade', 'patinoire', 'golf', 'equitation', 'bateau', 'sport'];
export const KIND_GROUPS: [string, string[]][] = [
  ['sortir', ['restaurant', 'bar', 'discotheque', 'cave']],
  ['sport', WINTER ? [...SNOW, ...NATURE, ...SPORT] : [...NATURE, ...SPORT, ...SNOW]],
  ['jeux', ['escape', 'laser', 'bowling', 'karting', 'defi', 'arcade', 'minigolf', 'trampoline', 'accrobranche', 'parc', 'jeux_enfants']],
  ['culture', ['musee', 'patrimoine', 'cinema', 'theatre', 'chateau', 'jardin', 'galerie', 'poterie', 'bibliotheque']],
  ['detente', ['bains', 'loisirs', 'animaux']],
];

// Filtres rapides des idées de sorties (2026-11-17), déduits du type de lieu (et du drapeau « famille » de chaque lieu)
export const QUICK_FILTERS = ['family', 'indoor', 'outdoor', 'evening'] as const;
export type QuickFilter = typeof QUICK_FILTERS[number];
export const QUICK_EMOJI: Record<QuickFilter, string> = { family: '👨‍👩‍👧', indoor: '☔', outdoor: '🌳', evening: '🌙' };
const INDOOR_KINDS = new Set(['escape', 'laser', 'bowling', 'trampoline', 'arcade', 'parc', 'escalade', 'piscine', 'musee', 'cinema', 'theatre',
  'bibliotheque', 'galerie', 'poterie', 'bains', 'restaurant', 'bar', 'discotheque', 'cave']);
const OUTDOOR_KINDS = new Set([...SNOW, ...NATURE, 'golf', 'equitation', 'bateau', 'minigolf', 'accrobranche', 'jeux_enfants', 'loisirs', 'animaux', 'jardin', 'chateau', 'karting']);
const EVENING_KINDS = new Set(['restaurant', 'bar', 'discotheque', 'cinema', 'theatre', 'bowling', 'laser', 'escape', 'karting', 'arcade', 'bains']);
export function matchesQuick(p: { kind: string; family: boolean }, f: QuickFilter | null): boolean {
  if (!f) return true;
  if (f === 'family') return p.family;
  if (f === 'indoor') return INDOOR_KINDS.has(p.kind);
  if (f === 'outdoor') return OUTDOOR_KINDS.has(p.kind);
  return EVENING_KINDS.has(p.kind);
}
export const KIND_ORDER = KIND_GROUPS.flatMap(([, kinds]) => kinds);
export const KIND_EMOJI: Record<string, string> = {
  escape: '🔐', laser: '🔫', bowling: '🎳', karting: '🏎️', defi: '🎯', arcade: '🕹️', minigolf: '⛳',
  piscine: '🏊', escalade: '🧗', patinoire: '⛸️', golf: '🏌️', equitation: '🐴', bateau: '🛶', sport: '🏅',
  bains: '♨️', cave: '🍷', loisirs: '🎢', parc: '🧸', trampoline: '🤸', animaux: '🦁',
  musee: '🏛️', bibliotheque: '📚', chateau: '🏰', jardin: '🌿', galerie: '🖼️', poterie: '🏺',
  cinema: '🎬', theatre: '🎭', grillade: '🔥', plage: '🏖️', vue: '🏔️', parc_ville: '🌳', jeux_enfants: '🛝', accrobranche: '🌲', luge: '🛷', ski: '⛷️', bar: '🍸', discotheque: '🪩', restaurant: '🍽️',
  nature: '🏞️', patrimoine: '⛪', excursion: '🚠', randonnee: '🥾', raquettes: '❄️', velo: '🚲', ski_fond: '🎿',
};

// Restaurants par spécialité (2026-11-17) : ordre des pastilles et emoji (clés = CUISINES du serveur)
export const CUISINE_EMOJI: Record<string, string> = {
  suisse: '🧀', francais: '🥐', italien: '🍕', mediterraneen: '🫒', japonais: '🍣', chinois: '🥢', asiatique: '🍜', indien: '🍛', orient: '🥙',
  africain: '🍲', latino: '🌮', grill: '🥩', burger: '🍔', poisson: '🐟', vegetarien: '🌱', autre: '🍽️',
};
export const cuisineLabel = (c: string) => t(`discover.cuisines.${c}` as any);

export const catLabel = (c: string) => t(`discover.cats.${c}` as any);
export const kindLabel = (k: string) => t(`discover.kinds.${k}` as any);
// Département français sans traduction propre : son nom officiel (les noms traduits de l'Ain et de la Haute-Savoie restent)
export const regionLabel = (r: string) => {
  const dept = /^f(\w+)$/.exec(r)?.[1];
  if (dept && r !== 'f01' && r !== 'f74' && FR_DEPARTMENT_NAMES[dept]) return FR_DEPARTMENT_NAMES[dept];
  return t(`discover.regions.${r}` as any);
};

// Recherche sans accents ni majuscules
export const norm = (s: unknown) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Nom du site où mène un lien (organisateur, agenda, billetterie…)
export function host(u: string): string {
  try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; }
}

// Jour (heure suisse) d'une date, au format AAAA-MM-JJ
export const dayKey = (d: Date | string) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Zurich', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(d));

// Pastilles « Quand » : aujourd'hui, demain, puis les 5 jours suivants, et « Plus tard »
export function dayChips(now = new Date()): { key: string; label: string }[] {
  const out = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(now.getTime() + i * 864e5);
    const label = i === 0 ? t('discover.today') : i === 1 ? t('discover.tomorrow')
      : new Intl.DateTimeFormat(intlLocale(), { weekday: 'short', day: 'numeric', timeZone: 'Europe/Zurich' }).format(d);
    out.push({ key: dayKey(d), label });
  }
  return out;
}

export const timeLabel = (iso: string) => new Intl.DateTimeFormat(intlLocale(), { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Zurich' }).format(new Date(iso));
export const dayTitle = (key: string) => new Intl.DateTimeFormat(intlLocale(), { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(key + 'T12:00:00Z'));
export const shortDate = (iso: string) => new Intl.DateTimeFormat(intlLocale(), { day: 'numeric', month: 'short', timeZone: 'Europe/Zurich' }).format(new Date(iso));

const REGION_KEY = 'evly_discover_region';
export function savedRegion(): DiscoverRegion {
  try { const r = localStorage.getItem(REGION_KEY); if (r && (REGIONS as readonly string[]).includes(r)) return r as DiscoverRegion; } catch { /* stockage indisponible */ }
  return 'ge';
}

// Lieu et rayon de Découvrir (2026-10-25). « Autour de moi » : la position est redemandée à chaque ouverture, jamais
// gardée sur l'appareil ; une ville choisie est mémorisée avec ses coordonnées (`evly_discover_place`).
export const RADII = [10, 25, 50] as const;
export type Radius = typeof RADII[number];
// `canton` (code ISO, « VD ») : tout le canton, sans rayon ni distance
export interface Spot { name: string; lat: number; lon: number; canton?: string }
// Cantons : libellé « Vaud (canton) » d'après les noms de région (`la` = Vaud)
// Départements français : code en chiffres (« 74 »), région `f74`
export const isDepartment = (code: string) => /^\d/.test(code);
export const cantonRegion = (code: string) => (code === 'VD' ? 'la' : isDepartment(code) ? `f${code}` : code.toLowerCase());
// Région administrative française (« R53 » = Bretagne)
export const isFrRegion = (code: string) => /^R\d{2}$/.test(code);
export const cantonLabel = (code: string) => isFrRegion(code)
  ? t('discover.place.frRegionLabel', { name: FR_REGION_NAMES[code] ?? code })
  : t(isDepartment(code) ? 'discover.place.departmentLabel' : 'discover.place.cantonLabel', { name: regionLabel(cantonRegion(code)) });
export const ROMANDIE_CANTONS = ['GE', 'VD', 'VS', 'FR', 'NE', 'JU'];
// France voisine : départements et villes proches de Genève (communes de geo.api.gouv.fr)
export const NEARBY_DEPARTMENTS = ['01', '74'];
export const FRANCE_CITIES: Spot[] = [
  { name: 'Annemasse', lat: 46.1934, lon: 6.2342 }, { name: 'Saint-Julien-en-Genevois', lat: 46.1442, lon: 6.0819 },
  { name: 'Gex', lat: 46.3333, lon: 6.0578 }, { name: 'Thonon-les-Bains', lat: 46.3705, lon: 6.4797 },
  { name: 'Annecy', lat: 45.8992, lon: 6.1294 }, { name: 'Chamonix-Mont-Blanc', lat: 45.9237, lon: 6.8694 },
];
// Grandes villes de France (toute la France métropolitaine, 2026-12-01)
export const FRANCE_BIG_CITIES: Spot[] = [
  { name: 'Paris', lat: 48.8589, lon: 2.347 }, { name: 'Lyon', lat: 45.758, lon: 4.8351 }, { name: 'Marseille', lat: 43.2803, lon: 5.3806 },
  { name: 'Toulouse', lat: 43.6007, lon: 1.4328 }, { name: 'Nice', lat: 43.7032, lon: 7.2528 }, { name: 'Nantes', lat: 47.2382, lon: -1.5603 },
  { name: 'Strasbourg', lat: 48.5691, lon: 7.7621 }, { name: 'Montpellier', lat: 43.61, lon: 3.8742 }, { name: 'Bordeaux', lat: 44.8624, lon: -0.5848 },
  { name: 'Lille', lat: 50.6311, lon: 3.0468 }, { name: 'Rennes', lat: 48.1159, lon: -1.6884 }, { name: 'Grenoble', lat: 45.1842, lon: 5.7155 },
  { name: 'Dijon', lat: 47.3319, lon: 5.0322 }, { name: 'Besançon', lat: 47.2602, lon: 6.0123 }, { name: 'Mulhouse', lat: 47.7526, lon: 7.3255 },
];
export interface SpotChoice { spot: Spot | null; here: boolean; radius: Radius }
// Raccourcis : grandes villes de toute la Suisse (noms et coordonnées du répertoire de swisstopo)
export const BIG_CITIES: Spot[] = [
  { name: 'Genève', lat: 46.2044, lon: 6.1432 }, { name: 'Lausanne', lat: 46.5197, lon: 6.6323 },
  { name: 'Nyon', lat: 46.3833, lon: 6.2398 }, { name: 'Montreux', lat: 46.4312, lon: 6.9107 },
  { name: 'Fribourg', lat: 46.8065, lon: 7.1620 }, { name: 'Neuchâtel', lat: 46.9900, lon: 6.9293 },
  { name: 'Sion', lat: 46.2331, lon: 7.3606 }, { name: 'Bern', lat: 46.9488, lon: 7.4276 },
  { name: 'Biel/Bienne', lat: 47.1353, lon: 7.2490 }, { name: 'Basel', lat: 47.5566, lon: 7.5907 },
  { name: 'Zürich', lat: 47.3799, lon: 8.5313 }, { name: 'Winterthur', lat: 47.5010, lon: 8.7550 },
  { name: 'Luzern', lat: 47.0504, lon: 8.3012 }, { name: 'Zug', lat: 47.1574, lon: 8.5218 },
  { name: 'St. Gallen', lat: 47.4245, lon: 9.3724 }, { name: 'Chur', lat: 46.8398, lon: 9.5540 },
  { name: 'Lugano', lat: 46.0315, lon: 8.9877 }, { name: 'Locarno', lat: 46.1715, lon: 8.8286 },
];
const REGION_CITY: Partial<Record<DiscoverRegion, string>> = { ge: 'Genève', la: 'Lausanne', vs: 'Sion', fr: 'Fribourg', ne: 'Neuchâtel' };
const PLACE_KEY = 'evly_discover_place';
const RECENT_KEY = 'evly_discover_recent';
const isSpot = (x: any): x is Spot => x && typeof x.name === 'string' && Number.isFinite(x.lat) && Number.isFinite(x.lon);

export function savedSpot(): SpotChoice {
  try {
    const raw = JSON.parse(localStorage.getItem(PLACE_KEY) ?? 'null');
    const radius = (RADII as readonly number[]).includes(raw?.radius) ? raw.radius as Radius : 25;
    if (raw?.here) return { spot: null, here: true, radius };
    if (isSpot(raw?.spot)) return { spot: raw.spot, here: false, radius };
  } catch { /* stockage indisponible */ }
  // Avant le 2026-10-25 : la région choisie devient sa ville principale
  const city = BIG_CITIES.find(c => c.name === REGION_CITY[savedRegion()]) ?? BIG_CITIES[0];
  return { spot: city, here: false, radius: 25 };
}
export function saveSpot(c: SpotChoice) {
  try {
    localStorage.setItem(PLACE_KEY, JSON.stringify(c.here ? { here: true, radius: c.radius } : { spot: c.spot, radius: c.radius }));
    if (!c.here && c.spot) {
      const list = [c.spot, ...recentSpots().filter(s => s.name !== c.spot!.name)].slice(0, 4);
      localStorage.setItem(RECENT_KEY, JSON.stringify(list));
    }
  } catch { /* stockage indisponible */ }
}
export function recentSpots(): Spot[] {
  try { const l = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]'); return Array.isArray(l) ? l.filter(isSpot) : []; } catch { return []; }
}
// Moins de 1 km : en mètres, par centaines
export const kmLabel = (d: number | null | undefined) => d == null ? null : d < 0.1 ? '< 100 m' : d < 1 ? `${Math.round(d * 10) * 100} m` : `${Math.round(d)} km`;
export function saveRegion(r: DiscoverRegion) {
  try { localStorage.setItem(REGION_KEY, r); } catch { /* stockage indisponible */ }
}
