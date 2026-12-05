import { FR_DEPARTMENTS } from './france';
// « Découvrir » : événements publics et idées de sorties de Suisse romande (2026-10-23). Les données viennent de
// sources (DiscoverSource) : agendas ouverts (OpenAgenda), OpenStreetMap, flux iCal autorisés, saisie manuelle dans
// le panneau admin. Les sources « pending » (partenaires en attente d'accord) ne sont jamais synchronisées.

// Régions des sources = cantons (synchronisation, anciennes apps ; `la` = Vaud, nom historique) ; Découvrir cherche par lieu et
// rayon depuis le 2026-10-25, dans toute la Suisse
// France : départements, codes `f` + numéro (`f74` = Haute-Savoie), code « canton » = le numéro (« 74 ») ; France voisine (Ain,
// Haute-Savoie) depuis le 2026-11-01, toute la France métropolitaine depuis le 2026-12-01 (france.ts, généré)
export const SWISS_REGIONS = ['ge', 'la', 'vs', 'fr', 'ne', 'ju', 'be', 'so', 'bs', 'bl', 'ag', 'lu', 'zg', 'sz', 'ur', 'ow', 'nw', 'zh', 'sh',
  'tg', 'sg', 'ar', 'ai', 'gl', 'gr', 'ti'] as const;
export type Region = typeof SWISS_REGIONS[number] | `f${string}`;
export const FRENCH_REGIONS: Region[] = Object.keys(FR_DEPARTMENTS).map(c => `f${c}` as Region);
export const REGIONS: readonly Region[] = [...SWISS_REGIONS, ...FRENCH_REGIONS];
// Départements avec une source OpenStreetMap (idées de sorties) : seulement la France voisine pour l'instant
export const OSM_FRENCH_REGIONS: Region[] = ['f01', 'f74'];
// Nom français et code ISO de chaque canton / département (sources OpenStreetMap)
export const CANTONS: Record<Region, { name: string; iso: string }> = {
  ge: { name: 'canton de Genève', iso: 'CH-GE' }, la: { name: 'canton de Vaud', iso: 'CH-VD' }, vs: { name: 'Valais', iso: 'CH-VS' },
  fr: { name: 'canton de Fribourg', iso: 'CH-FR' }, ne: { name: 'canton de Neuchâtel', iso: 'CH-NE' }, ju: { name: 'canton du Jura', iso: 'CH-JU' },
  be: { name: 'canton de Berne', iso: 'CH-BE' }, so: { name: 'canton de Soleure', iso: 'CH-SO' }, bs: { name: 'Bâle-Ville', iso: 'CH-BS' },
  bl: { name: 'Bâle-Campagne', iso: 'CH-BL' }, ag: { name: 'Argovie', iso: 'CH-AG' }, lu: { name: 'canton de Lucerne', iso: 'CH-LU' },
  zg: { name: 'canton de Zoug', iso: 'CH-ZG' }, sz: { name: 'canton de Schwytz', iso: 'CH-SZ' }, ur: { name: 'Uri', iso: 'CH-UR' },
  ow: { name: 'Obwald', iso: 'CH-OW' }, nw: { name: 'Nidwald', iso: 'CH-NW' }, zh: { name: 'canton de Zurich', iso: 'CH-ZH' },
  sh: { name: 'canton de Schaffhouse', iso: 'CH-SH' }, tg: { name: 'Thurgovie', iso: 'CH-TG' }, sg: { name: 'canton de Saint-Gall', iso: 'CH-SG' },
  ar: { name: 'Appenzell Rhodes-Extérieures', iso: 'CH-AR' }, ai: { name: 'Appenzell Rhodes-Intérieures', iso: 'CH-AI' },
  gl: { name: 'canton de Glaris', iso: 'CH-GL' }, gr: { name: 'Grisons', iso: 'CH-GR' }, ti: { name: 'Tessin', iso: 'CH-TI' },
  ...Object.fromEntries(Object.entries(FR_DEPARTMENTS).map(([code, d]) => [`f${code}`, { name: `${d.name} (France)`, iso: `FR-${code}` }])),
};
// Région française (département) : position cherchée parmi les communes françaises, pas les localités suisses
export const isFrenchRegion = (r: string | null | undefined) => !!r && /^f\d/.test(r);
export const isRegion = (v: unknown): v is Region => typeof v === 'string' && (REGIONS as readonly string[]).includes(v);

