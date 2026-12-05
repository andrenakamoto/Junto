import { ReactNode, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet.markercluster';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import { LocateFixed, Loader2, X } from 'lucide-react';
import { DiscoverEvent, DiscoverPlace, KIND_EMOJI } from '../../lib/discover';
import { Capacitor } from '@capacitor/core';
import { t } from '../../i18n';

// Carte de Découvrir (2026-11-14) : fond de carte de swisstopo (carte nationale, gratuite, « © swisstopo »), une épingle par
// idée de sortie (emoji de son type) et par événement (corail), regroupées quand on dézoome. Toucher une épingle affiche sa
// fiche en bas de la carte (rendue par DiscoverView). Chargée à la demande (Leaflet n'alourdit pas le reste de l'app).
// Les images de la carte viennent de wmts.geo.admin.ch : le navigateur de la personne les demande à swisstopo.
// France (2026-12-01) : hors de Suisse, carte de l'IGN (Plan IGN, Géoplateforme data.geopf.fr, gratuite, sans clé, « © IGN »),
// choisie d'après le centre de la carte à chaque déplacement ; swisstopo jusqu'à 25 km de la frontière (elle couvre la France voisine).

export type MapItem = { type: 'event'; e: DiscoverEvent } | { type: 'place'; p: DiscoverPlace };

const TILES = 'https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.pixelkarte-farbe/default/current/3857/{z}/{x}/{y}.jpeg';
const IGN_TILES = 'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&STYLE=normal&TILEMATRIXSET=PM&FORMAT=image/png&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}';
// Suisse et France métropolitaine (Corse comprise)
const AREA = L.latLngBounds([41.2, -5.5], [51.3, 10.7]);
// Contour approximatif de la Suisse (choix du fond de carte seulement)
const CH_OUTLINE: [number, number][] = [[46.13, 5.96], [46.27, 5.98], [46.44, 6.09], [46.6, 6.13], [46.78, 6.43], [46.99, 6.69], [47.1, 6.93], [47.25, 6.95],
  [47.44, 6.94], [47.5, 7.13], [47.49, 7.45], [47.6, 7.59], [47.59, 8.1], [47.69, 8.47], [47.8, 8.6], [47.66, 8.88], [47.55, 9.55], [47.27, 9.53],
  [47.06, 9.48], [46.95, 9.87], [46.98, 10.45], [46.55, 10.47], [46.62, 10.12], [46.25, 10.1], [46.45, 9.4], [46.03, 9.02], [45.82, 9.03], [46.1, 8.7],
  [46.25, 8.45], [45.93, 7.88], [45.99, 7.04], [46.12, 6.87], [46.39, 6.8], [46.45, 6.5], [46.3, 6.22], [46.18, 6.13]];
function inSwitzerland(lat: number, lon: number) {
  let inside = false;
  for (let i = 0, j = CH_OUTLINE.length - 1; i < CH_OUTLINE.length; j = i++) {
    const [ay, ax] = CH_OUTLINE[i], [by, bx] = CH_OUTLINE[j];
    if ((ay > lat) !== (by > lat) && lon < ((bx - ax) * (lat - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

// Distance (km) du point au contour de la Suisse : la carte de swisstopo couvre aussi la France voisine (Genevois, Pays de Gex,
// Chablais…), alors que celle de l'IGN laisse la Suisse en blanc. Près de la frontière, on garde donc swisstopo (2026-12-02 :
// en zoomant sur Genève, le centre tombait hors du contour approximatif et la carte passait à l'IGN, toute blanche).
function kmToSwitzerland(lat: number, lon: number) {
  const kx = 111.32 * Math.cos((lat * Math.PI) / 180), ky = 110.57;
  let best = Infinity;
  for (let i = 0, j = CH_OUTLINE.length - 1; i < CH_OUTLINE.length; j = i++) {
    const ax = (CH_OUTLINE[j][1] - lon) * kx, ay = (CH_OUTLINE[j][0] - lat) * ky;
    const bx = (CH_OUTLINE[i][1] - lon) * kx, by = (CH_OUTLINE[i][0] - lat) * ky;
    const dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy;
    const t = len ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len)) : 0;
    best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return best;
}
const SWISS_MARGIN_KM = 25;
const useSwissMap = (lat: number, lon: number) => inSwitzerland(lat, lon) || kmToSwitzerland(lat, lon) < SWISS_MARGIN_KM;

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const placeIcon = (kind: string) => L.divIcon({
  className: '', iconSize: [30, 30], iconAnchor: [15, 15],
  html: `<div class="evly-pin">${esc(KIND_EMOJI[kind] ?? '📍')}</div>`,
});
const eventIcon = L.divIcon({ className: '', iconSize: [30, 30], iconAnchor: [15, 15], html: '<div class="evly-pin evly-pin-event">🎟️</div>' });

export function DiscoverMap({ items, center, radiusKm, here, renderSelected }: {
  items: MapItem[];
  center: { lat: number; lon: number } | null;
  radiusKm: number | null;
  here: boolean;
  renderSelected: (item: MapItem) => ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layers = useRef<{ pins: L.MarkerClusterGroup; area: L.LayerGroup; me: L.LayerGroup } | null>(null);
  // « Où suis-je ? » : position demandée au téléphone / navigateur, affichée seulement sur la carte (jamais envoyée au serveur)
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState(false);
  const [selected, setSelected] = useState<MapItem | null>(null);

  // Création de la carte (une fois)
  useEffect(() => {
    if (!box.current) return;
    const m = L.map(box.current, { zoomControl: true, attributionControl: true, maxBounds: AREA.pad(0.1), minZoom: 5, maxZoom: 19 });
    const swiss = L.tileLayer(TILES, {
      maxZoom: 19, attribution: '© <a href="https://www.swisstopo.admin.ch" target="_blank" rel="noopener noreferrer">swisstopo</a>',
    });
    const ign = L.tileLayer(IGN_TILES, {
      maxZoom: 19, maxNativeZoom: 18, attribution: '© <a href="https://www.ign.fr" target="_blank" rel="noopener noreferrer">IGN</a>',
    });
    // Fond de carte selon le pays au centre de la carte
    const pickBase = () => {
      const c = m.getCenter();
      const [on, off] = useSwissMap(c.lat, c.lng) ? [swiss, ign] : [ign, swiss];
      if (!m.hasLayer(on)) { on.addTo(m); m.removeLayer(off); }
    };
    m.on('moveend', pickBase);
    m.attributionControl.setPrefix(false);
    const pins = L.markerClusterGroup({
      chunkedLoading: true, showCoverageOnHover: false, maxClusterRadius: 50,
      iconCreateFunction: c => L.divIcon({ className: '', iconSize: [36, 36], iconAnchor: [18, 18], html: `<div class="evly-cluster">${c.getChildCount()}</div>` }),
    });
    const area = L.layerGroup();
    const me = L.layerGroup().addTo(m);
    m.addLayer(area); m.addLayer(pins);
    m.on('click', () => setSelected(null));
    map.current = m; layers.current = { pins, area, me };
    m.setView([46.8, 8.2], 8);
    pickBase();
    // La colonne peut changer de taille après l'affichage (téléphone, grand écran)
    const ro = new ResizeObserver(() => m.invalidateSize());
    ro.observe(box.current);
    return () => { ro.disconnect(); m.remove(); map.current = null; layers.current = null; };
  }, []);

  // Rayon et position choisis
  useEffect(() => {
    const m = map.current, l = layers.current;
    if (!m || !l) return;
    l.area.clearLayers();
    if (center && radiusKm) {
      const circle = L.circle([center.lat, center.lon], { radius: radiusKm * 1000, color: '#ea5a2b', weight: 2, fillOpacity: 0.04, interactive: false }).addTo(l.area);
      if (here) L.circleMarker([center.lat, center.lon], { radius: 7, color: '#fff', weight: 2, fillColor: '#2563eb', fillOpacity: 1, interactive: false }).addTo(l.area);
      m.fitBounds(circle.getBounds(), { padding: [10, 10] });
    }
  }, [center?.lat, center?.lon, radiusKm, here]);

  // Épingles
  useEffect(() => {
    const m = map.current, l = layers.current;
    if (!m || !l) return;
    l.pins.clearLayers();
    setSelected(null);
    const markers: L.Marker[] = [];
    for (const it of items) {
      const o = it.type === 'event' ? it.e : it.p;
      if (o.lat == null || o.lon == null) continue;
      const mk = L.marker([o.lat, o.lon], { icon: it.type === 'event' ? eventIcon : placeIcon(it.p.kind), title: it.type === 'event' ? it.e.title : it.p.name });
      mk.on('click', ev => { L.DomEvent.stopPropagation(ev); setSelected(it); });
      markers.push(mk);
    }
    l.pins.addLayers(markers);
    // Canton entier (pas de rayon) : la carte se cale sur les épingles
    if (!radiusKm && markers.length) m.fitBounds(l.pins.getBounds(), { padding: [20, 20], maxZoom: 13 });
  }, [items]);

  // Le premier relevé est souvent approximatif (réseau, Wi-Fi) : on suit la position quelques secondes et on l'affine jusqu'à
  // une précision de 30 m (ou 20 s), sans jamais reprendre une position gardée en mémoire (maximumAge 0).
  // App Android : position approximative seulement (pas d'ACCESS_FINE_LOCATION, règle Google Play) — un seul relevé suffit.
  const watchRef = useRef<number | null>(null);
  const stopWatch = () => { if (watchRef.current != null) { navigator.geolocation.clearWatch(watchRef.current); watchRef.current = null; } };
  useEffect(() => stopWatch, []);
  function locateMe() {
    const m = map.current, l = layers.current;
    if (!m || !l) return;
    setLocError(false);
    if (!navigator.geolocation) { setLocError(true); return; }
    stopWatch();
    setLocating(true);
    const coarseOnly = Capacitor.getPlatform() === 'android';
    let best = Infinity, first = true;
    const stopAt = Date.now() + 20000;
    watchRef.current = navigator.geolocation.watchPosition(pos => {
      const acc = pos.coords.accuracy || 99999;
      if (acc <= best) {
        best = acc;
        const at: L.LatLngExpression = [pos.coords.latitude, pos.coords.longitude];
        l.me.clearLayers();
        // Précision (cercle pâle) puis le point bleu
        if (acc < 5000) L.circle(at, { radius: acc, color: '#2563eb', weight: 1, fillColor: '#3b82f6', fillOpacity: 0.12, interactive: false }).addTo(l.me);
        L.circleMarker(at, { radius: 8, color: '#fff', weight: 3, fillColor: '#2563eb', fillOpacity: 1, interactive: false }).addTo(l.me);
        if (first) m.setView(at, Math.max(m.getZoom(), 15)); else m.panTo(at);
        first = false;
      }
      if (coarseOnly || acc <= 30 || Date.now() > stopAt) { setLocating(false); stopWatch(); }
    }, () => {
      stopWatch(); setLocating(false);
      if (first) { setLocError(true); setTimeout(() => setLocError(false), 5000); }
    }, { enableHighAccuracy: !coarseOnly, timeout: 20000, maximumAge: 0 });
    // Filet de sécurité : la recherche s'arrête de toute façon après 20 s
    setTimeout(() => { if (watchRef.current != null) { stopWatch(); setLocating(false); } }, 21000);
  }

  // isolate + z-0 : les calques de Leaflet (z-index 400 à 1000) restent dans la carte, sous les fenêtres et les filtres
  const located = items.filter(it => (it.type === 'event' ? it.e : it.p).lat != null).length;
  return (
    <div className="relative isolate z-0 rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-slate-100">
      <style>{`
        .evly-pin { width: 30px; height: 30px; border-radius: 9999px; background: #fff; border: 2px solid #ea5a2b; display: flex; align-items: center;
          justify-content: center; font-size: 16px; line-height: 1; box-shadow: 0 1px 4px rgba(15,23,42,.35); }
        .evly-pin-event { background: #ea5a2b; border-color: #fff; }
        .evly-cluster { width: 36px; height: 36px; border-radius: 9999px; background: #ea5a2b; color: #fff; font: 700 13px Inter, sans-serif; display: flex;
          align-items: center; justify-content: center; border: 3px solid rgba(255,255,255,.85); box-shadow: 0 1px 5px rgba(15,23,42,.4); }
      `}</style>
      <div ref={box} className="h-[65vh] min-h-[340px] max-h-[720px] w-full" />
      <button type="button" onClick={locateMe} aria-label={t('discover.map.locate')} title={t('discover.map.locate')}
        className="absolute left-[10px] top-[84px] z-[500] w-[34px] h-[34px] rounded-[4px] bg-white border-2 border-black/20 bg-clip-padding flex items-center justify-center text-slate-700 hover:bg-slate-50">
        {locating ? <Loader2 size={17} className="animate-spin" /> : <LocateFixed size={17} className="text-blue-600" />}
      </button>
      {locError && (
        <p className="absolute top-3 left-1/2 -translate-x-1/2 z-[500] bg-white/95 rounded-full px-3 py-1.5 text-xs text-slate-600 shadow">{t('discover.map.locateError')}</p>
      )}
      {located === 0 && (
        <p className="absolute top-3 left-1/2 -translate-x-1/2 z-[500] bg-white/95 rounded-full px-3 py-1.5 text-xs text-slate-600 shadow">{t('discover.map.empty')}</p>
      )}
      {selected && (
        <div className="absolute left-2 right-2 bottom-2 z-[500] max-h-[60%] overflow-y-auto">
          <div className="relative">
            <button onClick={() => setSelected(null)} aria-label={t('common.close')}
              className="absolute -top-2 -right-1 z-10 w-7 h-7 rounded-full bg-white border border-slate-200 shadow flex items-center justify-center text-slate-500">
              <X size={14} />
            </button>
            {renderSelected(selected)}
          </div>
        </div>
      )}
    </div>
  );
}
