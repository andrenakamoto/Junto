import type { Category, NormalizedEvent, Region } from './model';
import { cleanText, cleanUrl, TITLE_MAX } from './model';
import { FR_DEPARTMENTS } from './france';

// Connecteur DATAtourisme (France, 2026-11-01) : plateforme nationale des données touristiques, Licence Ouverte 2.0 d'Etalab.
// API https://api.datatourisme.fr/v1 (clé `DATATOURISME_API_KEY`, en-tête X-API-Key ; 1 000 requêtes / heure), « fêtes et
// manifestations » des départements choisis (d'abord l'Ain et la Haute-Savoie, la France voisine de Genève ; toute la France
// métropolitaine depuis le 2026-12-01, une source par région administrative). La licence demande
// de citer l'auteur de chaque donnée (`hasBeenCreatedBy`, souvent l'office de tourisme) et la date de sa dernière mise à jour :
// `credit` de chaque événement, affiché sur sa carte.

export interface DatatourismeConfig { departments: string[] }

const API = 'https://api.datatourisme.fr/v1/entertainmentAndEvent';
const FIELDS = 'uuid,label,type,takesPlaceAt,isLocatedAt,hasBeenCreatedBy,lastUpdate,hasContact,uri';
// Département → région d'EvLY (codes des sources, comme les cantons)
export const DEPARTMENT_REGION: Record<string, Region> = Object.fromEntries(Object.keys(FR_DEPARTMENTS).map(c => [c, `f${c}` as Region]));

// Types DATAtourisme → catégories d'EvLY (le premier type reconnu, dans cet ordre)
const TYPE_CATEGORY: [string, Category][] = [
  ['Concert', 'concert'], ['MusicEvent', 'concert'], ['DanceEvent', 'danse'], ['TheaterEvent', 'theatre'],
  ['ShowEvent', 'scene'], ['CircusEvent', 'scene'], ['ScreeningEvent', 'scene'], ['Festival', 'festival'],
  ['TraditionalCelebration', 'festival'], ['Carnival', 'festival'], ['Parade', 'festival'], ['Exhibition', 'expo'],
  ['ExhibitionEvent', 'expo'], ['VisualArtsEvent', 'expo'], ['WorkshopEvent', 'atelier'], ['TrainingWorkshop', 'atelier'],
  ['Game', 'jeux'], ['SportsCompetition', 'sport'], ['SportsEvent', 'sport'], ['ChildrensEvent', 'famille'],
  ['Market', 'animation'], ['SaleEvent', 'animation'], ['FairOrShow', 'animation'], ['LocalAnimation', 'animation'],
];
export function categoryOfTypes(types: string[]): Category {
  return TYPE_CATEGORY.find(([t]) => types.includes(t))?.[1] ?? 'animation';
}

const fr = (v: any): string | null => (v && typeof v === 'object' ? v['@fr'] ?? Object.values(v)[0] ?? null : typeof v === 'string' ? v : null) as string | null;
const first = <T>(v: T[] | T | undefined): T | undefined => (Array.isArray(v) ? v[0] : v);

// Heure « murale » française (même fuseau que la Suisse) → instant
function parisWall(day: string, time: string | undefined): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!m) return null;
  const t = /^(\d{1,2}):(\d{2})/.exec(time ?? '');
  const guess = Date.UTC(+m[1], +m[2] - 1, +m[3], t ? +t[1] : 0, t ? +t[2] : 0);
  const offset = (at: number) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date(at)).map(x => [x.type, x.value]));
    return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - Math.floor(at / 60000) * 60000;
  };
  let at = guess - offset(guess);
  at = guess - offset(at);
  return new Date(at);
}
const dmy = (iso: string | undefined) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? ''); return m ? `${m[3]}.${m[2]}.${m[1]}` : null; };

// Crédit exigé par la licence : auteur de la donnée et date de sa dernière mise à jour
export function creditOf(o: any): string {
  const author = cleanText(o?.hasBeenCreatedBy?.legalName, 90);
  const date = dmy(o?.lastUpdate);
  return [author ? `${author} · DATAtourisme` : 'DATAtourisme', date ? `mise à jour ${date}` : null].filter(Boolean).join(', ');
}

