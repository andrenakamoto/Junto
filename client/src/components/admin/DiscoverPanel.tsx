import { useEffect, useState } from 'react';
import { ChevronDown, Compass, RefreshCw, Trash2 } from 'lucide-react';
import api from '../../services/api';
import { DateTimeField } from '../ui/DateTimeField';
import { isoToLocal, localToISO } from '../plans/PlanFormParts';
import { CATEGORY_GROUPS, IDEAS, KIND_EMOJI, KIND_GROUPS, KIND_ORDER, catLabel, kindLabel, regionLabel, REGIONS } from '../../lib/discover';

const kindGroupLabel = (g: string) => ({ jeux: 'Jeux et défis', sport: 'Sport et nature', detente: 'Détente', famille: 'En famille', culture: 'Culture' } as Record<string, string>)[g] ?? g;

// Panneau admin « Découvrir » (routes/adminDiscover.ts) : sources, file « À valider », saisie manuelle (Lausanne,
// Valais, associations), idées de sorties masquées, organisateurs qui veulent publier. Français seulement.

const dateFmt = new Intl.DateTimeFormat('fr-CH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Zurich' });
const STATUS_LABELS: Record<string, string> = { active: 'Active', pending: 'En attente', disabled: 'Coupée' };
const TYPE_LABELS: Record<string, string> = { plan: 'Événements EvLY', openagenda: 'OpenAgenda', osm: 'OpenStreetMap', ical: 'Flux iCal', manual: 'Saisie', partner: 'Partenaire', geneversleep: 'GeNEVERsleep', eventfrog: 'Eventfrog (API)', datatourisme: 'DATAtourisme', myswitzerland: 'Suisse Tourisme' };
const CATEGORIES = CATEGORY_GROUPS.flatMap(([, l]) => l).filter(c => c !== IDEAS);
const input = 'w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500';

export function DiscoverPanel() {
  const [tab, setTab] = useState<'sources' | 'pending' | 'events' | 'manual' | 'places' | 'pros'>('sources');
  const tabs: [typeof tab, string][] = [['sources', 'Sources'], ['pending', 'À valider'], ['events', 'Événements'], ['manual', 'Saisie'], ['places', 'Idées de sorties'], ['pros', 'Organisateurs intéressés']];
  return (
    <section className="mb-8">
      <div className="flex items-center gap-2 mb-1">
        <Compass size={18} className="text-indigo-600" />
        <h2 className="text-lg font-semibold text-slate-800">Découvrir</h2>
        <a href="/sorties" target="_blank" rel="noopener noreferrer" className="ml-auto text-xs text-indigo-700 underline">Voir la page publique</a>
      </div>
      <p className="text-xs text-slate-500 mb-3">Seulement des sources sous licence ouverte ou avec l'accord de l'organisateur. Saisie manuelle : des faits (titre, date, lieu, prix) et le lien de l'organisateur, jamais de texte ni d'image recopiés.</p>
      <div className="flex flex-wrap gap-1.5 mb-3">
        {tabs.map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`px-3 py-1.5 rounded-full text-sm border ${tab === k ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-200 text-slate-700'}`}>{l}</button>
        ))}
      </div>
      {tab === 'sources' && <Sources />}
      {tab === 'pending' && <Pending />}
      {tab === 'events' && <Events />}
      {tab === 'manual' && <Manual />}
      {tab === 'places' && <Places />}
      {tab === 'pros' && <Pros />}
    </section>
  );
}

// Pays d'une source : DATAtourisme et les régions « f… » (départements) sont en France, le reste en Suisse
const COUNTRIES = [
  { key: 'ch', label: 'Suisse', flag: '🇨🇭', area: 'canton', areas: 'cantons' },
  { key: 'fr', label: 'France', flag: '🇫🇷', area: 'département', areas: 'départements' },
] as const;
const countryOf = (s: any): 'ch' | 'fr' => s.type === 'datatourisme' || /^f/.test(String(s.region ?? '')) ? 'fr' : 'ch';

