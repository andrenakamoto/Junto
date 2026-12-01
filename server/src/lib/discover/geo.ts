import { readFileSync } from 'fs';
import path from 'path';
import type { Region } from './model';
import { isFrenchRegion } from './model';
import { FR_DEPARTMENTS, FR_REGIONS } from './france';

// Découvrir par lieu et rayon (2026-10-25). Localités suisses : répertoire officiel des localités de swisstopo (données
// ouvertes, « © swisstopo »), réduit à [nom, canton, latitude, longitude] dans assets/localities.json (une ligne par
// localité et par commune, coordonnées moyennes de leurs NPA). Depuis le 2026-11-01, aussi les communes françaises de l'Ain et
// de la Haute-Savoie (geo.api.gouv.fr, Licence Ouverte, « canton » = numéro du département : « 01 », « 74 »). Sert à situer les événements et lieux qui n'ont qu'un nom
// de ville, et à la recherche de lieu de Découvrir. Aucun service extérieur n'est appelé.

export type Locality = { name: string; canton: string; lat: number; lon: number };

// Centres des régions (anciennes apps qui envoient `region`, sources sans coordonnées, rattachement d'une ville ambiguë)
export const REGION_CENTERS: Record<Region, { lat: number; lon: number; name: string }> = {
  ge: { lat: 46.2044, lon: 6.1432, name: 'Genève' },
  la: { lat: 46.5197, lon: 6.6323, name: 'Lausanne' },
  vs: { lat: 46.2331, lon: 7.3606, name: 'Sion' },
  fr: { lat: 46.8065, lon: 7.1620, name: 'Fribourg' },
  ne: { lat: 46.9900, lon: 6.9293, name: 'Neuchâtel' },
  ju: { lat: 47.3648, lon: 7.3305, name: 'Delémont' },
  be: { lat: 46.9488, lon: 7.4276, name: 'Bern' },
  so: { lat: 47.2057, lon: 7.5335, name: 'Solothurn' },
  bs: { lat: 47.5566, lon: 7.5907, name: 'Basel' },
  bl: { lat: 47.4810, lon: 7.7433, name: 'Liestal' },
  ag: { lat: 47.3937, lon: 8.0623, name: 'Aarau' },
  lu: { lat: 47.0504, lon: 8.3012, name: 'Luzern' },
  zg: { lat: 47.1574, lon: 8.5218, name: 'Zug' },
  sz: { lat: 47.0217, lon: 8.6822, name: 'Schwyz' },
  ur: { lat: 46.8874, lon: 8.6462, name: 'Altdorf' },
  ow: { lat: 46.8949, lon: 8.2284, name: 'Sarnen' },
  nw: { lat: 46.9627, lon: 8.3635, name: 'Stans' },
  zh: { lat: 47.3799, lon: 8.5313, name: 'Zürich' },
  sh: { lat: 47.7108, lon: 8.6278, name: 'Schaffhausen' },
  tg: { lat: 47.5503, lon: 8.9114, name: 'Frauenfeld' },
  sg: { lat: 47.4245, lon: 9.3724, name: 'St. Gallen' },
  ar: { lat: 47.3783, lon: 9.2528, name: 'Herisau' },
  ai: { lat: 47.3428, lon: 9.4151, name: 'Appenzell' },
  gl: { lat: 47.0396, lon: 9.0443, name: 'Glarus' },
  gr: { lat: 46.8398, lon: 9.5540, name: 'Chur' },
  ti: { lat: 46.2023, lon: 9.0150, name: 'Bellinzona' },
  // Départements français : leur commune la plus peuplée (france.ts)
  ...Object.fromEntries(Object.entries(FR_DEPARTMENTS).map(([code, d]) => [`f${code}`, d.center])),
};
// Localité française (département) ou suisse (canton) : un canton suisse s'écrit en lettres, un département en chiffres
export const isFrenchCode = (code: string) => /^\d/.test(code);

export const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();