// Un objet DATAtourisme → une ligne par date dans la période (12 au plus) ; une période de trois jours ou plus (exposition,
// festival) → une seule ligne « sur plusieurs jours »
export function normalizeDatatourismeEvent(o: any, from: Date, to: Date): (NormalizedEvent & { region?: Region; credit: string })[] {
  const title = cleanText(fr(o?.label), TITLE_MAX);
  if (!title || !o?.uuid) return [];
  const loc = first(o.isLocatedAt) ?? {};
  const addr = first(loc.address) ?? {};
  const cityObj = addr.hasAddressCity ?? {};
  const dept = cityObj.isPartOfDepartment?.insee as string | undefined;
  const region = dept ? DEPARTMENT_REGION[dept] : undefined;
  const city = cleanText(fr(cityObj.label) ?? addr.addressLocality, 60);
  const street = (Array.isArray(addr.streetAddress) ? addr.streetAddress : []).map((s: unknown) => cleanText(s)).filter(Boolean) as string[];
  // Nom du lieu : la première ligne d'adresse qui n'est pas un numéro de rue (« Salle des fêtes », « Les Allos - Théâtre de Cluses »)
  const place = street.find(s => !/^\d/.test(s)) ?? street[0] ?? null;
  // Adresse : les autres lignes (rue) puis le code postal et la ville
  const zipCity = [cleanText(addr.postalCode), city].filter(Boolean).join(' ');
  const address = [...street.filter(s => s !== place || street.length === 1 && /^\d/.test(s)), zipCity].filter(Boolean).join(', ') || null;
  const lat = typeof loc.geo?.latitude === 'number' ? loc.geo.latitude : null;
  const lon = typeof loc.geo?.longitude === 'number' ? loc.geo.longitude : null;
  const types: string[] = Array.isArray(o.type) ? o.type : [];
  const category = categoryOfTypes(types);
  // Site de l'événement : le premier contact qui en a un (souvent pas le premier contact), sinon l'office de tourisme
  const contacts: any[] = Array.isArray(o.hasContact) ? o.hasContact : o.hasContact ? [o.hasContact] : [];
  // Ni l'un ni l'autre (un événement sur deux, souvent un simple téléphone) : sa fiche publique sur data.datatourisme.fr
  const sheet = typeof o.uri === 'string' && /^https:\/\/data\.datatourisme\.fr\//.test(o.uri) ? cleanUrl(o.uri) : null;
  const url = contacts.map(c => cleanUrl(first(c?.homepage))).find(Boolean) ?? cleanUrl(first(o.hasBeenCreatedBy?.homepage)) ?? sheet ?? null;
  const base = {
    title, place, city, address, latitude: lat, longitude: lon, category, family: category === 'famille', priceText: null,
    status: 'scheduled' as const, url, region, credit: creditOf(o),
  };
  const out: (NormalizedEvent & { region?: Region; credit: string })[] = [];
  const periods = (Array.isArray(o.takesPlaceAt) ? o.takesPlaceAt : [])
    .map((p: any) => ({ start: parisWall(p.startDate, p.startTime), end: parisWall(p.endDate ?? p.startDate, p.endTime ?? '23:59'), startDate: p.startDate as string, endDate: (p.endDate ?? p.startDate) as string, noTime: !/^\d{1,2}:\d{2}/.test(p.startTime ?? '') }))
    .filter((p: any) => p.start && p.end && p.end >= from && p.start <= to)
    .sort((a: any, b: any) => a.start - b.start);
  for (const p of periods.slice(0, 12)) {
    const days = Math.round((Date.parse(p.endDate) - Date.parse(p.startDate)) / 86400e3);
    const multiDay = days >= 2;
    const end = p.end < p.start ? null : p.end;
    out.push({
      ...base, externalId: `${o.uuid}:${p.startDate}`, startAt: p.start, endAt: end, multiDay, noTime: p.noTime,
      dateLabel: multiDay ? `${dmy(p.startDate)} – ${dmy(p.endDate)}` : null,
    });
  }
  return out;
}

export async function fetchDatatourisme(cfg: DatatourismeConfig, from: Date, to: Date): Promise<(NormalizedEvent & { region?: Region; credit: string })[]> {
  const key = process.env.DATATOURISME_API_KEY;
  if (!key) throw new Error('Clé DATATOURISME_API_KEY absente');
  const depts = (cfg.departments ?? []).filter(d => /^\d[\dAB]$/.test(d));
  if (!depts.length) return [];
  const day = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(d);
  const params = new URLSearchParams({
    filters: `isLocatedAt.address.hasAddressCity.isPartOfDepartment.insee[in]=${depts.join(',')} AND takesPlaceAt.endDate[gte]=${day(from)} AND takesPlaceAt.startDate[lte]=${day(to)}`,
    fields: FIELDS, page_size: '100',
  });
  const out: (NormalizedEvent & { region?: Region; credit: string })[] = [];
  let next: string | null = `${API}?${params}`;
  // Une région comme l'Île-de-France : quelques milliers d'événements, soit quelques dizaines de pages (1 000 requêtes / heure en tout)
  for (let page = 0; next && page < 250; page++) {
    const r = await fetch(next, { headers: { 'X-API-Key': key, Accept: 'application/json' } });
    if (!r.ok) throw new Error(`DATAtourisme : HTTP ${r.status}`);
    const body: any = await r.json();
    for (const o of body.objects ?? []) out.push(...normalizeDatatourismeEvent(o, from, to));
    next = typeof body.meta?.next === 'string' ? body.meta.next : null;
    if (next) await new Promise(res => setTimeout(res, 400));
  }
  return out;
}