// Catégories d'événements (libellés côté client, dans les 4 langues)
export const CATEGORIES = ['soiree', 'concert', 'danse', 'bar', 'theatre', 'scene', 'festival', 'expo', 'atelier', 'animation', 'jeux', 'sport', 'famille'] as const;
export type Category = typeof CATEGORIES[number];
export const isCategory = (v: unknown): v is Category => typeof v === 'string' && (CATEGORIES as readonly string[]).includes(v);

// Types de lieux (idées de sorties)
export const PLACE_KINDS = [
  'escape', 'laser', 'bowling', 'trampoline', 'escalade', 'karting', 'minigolf', 'patinoire', 'piscine', 'arcade', 'parc', 'sport', 'animaux', 'musee',
  // depuis le 2026-10-24
  'defi', 'loisirs', 'bains', 'cave', 'bateau', 'equitation', 'golf', 'chateau', 'jardin', 'galerie', 'poterie', 'bibliotheque',
  // depuis le 2026-11-14 (clients v=4) : plein air, hiver, cinéma, théâtre
  'cinema', 'theatre', 'grillade', 'plage', 'vue', 'parc_ville', 'jeux_enfants', 'accrobranche', 'luge', 'ski',
  'bar', 'discotheque',
  // Suisse Tourisme (2026-11-14)
  'nature', 'patrimoine', 'excursion', 'randonnee', 'raquettes', 'velo', 'ski_fond',
  // Restaurants par spécialité (2026-11-17, clients v=5)
  'restaurant',
] as const;
// Types connus des clients v=4 (site et apps 1.0.54 à 1.0.57)
export const PLACE_KINDS_V4: readonly string[] = PLACE_KINDS.slice(0, PLACE_KINDS.indexOf('restaurant'));

// Spécialités des restaurants (OpenStreetMap `cuisine`, `diet:*`), regroupées pour les filtrer dans l'app
export const CUISINES = ['suisse', 'francais', 'italien', 'mediterraneen', 'japonais', 'chinois', 'asiatique', 'indien', 'orient', 'africain',
  'latino', 'grill', 'burger', 'poisson', 'vegetarien', 'autre'] as const;