// Toute la France métropolitaine depuis le 2026-12-01 (34 836 communes) : noms normalisés une fois pour toutes, et un index par
// pays pour qu'une source suisse ne trouve jamais une commune française du même nom (et inversement)
type Country = 'CH' | 'FR';
// `big` : commune française de 20 000 habitants ou plus (5e valeur du fichier), proposée avant les petites communes françaises
let cache: { list: (Locality & { n: string; tier: number })[]; byName: Record<Country, Map<string, Locality[]>> } | null = null;
function data() {
  if (cache) return cache;
  const file = path.join(__dirname, '..', '..', '..', 'assets', 'localities.json');
  const raw = JSON.parse(readFileSync(file, 'utf8')) as [string, string, number, number, number?][];
  // Ordre de la recherche : localités suisses et grandes villes françaises d'abord (« Gen » → Genève avant Genas)
  const list = raw.map(([name, canton, lat, lon, big]) => ({ name, canton, lat, lon, n: norm(name), tier: !isFrenchCode(canton) || big ? 0 : 1 }));
  const byName: Record<Country, Map<string, Locality[]>> = { CH: new Map(), FR: new Map() };
  for (const l of list) { const m = byName[isFrenchCode(l.canton) ? 'FR' : 'CH']; m.set(l.n, [...(m.get(l.n) ?? []), l]); }
  cache = { list, byName };
  return cache;
}

export function distanceKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const R = 6371, r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Coordonnées d'une ville d'après son nom ; plusieurs localités du même nom (Carouge GE / VD) : la plus proche du centre
// de la région de la source
export function locateCity(city: string | null | undefined, near?: { lat: number; lon: number }, country: Country = 'CH'): { lat: number; lon: number } | null {
  if (!city) return null;
  const key = norm(city.replace(/\s*\((GE|VD|VS|FR|NE|JU|BE)\)\s*$/i, '').replace(/^\d{4,5}\s+/, ''));
  const found = data().byName[country].get(key);
  if (!found?.length) return null;
  const best = near ? [...found].sort((a, b) => distanceKm(a, near) - distanceKm(b, near))[0] : found[0];
  return { lat: best.lat, lon: best.lon };
}

// Recherche d'une localité (champ « Ville ou village » de Découvrir) : début de nom d'abord, puis contenu
export function searchLocalities(q: string, limit = 8): Locality[] {
  const n = norm(q);
  if (n.length < 2) return [];
  const { list } = data();
  // Nom exact d'abord (« Paris », « Lyon »), puis début de nom, du plus court au plus long, puis contenu
  const starts = list.filter(l => l.n.startsWith(n)).sort((a, b) => a.tier - b.tier || Number(b.n === n) - Number(a.n === n) || a.name.length - b.name.length);
  const contains = n.length >= 3 && starts.length < limit ? list.filter(l => !l.n.startsWith(n) && l.n.includes(n)) : [];
  return [...starts, ...contains].slice(0, limit).map(({ n: _n, tier: _t, ...l }) => l);
}

// Région la plus proche d'un point (éléments sans position, recherche autour d'un point)
// `country` : une source suisse range ses lieux dans un canton, jamais dans un département français (2026-12-01)
export function nearestRegion(p: { lat: number; lon: number }, country?: Country): Region {
  const keys = (Object.keys(REGION_CENTERS) as Region[]).filter(r => !country || isFrenchRegion(r) === (country === 'FR'));
  return keys.sort((a, b) => distanceKm(p, REGION_CENTERS[a]) - distanceKm(p, REGION_CENTERS[b]))[0];
}

// Départements français touchés par un cercle (chargement à la demande des idées de sorties, 2026-12-01) : ceux des communes
// à moins du rayon (+ 5 km) du point
export function frenchDepartmentsAround(p: { lat: number; lon: number }, km: number): string[] {
  const box = boundingBox(p, km + 5);
  const out = new Set<string>();
  for (const l of data().list) {
    if (!isFrenchCode(l.canton) || out.has(l.canton)) continue;
    if (l.lat < box.minLat || l.lat > box.maxLat || l.lon < box.minLon || l.lon > box.maxLon) continue;
    if (distanceKm(p, l) <= km + 5) out.add(l.canton);
  }
  return [...out];
}

// Rectangle englobant un cercle (filtre rapide en base avant le calcul exact de la distance)
export function boundingBox(c: { lat: number; lon: number }, km: number) {
  const dLat = km / 111.32, dLon = km / (111.32 * Math.cos(c.lat * Math.PI / 180));
  return { minLat: c.lat - dLat, maxLat: c.lat + dLat, minLon: c.lon - dLon, maxLon: c.lon + dLon };
}

// Coordonnées manquantes : d'après la ville (événements de GeNEVERsleep, saisie manuelle, lieux sans position)
// Sans ville reconnue : un nom de localité cité dans le lieu ou l'adresse (« Salle communale, Nyon », « … 1260 Nyon »)
export function locateInText(text: string | null | undefined, near?: { lat: number; lon: number }, country: Country = 'CH'): { lat: number; lon: number } | null {
  if (!text) return null;
  const words = ` ${norm(text)} `;
  let best: string | null = null;
  for (const key of data().byName[country].keys()) {
    if (key.length >= 3 && (!best || key.length > best.length) && words.includes(` ${key} `)) best = key;
  }
  return best ? locateCity(best, near, country) : null;
}