function Sources() {
  const [list, setList] = useState<any[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  // Sources rangées par pays (2026-12-05) ; dans chaque pays, OpenStreetMap (un canton ou un département par source) en une ligne dépliable
  const [openCountries, setOpenCountries] = useState<Record<string, boolean>>({});
  const load = () => api.get('/admin/discover/sources').then(r => setList(r.data)).catch(() => setList([]));
  useEffect(() => { load(); }, []);

  async function update(id: string, data: any) {
    try { await api.put(`/admin/discover/sources/${id}`, data); load(); } catch (e: any) { setMsg(e?.response?.data?.error ?? 'Erreur'); }
  }
  async function remove(s: any) {
    const n = (s.events?.published ?? 0) + (s.events?.pending ?? 0) + (s.events?.hidden ?? 0) + (s.places ?? 0);
    if (!confirm(`Supprimer la source « ${s.name} »${n ? ` et ses ${n} annonces` : ''} ? C'est définitif.`)) return;
    try { await api.delete(`/admin/discover/sources/${s.id}`); setMsg(`Source « ${s.name} » supprimée.`); load(); }
    catch (e: any) { setMsg(e?.response?.data?.error ?? 'Erreur'); }
  }
  async function sync(id: string) {
    setBusy(id); setMsg('');
    try {
      const { data } = await api.post(`/admin/discover/sources/${id}/sync`);
      setMsg(data.error ? `Erreur : ${data.error}` : data.started ? 'Synchronisation lancée : quelques minutes. Recharge la page pour voir le résultat.' : `${data.count} éléments synchronisés.`);
      load();
    } finally { setBusy(null); }
  }

  return (
    <div className="space-y-3">
      {msg && <p className="text-sm text-slate-700 bg-slate-100 rounded-lg px-3 py-2">{msg}</p>}
      {list === null && <p className="text-sm text-slate-400">Chargement…</p>}
      {list && COUNTRIES.map(c => {
        const mine = list.filter(s => countryOf(s) === c.key).sort((a, b) => String(a.name).localeCompare(String(b.name), 'fr'));
        if (!mine.length) return null;
        const osm = mine.filter(s => s.type === 'osm');
        const others = mine.filter(s => s.type !== 'osm');
        const errors = mine.filter(s => s.lastError).length;
        const open = openCountries[c.key] ?? c.key === 'ch';
        const osmKey = `osm-${c.key}`;
        const places = osm.reduce((n, s) => n + (s.places ?? 0), 0);
        return (
          <div key={c.key} className="bg-white rounded-xl border border-slate-200">
            <button onClick={() => setOpenCountries(o => ({ ...o, [c.key]: !open }))} className="w-full flex flex-wrap items-center gap-x-3 gap-y-1 p-3 text-left">
              <span className="font-semibold text-slate-900">{c.flag} {c.label}</span>
              <span className="text-xs text-slate-500">{mine.length} sources</span>
              {errors > 0 && <span className="text-xs text-red-600">{errors} en erreur</span>}
              <ChevronDown size={16} className={`ml-auto text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>
            {open && (
              <div className="border-t border-slate-100 p-2 space-y-2 bg-slate-50 rounded-b-xl">
                {others.map(card)}
                {osm.length > 0 && (
                  <div className="bg-white rounded-xl border border-slate-200">
                    <button onClick={() => setOpenCountries(o => ({ ...o, [osmKey]: !o[osmKey] }))} className="w-full flex flex-wrap items-center gap-x-3 gap-y-1 p-3 text-left">
                      <span className="font-medium text-slate-800">OpenStreetMap – {osm.length} {osm.length > 1 ? c.areas : c.area}</span>
                      <span className="text-xs text-slate-500">Lieux : {places} · {osm.filter(s => s.lastSyncAt).length}/{osm.length} synchronisés</span>
                      {osm.some(s => s.lastError) && <span className="text-xs text-red-600">{osm.filter(s => s.lastError).length} en erreur (nouvel essai automatique)</span>}
                      <ChevronDown size={16} className={`ml-auto text-slate-400 transition-transform ${openCountries[osmKey] ? 'rotate-180' : ''}`} />
                    </button>
                    {openCountries[osmKey] && <div className="border-t border-slate-100 p-2 space-y-2 bg-slate-50 rounded-b-xl">{osm.map(card)}</div>}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
      <AddSource onAdded={load} />
    </div>
  );

  function card(s: any) {
    return (
        <div key={s.id} className="bg-white rounded-xl border border-slate-200 p-3 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-slate-800">{s.name}</span>
            <span className="text-xs text-slate-500">{TYPE_LABELS[s.type] ?? s.type}{s.region ? ` · ${regionLabel(s.region)}` : ''}</span>
            <select value={s.status} onChange={e => update(s.id, { status: e.target.value })} className="ml-auto text-sm border border-slate-200 rounded-lg px-2 py-1 bg-white">
              {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
            {s.license && <span>Licence : {s.license}</span>}
            {!['osm', 'myswitzerland'].includes(s.type) && <span>Événements : {s.events?.published ?? 0} publiés{s.events?.pending ? `, ${s.events.pending} à valider` : ''}{s.events?.hidden ? `, ${s.events.hidden} masqués` : ''}</span>}
            {s.places > 0 && <span>Lieux : {s.places}</span>}
            {s.lastSyncAt && <span>Synchronisée le {dateFmt.format(new Date(s.lastSyncAt))}{s.lastCount != null ? ` (${s.lastCount})` : ''}</span>}
            {s.lastError && <span className="text-red-600">Erreur : {s.lastError}</span>}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {['openagenda', 'ical'].includes(s.type) && (
              <label className="flex items-center gap-1.5 text-xs text-slate-600">
                <input type="checkbox" checked={s.autoPublish} onChange={e => update(s.id, { autoPublish: e.target.checked })} />
                Publication automatique (sinon : « À valider »)
              </label>
            )}
            {['openagenda', 'ical', 'osm', 'geneversleep', 'eventfrog', 'datatourisme', 'myswitzerland'].includes(s.type) && s.status === 'active' && (
              <button onClick={() => sync(s.id)} disabled={busy === s.id} className="ml-auto flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50">
                <RefreshCw size={12} className={busy === s.id ? 'animate-spin' : ''} />Synchroniser maintenant
              </button>
            )}
            {s.deletable && (
              <button onClick={() => remove(s)} className={`${['openagenda', 'ical', 'osm', 'geneversleep', 'eventfrog', 'datatourisme', 'myswitzerland'].includes(s.type) && s.status === 'active' ? '' : 'ml-auto '}flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-lg border border-red-200 text-red-600 hover:bg-red-50`}>
                <Trash2 size={12} />Supprimer
              </button>
            )}
          </div>
        </div>
    );
  }
}

function AddSource({ onAdded }: { onAdded: () => void }) {
  const [q, setQ] = useState('');
  const [found, setFound] = useState<any[]>([]);
  const [region, setRegion] = useState('ge');
  const [icalUrl, setIcalUrl] = useState('');
  const [icalName, setIcalName] = useState('');
  const [icalCat, setIcalCat] = useState('concert');
  const [msg, setMsg] = useState('');

  async function search() { const { data } = await api.get('/admin/discover/openagenda-search', { params: { q } }); setFound(data); }
  async function add(body: any) {
    setMsg('');
    try { await api.post('/admin/discover/sources', body); setMsg('Source ajoutée « En attente » : vérifie la licence, puis active-la.'); onAdded(); }
    catch (e: any) { setMsg(e?.response?.data?.error ?? 'Erreur'); }
  }

  return (
    <div className="bg-slate-50 rounded-xl border border-slate-200 p-3 space-y-3">
      <p className="text-sm font-medium text-slate-800">Ajouter une source</p>
      <div className="flex flex-wrap gap-2 items-center">
        <span className="text-xs text-slate-500">Région</span>
        <select value={region} onChange={e => setRegion(e.target.value)} className="text-sm border border-slate-200 rounded-lg px-2 py-1 bg-white">
          {REGIONS.map(r => <option key={r} value={r}>{regionLabel(r)}</option>)}
        </select>
      </div>
      <div className="space-y-2">
        <p className="text-xs text-slate-600">Agenda OpenAgenda (licence ouverte seulement)</p>
        <div className="flex gap-2">
          <input className={input} value={q} onChange={e => setQ(e.target.value)} placeholder="Rechercher un agenda (ex. Lausanne, Victoria Hall)" />
          <button onClick={search} className="px-3 py-2 rounded-lg bg-white border border-slate-300 text-sm">Chercher</button>
        </div>
        {found.map(a => (
          <div key={a.uid} className="flex items-center gap-2 text-sm bg-white border border-slate-200 rounded-lg px-3 py-2">
            <span className="flex-1 min-w-0 truncate">{a.title}{a.official ? ' · officiel' : ''}</span>
            <button onClick={() => add({ type: 'openagenda', agendaUid: a.uid, region })} className="text-xs font-medium text-indigo-700">Ajouter</button>
          </div>
        ))}
      </div>
      <div className="space-y-2">
        <p className="text-xs text-slate-600">Flux iCal d'une salle ou d'un organisateur (avec son accord)</p>
        <input className={input} value={icalUrl} onChange={e => setIcalUrl(e.target.value)} placeholder="https://…/agenda.ics" />
        <div className="flex gap-2">
          <input className={input} value={icalName} onChange={e => setIcalName(e.target.value)} placeholder="Nom de la salle" />
          <select value={icalCat} onChange={e => setIcalCat(e.target.value)} className="text-sm border border-slate-300 rounded-lg px-2 bg-white">
            {CATEGORIES.map(c => <option key={c} value={c}>{catLabel(c)}</option>)}
          </select>
          <button onClick={() => add({ type: 'ical', url: icalUrl, name: icalName, category: icalCat, region })} className="px-3 py-2 rounded-lg bg-white border border-slate-300 text-sm">Ajouter</button>
        </div>
      </div>
      {msg && <p className="text-sm text-slate-700">{msg}</p>}
    </div>
  );
}

function Pending() {
  const [list, setList] = useState<any[] | null>(null);
  const load = () => api.get('/admin/discover/events', { params: { state: 'pending' } }).then(r => setList(r.data)).catch(() => setList([]));
  useEffect(() => { load(); }, []);
  async function set(id: string, state: string) { await api.put(`/admin/discover/events/${id}/state`, { state }); setList(l => (l ?? []).filter(e => e.id !== id)); }
  if (list === null) return <p className="text-sm text-slate-400">Chargement…</p>;
  if (!list.length) return <p className="text-sm text-slate-500">Rien à valider.</p>;
  return (
    <div className="space-y-2">
      {list.map(e => (
        <div key={e.id} className="bg-white rounded-xl border border-slate-200 p-3 flex flex-wrap items-center gap-2">
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-slate-800">{e.title}</p>
            <p className="text-xs text-slate-500">{dateFmt.format(new Date(e.startAt))} · {[e.place, e.city].filter(Boolean).join(', ')} · {catLabel(e.category)} · {e.source?.name}</p>
            {e.url && <a href={e.url} target="_blank" rel="noopener noreferrer" className="text-xs text-indigo-700 underline">{e.url}</a>}
          </div>
          <button onClick={() => set(e.id, 'published')} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold">Publier</button>
          <button onClick={() => set(e.id, 'hidden')} className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs">Masquer</button>
        </div>
      ))}
    </div>
  );
}

// Événements à venir de toutes les sources : masquer (il ne revient pas à la synchronisation suivante) ou réafficher
function Events() {
  const [region, setRegion] = useState('ge');
  const [q, setQ] = useState('');
  const [hiddenOnly, setHiddenOnly] = useState(false);
  const [list, setList] = useState<any[] | null>(null);
  const load = () => api.get('/admin/discover/events', { params: { region, upcoming: '1', q: q.trim() || undefined, state: hiddenOnly ? 'hidden' : undefined } })
    .then(r => setList(r.data.filter((e: any) => hiddenOnly || e.state !== 'pending'))).catch(() => setList([]));
  useEffect(() => { setList(null); const id = setTimeout(load, q ? 300 : 0); return () => clearTimeout(id); }, [region, q, hiddenOnly]);
  async function toggle(e: any) {
    const state = e.state === 'hidden' ? 'published' : 'hidden';
    await api.put(`/admin/discover/events/${e.id}/state`, { state });
    setList(l => (l ?? []).map(x => x.id === e.id ? { ...x, state } : x));
  }
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <select value={region} onChange={e => setRegion(e.target.value)} className="text-sm border border-slate-200 rounded-lg px-2 bg-white">{REGIONS.map(r => <option key={r} value={r}>{regionLabel(r)}</option>)}</select>
        <input className={input} value={q} onChange={e => setQ(e.target.value)} placeholder="Rechercher (titre, lieu, ville)" />
      </div>
      <label className="flex items-center gap-1.5 text-xs text-slate-600"><input type="checkbox" checked={hiddenOnly} onChange={e => setHiddenOnly(e.target.checked)} />Masqués seulement</label>
      <p className="text-xs text-slate-500">Un événement masqué disparaît de Découvrir et ne revient pas à la synchronisation suivante. Les 300 premiers par date.</p>
      {list === null && <p className="text-sm text-slate-400">Chargement…</p>}
      {list?.length === 0 && <p className="text-sm text-slate-500">Aucun événement.</p>}
      {list?.map(e => (
        <div key={e.id} className={`bg-white rounded-xl border border-slate-200 px-3 py-2 flex items-center gap-2 ${e.state === 'hidden' ? 'opacity-50' : ''}`}>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-slate-800 flex items-center gap-1.5 min-w-0">
              <span className="truncate">{e.title}</span>
              <span className={`flex-shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded ${e.source?.type === 'manual' ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-600'}`}>{e.source?.type === 'manual' ? 'Saisi par toi' : e.source?.name}</span>
              {e.state === 'hidden' && <span className="flex-shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-red-50 text-red-700">Masqué</span>}
            </p>
            <p className="text-xs text-slate-500 truncate">{dateFmt.format(new Date(e.startAt))} · {[e.place, e.city].filter(Boolean).join(', ')} · {catLabel(e.category)}</p>
          </div>
          <button onClick={() => toggle(e)} className="text-xs text-indigo-700 flex-shrink-0">{e.state === 'hidden' ? 'Réafficher' : 'Masquer'}</button>
        </div>
      ))}
    </div>
  );
}

const EMPTY = { title: '', region: 'la', category: 'concert', startAt: '', endAt: '', place: '', city: '', priceText: '', url: '', family: false, status: 'scheduled' };

function Manual() {
  const [list, setList] = useState<any[] | null>(null);
  const [form, setForm] = useState<any>(EMPTY);
  const [editing, setEditing] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const load = () => api.get('/admin/discover/events', { params: { manual: '1' } }).then(r => setList(r.data)).catch(() => setList([]));
  useEffect(() => { load(); }, []);
  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));

  async function save() {
    setMsg('');
    if (!form.title.trim()) { setMsg('Indique le titre.'); return; }
    if (!form.startAt) { setMsg('Indique la date et l’heure de début.'); return; }
    const body = { ...form, startAt: localToISO(form.startAt), endAt: form.endAt ? localToISO(form.endAt) : null };
    try {
      if (editing) await api.put(`/admin/discover/events/${editing}`, body); else await api.post('/admin/discover/events', body);
      setForm({ ...EMPTY, region: form.region }); setEditing(null); setMsg('Enregistré.'); load();
    } catch (e: any) { setMsg(e?.response?.data?.error ?? 'Erreur'); }
  }
  function edit(e: any) {
    setEditing(e.id);
    setForm({ title: e.title, region: e.region, category: e.category, startAt: isoToLocal(e.startAt), endAt: isoToLocal(e.endAt), place: e.place ?? '', city: e.city ?? '', priceText: e.priceText ?? '', url: e.url ?? '', family: e.family, status: e.status });
  }
  async function remove(id: string) { await api.delete(`/admin/discover/events/${id}`); load(); }

  return (
    <div className="space-y-3">
      <div className="bg-white rounded-xl border border-slate-200 p-3 space-y-2">
        <p className="text-sm font-medium text-slate-800">{editing ? 'Modifier l’événement' : 'Nouvel événement'}</p>
        <input className={input} value={form.title} onChange={e => set('title', e.target.value)} placeholder="Titre de l’événement" maxLength={160} />
        <div className="grid grid-cols-2 gap-2">
          <select className={input} value={form.region} onChange={e => set('region', e.target.value)}>{REGIONS.map(r => <option key={r} value={r}>{regionLabel(r)}</option>)}</select>
          <select className={input} value={form.category} onChange={e => set('category', e.target.value)}>{CATEGORIES.map(c => <option key={c} value={c}>{catLabel(c)}</option>)}</select>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-start">
          <DateTimeField value={form.startAt} onChange={v => set('startAt', v)} placeholder="Début" />
          <DateTimeField value={form.endAt} onChange={v => set('endAt', v)} placeholder="Fin (facultatif)" clearable />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input className={input} value={form.place} onChange={e => set('place', e.target.value)} placeholder="Lieu (salle, bar…)" />
          <input className={input} value={form.city} onChange={e => set('city', e.target.value)} placeholder="Ville" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input className={input} value={form.priceText} onChange={e => set('priceText', e.target.value)} placeholder="Prix (ex. CHF 20, entrée libre)" />
          <select className={input} value={form.status} onChange={e => set('status', e.target.value)}>
            <option value="scheduled">Prévu</option><option value="full">Complet</option><option value="cancelled">Annulé</option><option value="postponed">Reporté</option>
          </select>
        </div>
        <input className={input} value={form.url} onChange={e => set('url', e.target.value)} placeholder="Lien vers la page de l’organisateur (https://…)" />
        <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={form.family} onChange={e => set('family', e.target.checked)} />Adapté aux familles</label>
        {msg && <p className="text-sm text-slate-700">{msg}</p>}
        <div className="flex gap-2">
          <button onClick={save} className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold">{editing ? 'Enregistrer' : 'Publier'}</button>
          {editing && <button onClick={() => { setEditing(null); setForm(EMPTY); }} className="px-4 py-2 rounded-lg border border-slate-300 text-sm">Annuler</button>}
        </div>
      </div>
      {list?.map(e => (
        <div key={e.id} className="bg-white rounded-xl border border-slate-200 p-3 flex flex-wrap items-center gap-2">
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-slate-800">{e.title}</p>
            <p className="text-xs text-slate-500">{regionLabel(e.region)} · {dateFmt.format(new Date(e.startAt))} · {[e.place, e.city].filter(Boolean).join(', ')} · {catLabel(e.category)}{e.state !== 'published' ? ` · ${e.state}` : ''}</p>
          </div>
          <button onClick={() => edit(e)} className="text-xs text-indigo-700">Modifier</button>
          <button onClick={() => remove(e.id)} className="text-xs text-red-600">Supprimer</button>
        </div>
      ))}
    </div>
  );
}

function Places() {
  const [region, setRegion] = useState('ge');
  const [list, setList] = useState<any[] | null>(null);
  const [q, setQ] = useState('');
  const [form, setForm] = useState({ name: '', kind: 'escape', city: '', address: '', website: '' });
  const [kind, setKind] = useState<string | null>(null);
  const [src, setSrc] = useState<'all' | 'osm' | 'manual' | 'other'>('all');
  const [hiddenOnly, setHiddenOnly] = useState(false);
  const [msg, setMsg] = useState('');
  const load = () => api.get('/admin/discover/places', { params: { region } }).then(r => setList(r.data)).catch(() => setList([]));
  useEffect(() => { setList(null); load(); }, [region]);
  async function toggle(p: any) { await api.put(`/admin/discover/places/${p.id}/state`, { state: p.state === 'hidden' ? 'published' : 'hidden' }); load(); }
  async function add() {
    setMsg('');
    try { await api.post('/admin/discover/places', { ...form, region }); setForm({ name: '', kind: form.kind, city: '', address: '', website: '' }); load(); }
    catch (e: any) { setMsg(e?.response?.data?.error ?? 'Erreur'); }
  }
  async function remove(id: string) { await api.delete(`/admin/discover/places/${id}`); load(); }
  // Filtres : source (OpenStreetMap, saisie EvLY…), état, puis une catégorie à la fois (tuiles) ; la recherche donne une liste directe
  const all = list ?? [];
  const bySource = all.filter(p => src === 'all' || (src === 'manual' ? p.source?.type === 'manual' : src === 'osm' ? p.source?.type === 'osm' : !['manual', 'osm'].includes(p.source?.type)))
    .filter(p => !hiddenOnly || p.state === 'hidden');
  const searching = q.trim().length > 0;
  const shown = searching
    ? bySource.filter(p => `${p.name} ${p.city ?? ''} ${p.address ?? ''}`.toLowerCase().includes(q.trim().toLowerCase()))
    : kind ? bySource.filter(p => p.kind === kind) : [];
  const srcCount = (k: string) => all.filter(p => k === 'all' || (k === 'manual' ? p.source?.type === 'manual' : k === 'osm' ? p.source?.type === 'osm' : !['manual', 'osm'].includes(p.source?.type))).length;
  const chip = (on: boolean) => `px-2.5 py-1 rounded-full border text-xs font-medium ${on ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-200 text-slate-700'}`;
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <select value={region} onChange={e => { setRegion(e.target.value); setKind(null); }} className="text-sm border border-slate-200 rounded-lg px-2 bg-white">{REGIONS.map(r => <option key={r} value={r}>{regionLabel(r)}</option>)}</select>
        <input className={input} value={q} onChange={e => setQ(e.target.value)} placeholder="Rechercher un lieu (nom, ville, adresse)" />
      </div>
      <div className="flex flex-wrap gap-1.5 items-center">
        <span className="text-xs text-slate-500 mr-1">Source :</span>
        {([['all', 'Toutes'], ['osm', 'OpenStreetMap'], ['manual', 'Saisis par toi'], ['other', 'Autres']] as const).map(([k, l]) =>
          (k === 'other' && !srcCount('other')) ? null : <button key={k} onClick={() => setSrc(k)} className={chip(src === k)}>{l} ({srcCount(k)})</button>)}
        <label className="ml-auto flex items-center gap-1.5 text-xs text-slate-600"><input type="checkbox" checked={hiddenOnly} onChange={e => setHiddenOnly(e.target.checked)} />Masqués seulement</label>
      </div>
      <div className="bg-white rounded-xl border border-slate-200 p-3 space-y-2">
        <p className="text-sm font-medium text-slate-800">Ajouter un lieu</p>
        <div className="grid grid-cols-2 gap-2">
          <input className={input} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Nom" />
          <select className={input} value={form.kind} onChange={e => setForm({ ...form, kind: e.target.value })}>{KIND_ORDER.map(k => <option key={k} value={k}>{kindLabel(k)}</option>)}</select>
          <input className={input} value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} placeholder="Ville" />
          <input className={input} value={form.website} onChange={e => setForm({ ...form, website: e.target.value })} placeholder="Site web (https://…)" />
          <input className={`${input} col-span-2`} value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} placeholder="Adresse (Rue du Rhône 12, 1204 Genève)" />
        </div>
        {msg && <p className="text-sm text-red-600">{msg}</p>}
        <button onClick={add} className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold">Ajouter</button>
      </div>
      {list === null && <p className="text-sm text-slate-400">Chargement…</p>}

      {/* Tuiles par catégorie (comme dans l'app) */}
      {list !== null && !searching && !kind && KIND_GROUPS.map(([g, kinds]) => {
        const avail = kinds.filter(k => bySource.some(p => p.kind === k));
        if (!avail.length) return null;
        return (
          <div key={g} className="space-y-1.5">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{kindGroupLabel(g)}</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {avail.map(k => {
                const items = bySource.filter(p => p.kind === k);
                const mine = items.filter(p => p.source?.type === 'manual').length;
                const hidden = items.filter(p => p.state === 'hidden').length;
                return (
                  <button key={k} onClick={() => setKind(k)} className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-left hover:border-indigo-300 min-w-0">
                    <span className="text-lg leading-none">{KIND_EMOJI[k] ?? '📍'}</span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-sm font-semibold text-slate-800 truncate">{kindLabel(k)}</span>
                      <span className="block text-[11px] text-slate-500">{items.length} lieu{items.length > 1 ? 'x' : ''}{mine ? ` · ${mine} saisis` : ''}{hidden ? ` · ${hidden} masqués` : ''}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
      {!searching && kind && (
        <div className="flex items-center gap-2">
          <button onClick={() => setKind(null)} className="text-sm font-medium text-indigo-700">← Toutes les catégories</button>
          <p className="ml-auto text-sm font-semibold text-slate-800">{KIND_EMOJI[kind] ?? '📍'} {kindLabel(kind)} · {shown.length}</p>
        </div>
      )}
      {shown.map(p => (
        <div key={p.id} className={`bg-white rounded-xl border border-slate-200 px-3 py-2 flex items-center gap-2 ${p.state === 'hidden' ? 'opacity-50' : ''}`}>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-slate-800 truncate flex items-center gap-1.5">
              <span className="truncate">{p.name}</span>
              <span className={`flex-shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded ${p.source?.type === 'manual' ? 'bg-indigo-100 text-indigo-800' : p.source?.type === 'osm' ? 'bg-slate-100 text-slate-600' : 'bg-amber-100 text-amber-800'}`}>
                {p.source?.type === 'manual' ? 'Saisi par toi' : p.source?.type === 'osm' ? 'OpenStreetMap' : p.source?.name}
              </span>
              {p.state === 'hidden' && <span className="flex-shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-red-50 text-red-700">Masqué</span>}
            </p>
            <p className="text-xs text-slate-500 truncate">{searching ? `${kindLabel(p.kind)} · ` : ''}{p.address ?? p.city ?? '—'} · <a href={p.website} target="_blank" rel="noopener noreferrer" className="underline">{p.website}</a></p>
          </div>
          <button onClick={() => toggle(p)} className="text-xs text-indigo-700">{p.state === 'hidden' ? 'Réafficher' : 'Masquer'}</button>
          {p.source?.type === 'manual' && <button onClick={() => remove(p.id)} className="text-xs text-red-600">Supprimer</button>}
        </div>
      ))}
      {searching && !shown.length && <p className="text-sm text-slate-400">Aucun lieu.</p>}
    </div>
  );
}

function Pros() {
  const [list, setList] = useState<any[] | null>(null);
  useEffect(() => { api.get('/admin/discover/pro-interests').then(r => setList(r.data)).catch(() => setList([])); }, []);
  if (list === null) return <p className="text-sm text-slate-400">Chargement…</p>;
  if (!list.length) return <p className="text-sm text-slate-500">Personne pour l’instant.</p>;
  return (
    <div className="space-y-2">
      {list.map(p => (
        <div key={p.id} className="bg-white rounded-xl border border-slate-200 p-3">
          <p className="text-sm font-medium text-slate-800">{p.name}{p.company ? ` · ${p.company}` : ''}{p.city ? ` · ${p.city}` : ''}</p>
          <p className="text-xs text-slate-500">{p.email} · {dateFmt.format(new Date(p.createdAt))}{p.user ? ` · @${p.user.pseudo}` : ''}</p>
          {p.message && <p className="text-sm text-slate-700 mt-1 whitespace-pre-line">{p.message}</p>}
        </div>
      ))}
    </div>
  );
}