export type Cuisine = typeof CUISINES[number];
const CUISINE_OF: Record<string, Cuisine> = {
  swiss: 'suisse', regional: 'suisse', fondue: 'suisse', raclette: 'suisse', alpine: 'suisse', austrian: 'suisse', german: 'suisse',
  french: 'francais', crepe: 'francais', savoyard: 'francais', brasserie: 'francais',
  italian: 'italien', pizza: 'italien', pasta: 'italien', italian_pizza: 'italien',
  greek: 'mediterraneen', mediterranean: 'mediterraneen', spanish: 'mediterraneen', portuguese: 'mediterraneen', tapas: 'mediterraneen',
  japanese: 'japonais', sushi: 'japonais', ramen: 'japonais',
  chinese: 'chinois', dim_sum: 'chinois', cantonese: 'chinois', sichuan: 'chinois',
  thai: 'asiatique', vietnamese: 'asiatique', asian: 'asiatique', korean: 'asiatique', indonesian: 'asiatique', malaysian: 'asiatique', tibetan: 'asiatique', filipino: 'asiatique',
  indian: 'indien', nepalese: 'indien', pakistani: 'indien', sri_lankan: 'indien', bangladeshi: 'indien',
  lebanese: 'orient', turkish: 'orient', kebab: 'orient', middle_eastern: 'orient', syrian: 'orient', persian: 'orient', iranian: 'orient', arab: 'orient', falafel: 'orient', kurdish: 'orient', afghan: 'orient',
  african: 'africain', ethiopian: 'africain', eritrean: 'africain', moroccan: 'africain', tunisian: 'africain', senegalese: 'africain', maghreb: 'africain',
  mexican: 'latino', tex_mex: 'latino', 'tex-mex': 'latino', peruvian: 'latino', brazilian: 'latino', argentinian: 'latino', latin_american: 'latino', colombian: 'latino',
  steak_house: 'grill', grill: 'grill', barbecue: 'grill', bbq: 'grill',
  burger: 'burger', american: 'burger',
  seafood: 'poisson', fish: 'poisson', fish_and_chips: 'poisson',
  vegetarian: 'vegetarien', vegan: 'vegetarien',
};
export function cuisineOf(t: Record<string, string>): Cuisine {
  if (t['diet:vegan'] === 'only' || t['diet:vegetarian'] === 'only') return 'vegetarien';
  for (const raw of (t.cuisine ?? '').toLowerCase().split(/[;,]/)) {
    const c = CUISINE_OF[raw.trim().replace(/\s+/g, '_')];
    if (c) return c;
  }
  return 'autre';
}
// Types connus des clients v=2 / v=3 (site et apps jusqu'à la 1.0.53) : ils affichent la clé brute pour les suivants
export const PLACE_KINDS_V3: readonly string[] = PLACE_KINDS.slice(0, PLACE_KINDS.indexOf('cinema'));
export type PlaceKind = typeof PLACE_KINDS[number];
export const isPlaceKind = (v: unknown): v is PlaceKind => typeof v === 'string' && (PLACE_KINDS as readonly string[]).includes(v);
// Lieux adaptés aux familles par défaut
export const FAMILY_KINDS: PlaceKind[] = ['bowling', 'trampoline', 'escalade', 'minigolf', 'patinoire', 'piscine', 'arcade', 'parc', 'animaux', 'musee', 'laser',
  'loisirs', 'bateau', 'equitation', 'chateau', 'jardin', 'bibliotheque',
  'cinema', 'grillade', 'plage', 'vue', 'parc_ville', 'jeux_enfants', 'accrobranche', 'luge', 'ski', 'nature', 'excursion'];
// Idées de plein air : souvent sans site web (place de grillade, plage, point de vue…), gardées avec un nom seulement
export const OUTDOOR_KINDS: PlaceKind[] = ['grillade', 'plage', 'vue', 'parc_ville', 'jeux_enfants', 'luge', 'ski'];

export const EVENT_STATUSES = ['scheduled', 'full', 'cancelled', 'postponed'] as const;
export const STATES = ['published', 'pending', 'hidden'] as const;
export type State = typeof STATES[number];
export const isState = (v: unknown): v is State => typeof v === 'string' && (STATES as readonly string[]).includes(v);

// Événement normalisé, tel que renvoyé par un connecteur
export interface NormalizedEvent {
  externalId: string;
  title: string;
  place: string | null;
  city: string | null;
  /** Rue, NPA et ville (si la source la donne) */
  address?: string | null;
  latitude: number | null;
  longitude: number | null;
  category: Category;
  family: boolean;
  priceText: string | null;
  status: typeof EVENT_STATUSES[number];
  startAt: Date;
  endAt: Date | null;
  multiDay: boolean;
  dateLabel: string | null;
  /** Heure de début inconnue (startAt = minuit) */
  noTime?: boolean;
  url: string | null;
  // Connecteurs qui couvrent plusieurs régions et la connaissent (DATAtourisme : le département)
  region?: Region;
  // Auteur de la donnée exigé par la licence (DATAtourisme), affiché sur la carte
  credit?: string | null;
}

export interface NormalizedPlace {
  externalId: string;
  name: string;
  kind: PlaceKind;
  city: string | null;
  address: string | null;
  latitude?: number | null;
  longitude?: number | null;
  website: string;
  family: boolean;
  /** Restaurants : spécialité regroupée */
  cuisine?: string | null;
}

export const TITLE_MAX = 160;
export const TEXT_MAX = 120;

const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);
export const cleanText = (v: unknown, max = TEXT_MAX): string | null => {
  if (typeof v !== 'string') return null;
  const s = v.replace(/\s+/g, ' ').trim();
  return s ? clip(s, max) : null;
};

// Lien http(s) seulement (jamais javascript:, mailto:…)
export function cleanUrl(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  let s = v.trim();
  if (!s) return null;
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s.replace(/^\/+/, '');
  try {
    const u = new URL(s);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.toString() : null;
  } catch {
    return null;
  }
}