// Position complétée, et canton déduit de la position (recherche par canton, 2026-10-26)
export function withCoords<T extends { city?: string | null; place?: string | null; address?: string | null; latitude?: number | null; longitude?: number | null }>(d: T, region: Region): T & { canton: string | null } {
  const country = isFrenchRegion(region) ? 'FR' : 'CH';
  if (d.latitude != null && d.longitude != null) {
    const l = nearestLocality(d.latitude, d.longitude, country);
    // Sans ville : celle de la localité la plus proche (seulement si l'objet a un champ ville vide, jamais pour un événement avec un lieu)
    const city = 'city' in d && !d.city && !d.place && l ? { city: l.name } : {};
    return { ...d, ...city, canton: l?.canton ?? null };
  }
  const near = REGION_CENTERS[region];
  // Un nom trouvé dans le texte n'est retenu que près de la région (« Bar du Port » ≠ une localité nommée Port à 150 km)
  const inText = (s: string | null | undefined) => { const p = locateInText(s, near, country); return p && distanceKm(p, near) <= 80 ? p : null; };
  const pos = locateCity(d.city, near, country) ?? inText(d.address) ?? inText(d.place);
  return pos ? { ...d, latitude: pos.lat, longitude: pos.lon, canton: cantonAt(pos.lat, pos.lon, country) } : { ...d, canton: null };
}

// Canton d'une position : celui de la localité la plus proche (grille de 0,1° pour ne pas tout parcourir), parmi les localités
// suisses pour une source suisse et parmi les communes françaises pour une source française (près de la frontière, un événement
// de Chêne-Bourg ne doit pas finir en Haute-Savoie, ni l'inverse)
const grids: Partial<Record<'CH' | 'FR', Map<string, Locality[]>>> = {};
const cell = (lat: number, lon: number) => `${Math.floor(lat * 10)},${Math.floor(lon * 10)}`;
export function cantonAt(lat: number, lon: number, country: 'CH' | 'FR' = 'CH'): string | null {
  return nearestLocality(lat, lon, country)?.canton ?? null;
}

// Localité la plus proche d'une position (canton, et ville d'un lieu qui n'en a pas : place de grillade, point de vue…)
export function nearestLocality(lat: number, lon: number, country: 'CH' | 'FR' = 'CH'): Locality | null {
  let grid = grids[country];
  if (!grid) {
    grid = grids[country] = new Map();
    for (const l of data().list) {
      if (isFrenchCode(l.canton) !== (country === 'FR')) continue;
      const k = cell(l.lat, l.lon); grid.set(k, [...(grid.get(k) ?? []), l]);
    }
  }
  const [a, b] = [Math.floor(lat * 10), Math.floor(lon * 10)];
  for (const r of [1, 3, 6]) {
    let best: Locality | null = null, bestD = Infinity;
    for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
      for (const l of grid.get(`${a + i},${b + j}`) ?? []) { const dd = (l.lat - lat) ** 2 + ((l.lon - lon) * 0.69) ** 2; if (dd < bestD) { bestD = dd; best = l; } }
    }
    if (best) return best;
  }
  return null;
}

// Noms des départements dans les autres langues, quand ils diffèrent
const DEPARTMENT_NAMES_I18N: Record<string, string[]> = {
  '74': ['Hochsavoyen', 'Alta Savoia'], '73': ['Savoyen', 'Savoia'], '67': ['Unterelsass'], '68': ['Oberelsass'], '2A': ['Corse-du-Sud', 'Südkorsika', 'Corsica del Sud'],
  '2B': ['Oberkorsika', 'Alta Corsica'], '06': ['Seealpen', 'Alpi Marittime'], '04': ['Alpi dell’Alta Provenza'], '05': ['Hautes-Alpes', 'Alte Alpi'],
  '25': ['Doubs'], '39': ['Giura'], '75': ['Parigi'], '13': ['Bocche del Rodano'],
};
// Cantons (codes ISO) et noms cherchés, dans les 4 langues
export const CANTON_NAMES: Record<string, string[]> = {
  GE: ['Genève', 'Genf', 'Ginevra', 'Geneva'], VD: ['Vaud', 'Waadt'], VS: ['Valais', 'Wallis', 'Vallese'], FR: ['Fribourg', 'Freiburg', 'Friburgo'],
  NE: ['Neuchâtel', 'Neuenburg'], JU: ['Jura', 'Giura'], BE: ['Berne', 'Bern', 'Berna'], SO: ['Soleure', 'Solothurn', 'Soletta'],
  BS: ['Bâle-Ville', 'Basel-Stadt', 'Basilea Città'], BL: ['Bâle-Campagne', 'Basel-Landschaft', 'Basilea Campagna'],
  AG: ['Argovie', 'Aargau', 'Argovia'], LU: ['Lucerne', 'Luzern', 'Lucerna'], ZG: ['Zoug', 'Zug', 'Zugo'], SZ: ['Schwytz', 'Schwyz', 'Svitto'],
  UR: ['Uri'], OW: ['Obwald', 'Obwalden', 'Obvaldo'], NW: ['Nidwald', 'Nidwalden', 'Nidvaldo'], ZH: ['Zurich', 'Zürich', 'Zurigo'],
  SH: ['Schaffhouse', 'Schaffhausen', 'Sciaffusa'], TG: ['Thurgovie', 'Thurgau', 'Turgovia'], SG: ['Saint-Gall', 'St. Gallen', 'San Gallo'],
  AR: ['Appenzell Rhodes-Extérieures', 'Appenzell Ausserrhoden', 'Appenzello Esterno', 'Appenzell Outer Rhodes'],
  AI: ['Appenzell Rhodes-Intérieures', 'Appenzell Innerrhoden', 'Appenzello Interno', 'Appenzell Inner Rhodes'],
  GL: ['Glaris', 'Glarus', 'Glarona'], GR: ['Grisons', 'Graubünden', 'Grigioni'], TI: ['Tessin', 'Ticino'],
  // Départements français (France voisine le 2026-11-01, toute la France métropolitaine le 2026-12-01)
  ...Object.fromEntries(Object.entries(FR_DEPARTMENTS).map(([code, d]) => [code, [d.name, ...(DEPARTMENT_NAMES_I18N[code] ?? [])]])),
};
// Régions administratives françaises (2026-12-01) : code « R » + code INSEE (« R53 » = Bretagne), recherche dans tous leurs départements
export const FR_REGION_NAMES_I18N: Record<string, string[]> = {
  '11': ['Île-de-France', 'Paris region'], '44': ['Grand Est', 'Alsace', 'Lorraine', 'Elsass'], '53': ['Bretagne', 'Bretagna', 'Brittany'],
  '93': ['Provence', 'Côte d’Azur', 'PACA', 'Provenza', 'Costa Azzurra', 'French Riviera'], '94': ['Corse', 'Korsika', 'Corsica'],
  '28': ['Normandie', 'Normandia', 'Normandy'], '76': ['Occitanie', 'Okzitanien', 'Occitania'], '75': ['Nouvelle-Aquitaine', 'Neu-Aquitanien', 'Nuova Aquitania'],
  '32': ['Hauts-de-France'], '27': ['Bourgogne', 'Franche-Comté', 'Burgund', 'Borgogna', 'Burgundy'], '24': ['Centre-Val de Loire', 'Loire'],
  '52': ['Pays de la Loire'], '84': ['Auvergne-Rhône-Alpes', 'Auvergne', 'Rhône-Alpes', 'Savoie', 'Alpes'],
};
export const isFrenchRegionCode = (v: string) => /^R\d{2}$/.test(v) && v.slice(1) in FR_REGIONS;
export const regionDepartments = (v: string) => FR_REGIONS[v.slice(1)]?.departments ?? [];
export const isCantonCode = (v: unknown): v is string => typeof v === 'string' && (v in CANTON_NAMES || isFrenchRegionCode(v));