// Saisie manuelle (panneau admin) : contrôle des champs, null si invalide
export function parseManualEvent(b: any): { error: string } | { data: Omit<NormalizedEvent, 'externalId'> & { region: Region } } {
  const title = cleanText(b?.title, TITLE_MAX);
  if (!title) return { error: 'Titre requis' };
  if (!isRegion(b?.region)) return { error: 'Région invalide' };
  if (!isCategory(b?.category)) return { error: 'Catégorie invalide' };
  const startAt = new Date(b?.startAt);
  if (isNaN(startAt.getTime())) return { error: 'Date de début invalide' };
  const endAt = b?.endAt ? new Date(b.endAt) : null;
  if (endAt && (isNaN(endAt.getTime()) || endAt < startAt)) return { error: 'Date de fin invalide' };
  const url = b?.url ? cleanUrl(b.url) : null;
  if (b?.url && !url) return { error: 'Lien invalide (il doit commencer par https://)' };
  const status = (EVENT_STATUSES as readonly string[]).includes(b?.status) ? b.status : 'scheduled';
  const multiDay = !!endAt && endAt.getTime() - startAt.getTime() > 26 * 3600e3;
  return {
    data: {
      region: b.region, title, place: cleanText(b?.place), city: cleanText(b?.city, 60), latitude: null, longitude: null,
      category: b.category, family: b?.family === true || b.category === 'famille', priceText: cleanText(b?.priceText, 80),
      status, startAt, endAt, multiDay, dateLabel: multiDay ? cleanText(b?.dateLabel, 60) : null, url,
    },
  };
}

export function parseManualPlace(b: any): { error: string } | { data: Omit<NormalizedPlace, 'externalId'> & { region: Region } } {
  const name = cleanText(b?.name, 100);
  if (!name) return { error: 'Nom requis' };
  if (!isRegion(b?.region)) return { error: 'Région invalide' };
  if (!isPlaceKind(b?.kind)) return { error: 'Type de lieu invalide' };
  const website = cleanUrl(b?.website);
  if (!website) return { error: 'Lien invalide (il doit commencer par https://)' };
  return { data: { region: b.region, name, kind: b.kind, city: cleanText(b?.city, 60), address: cleanText(b?.address, 120), website, family: b?.family === true || FAMILY_KINDS.includes(b.kind) } };
}

// « Poster un événement public » : demande pour être prévenu
export function parseProInterest(b: any): { error: string } | { data: { name: string; company: string | null; email: string; city: string | null; message: string | null } } {
  const name = cleanText(b?.name, 80);
  if (!name) return { error: 'Nom requis' };
  const email = typeof b?.email === 'string' ? b.email.trim().toLowerCase() : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) return { error: 'Adresse email invalide' };
  return { data: { name, company: cleanText(b?.company, 100), email, city: cleanText(b?.city, 60), message: cleanText(b?.message, 500) } };
}

// « Plusieurs dates » (2026-10-27) : Eventfrog ne donne qu'un début et une fin. Pour une exposition ou un festival, c'est
// une période continue ; pour le reste (cours chaque semaine, conférence donnée deux fois, chorale…), ce sont des séances
// dont on ne connaît pas les dates exactes : l'app l'annonce comme tel, renvoie vers la page de l'organisateur et ne le
// range sous aucun jour précis.
export const CONTINUOUS_CATEGORIES: readonly string[] = ['expo', 'festival'];
// Sources dont une ligne « sur plusieurs jours » regroupe des représentations (pièce de théâtre jouée plusieurs soirs…) : Eventfrog,
// et l'agenda de Genève (OpenAgenda) depuis le 2026-10-29, DATAtourisme depuis le 2026-11-01 (marchés hebdomadaires, cours réguliers saisis
// comme une période du 1er janvier au 31 décembre)
const SESSION_SOURCES = ['eventfrog', 'openagenda', 'datatourisme'];
export function isSessionSeries(e: { multiDay: boolean; category: string }, sourceType: string | undefined): boolean {
  return e.multiDay && SESSION_SOURCES.includes(sourceType ?? '') && !CONTINUOUS_CATEGORIES.includes(e.category);
}