// Régions connues (sans limites officielles) : un centre et un rayon de recherche (10 ou 25 km, ceux de l'app)
export const AREAS: { name: string; keys: string[]; lat: number; lon: number; radius: 10 | 25 }[] = [
  { name: 'La Côte', keys: ['la cote'], lat: 46.4607, lon: 6.3246, radius: 25 },
  { name: 'Riviera', keys: ['riviera', 'vevey montreux'], lat: 46.455, lon: 6.88, radius: 10 },
  { name: 'Lavaux', keys: ['lavaux'], lat: 46.4871, lon: 6.7413, radius: 10 },
  { name: 'Chablais', keys: ['chablais'], lat: 46.29, lon: 6.96, radius: 25 },
  { name: 'Gros-de-Vaud', keys: ['gros de vaud'], lat: 46.641, lon: 6.6348, radius: 10 },
  { name: 'Nord vaudois', keys: ['nord vaudois'], lat: 46.7646, lon: 6.6395, radius: 25 },
  { name: 'Pays-d’Enhaut', keys: ['pays d enhaut'], lat: 46.4576, lon: 7.1423, radius: 10 },
  { name: 'Vallée de Joux', keys: ['vallee de joux'], lat: 46.6064, lon: 6.2294, radius: 10 },
  { name: 'Broye', keys: ['broye'], lat: 46.821, lon: 6.9431, radius: 10 },
  { name: 'Gruyère', keys: ['gruyere', 'greyerz'], lat: 46.5987, lon: 7.0274, radius: 10 },
  { name: 'Glâne', keys: ['glane'], lat: 46.691, lon: 6.9197, radius: 10 },
  { name: 'Veveyse', keys: ['veveyse'], lat: 46.5231, lon: 6.9276, radius: 10 },
  { name: 'Val-de-Travers', keys: ['val de travers'], lat: 46.9023, lon: 6.5827, radius: 10 },
  { name: 'Montagnes neuchâteloises', keys: ['montagnes neuchateloises'], lat: 47.07, lon: 6.78, radius: 10 },
  { name: 'Jura bernois', keys: ['jura bernois', 'berner jura'], lat: 47.2, lon: 7.18, radius: 25 },
  { name: 'Ajoie', keys: ['ajoie'], lat: 47.4105, lon: 7.0669, radius: 10 },
  { name: 'Bas-Valais', keys: ['bas valais', 'unterwallis', 'basso vallese', 'lower valais'], lat: 46.2, lon: 7.03, radius: 25 },
  { name: 'Valais central', keys: ['valais central', 'mittelwallis', 'vallese centrale', 'central valais'], lat: 46.25, lon: 7.43, radius: 25 },
  { name: 'Haut-Valais / Oberwallis', keys: ['haut valais', 'oberwallis', 'alto vallese', 'upper valais'], lat: 46.2903, lon: 7.8696, radius: 25 },
  { name: 'Entremont', keys: ['entremont', 'verbier'], lat: 46.05, lon: 7.17, radius: 10 },
  { name: 'Val d’Anniviers', keys: ['val d anniviers', 'anniviers'], lat: 46.2146, lon: 7.5827, radius: 10 },
  { name: 'Seeland', keys: ['seeland'], lat: 47.0818, lon: 7.3093, radius: 25 },
  { name: 'Oberland bernois / Berner Oberland', keys: ['oberland bernois', 'berner oberland', 'oberland bernese', 'bernese oberland'], lat: 46.6847, lon: 7.8601, radius: 25 },
  { name: 'Emmental', keys: ['emmental'], lat: 46.9418, lon: 7.7882, radius: 25 },
  { name: 'Zürcher Oberland', keys: ['zurcher oberland', 'oberland zurichois'], lat: 47.3326, lon: 8.8135, radius: 10 },
  { name: 'Engadine / Engadin', keys: ['engadine', 'engadin', 'engadina'], lat: 46.4863, lon: 9.838, radius: 25 },
  { name: 'Toggenburg', keys: ['toggenburg', 'toggenbourg'], lat: 47.2983, lon: 9.0834, radius: 10 },
  { name: 'Sottoceneri', keys: ['sottoceneri', 'luganese'], lat: 45.98, lon: 8.95, radius: 25 },
  { name: 'Locarnese', keys: ['locarnese'], lat: 46.1715, lon: 8.8286, radius: 10 },
  { name: 'Mendrisiotto', keys: ['mendrisiotto'], lat: 45.8714, lon: 8.9665, radius: 10 },
  // France voisine (2026-11-01) : à partir d'ici (FRANCE_AREAS_FROM)
  { name: 'Pays de Gex', keys: ['pays de gex'], lat: 46.33, lon: 6.06, radius: 10 },
  { name: 'Genevois français', keys: ['genevois francais', 'grand geneve'], lat: 46.15, lon: 6.15, radius: 10 },
  { name: 'Chablais français', keys: ['chablais francais', 'thonon evian'], lat: 46.37, lon: 6.5, radius: 25 },
  { name: 'Lac d’Annecy', keys: ['lac d annecy', 'annecy'], lat: 45.86, lon: 6.17, radius: 10 },
  { name: 'Vallée de Chamonix', keys: ['vallee de chamonix', 'chamonix mont blanc'], lat: 45.92, lon: 6.87, radius: 10 },
  { name: 'Bugey', keys: ['bugey'], lat: 45.9, lon: 5.6, radius: 25 },
];

const FRANCE_AREAS_FROM = AREAS.findIndex(a => a.name === 'Pays de Gex');
export type PlaceHit = { kind: 'canton'; code: string } | { kind: 'region'; name: string; lat: number; lon: number; radius: number }
  | { kind: 'frregion'; code: string; name: string };
// Recherche des cantons et régions (champ « Ville ou village » de Découvrir, apps à partir de la 1.0.37)
// `withFrance` : départements français et régions de la France voisine (site et apps qui savent les afficher, `v=3`)
// `withRegions` (`v=4`, 2026-12-01) : aussi les régions administratives françaises (Bretagne, Provence…)
export function searchAreas(q: string, withFrance = false, withRegions = false): PlaceHit[] {
  const n = norm(q);
  if (n.length < 2) return [];
  const hit = (k: string) => k.startsWith(n) || (n.length >= 3 && k.split(' ').some(w => w.startsWith(n)));
  const cantons = Object.entries(CANTON_NAMES)
    .filter(([code, names]) => (withFrance || !isFrenchCode(code)) && (n === code.toLowerCase() || names.some(x => hit(norm(x)))))
    .map(([code]) => ({ kind: 'canton' as const, code }));
  const areas = AREAS.filter((a, i) => (withFrance || i < FRANCE_AREAS_FROM) && (hit(norm(a.name)) || a.keys.some(hit))).map(a => ({ kind: 'region' as const, name: a.name, lat: a.lat, lon: a.lon, radius: a.radius }));
  const regions = withRegions ? Object.entries(FR_REGIONS)
    .filter(([code, r]) => [r.name, ...(FR_REGION_NAMES_I18N[code] ?? [])].some(x => hit(norm(x))))
    .map(([code, r]) => ({ kind: 'frregion' as const, code: `R${code}`, name: r.name })) : [];
  return [...regions.slice(0, 2), ...cantons.slice(0, 3), ...areas.slice(0, 3)];
}

// Rattrapage des positions manquantes (au démarrage : lignes enregistrées avant le 2026-10-25, saisies, annonces), puis du canton
// des lignes qui ont une position (avant le 2026-10-26), par paquets
export async function fillMissingCoords(prisma: any) {
  const events = await prisma.discoverEvent.findMany({ where: { latitude: null }, select: { id: true, region: true, city: true, place: true } });
  for (const e of events) {
    const d = withCoords(e, e.region as Region);
    if (d.latitude != null) await prisma.discoverEvent.update({ where: { id: e.id }, data: { latitude: d.latitude, longitude: d.longitude } });
  }
  const places = await prisma.discoverPlace.findMany({ where: { latitude: null }, select: { id: true, region: true, city: true, address: true } });
  for (const p of places) {
    const d = withCoords(p, p.region as Region);
    if (d.latitude != null) await prisma.discoverPlace.update({ where: { id: p.id }, data: { latitude: d.latitude, longitude: d.longitude } });
  }
  // Lieux sans ville (OpenStreetMap : places de grillade, points de vue…) : la localité la plus proche (2026-11-14)
  const noCity = await prisma.discoverPlace.findMany({ where: { city: null, latitude: { not: null } }, select: { id: true, region: true, latitude: true, longitude: true } });
  for (const p of noCity) {
    const l = nearestLocality(p.latitude, p.longitude, isFrenchRegion(p.region as Region) ? 'FR' : 'CH');
    if (l) await prisma.discoverPlace.update({ where: { id: p.id }, data: { city: l.name } });
  }
  for (const model of [prisma.discoverEvent, prisma.discoverPlace]) {
    const rows = await model.findMany({ where: { canton: null, latitude: { not: null } }, select: { id: true, latitude: true, longitude: true, region: true } });
    const byCanton = new Map<string, string[]>();
    for (const r of rows) { const c = cantonAt(r.latitude, r.longitude, isFrenchRegion(r.region) ? 'FR' : 'CH'); if (c) byCanton.set(c, [...(byCanton.get(c) ?? []), r.id]); }
    for (const [canton, ids] of byCanton) for (let i = 0; i < ids.length; i += 1000) await model.updateMany({ where: { id: { in: ids.slice(i, i + 1000) } }, data: { canton } });
  }
}
