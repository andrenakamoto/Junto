import { useEffect, useRef, useState } from 'react';
import { useResync } from '../../hooks/useResync';
import { Calendar, CalendarPlus, Check, ChevronLeft, EyeOff, Flag, Gift, Hourglass, MessageSquare, Plus, SmilePlus, ThumbsDown, Trash2, Users, X } from 'lucide-react';
import { DateTimeField } from '../ui/DateTimeField';
import { formatOptionLabel, localDateTimeToISO } from './CreateCirclePollModal';
import { Circle, CirclePoll, CirclePollMessage, CirclePollOption, Plan } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { useSocketEvent } from '../../hooks/useSocketEvent';
import { displayName as firstNameOf } from '../../lib/names';
import { Avatar } from '../ui/Avatar';
import { ChatInput } from '../chat/ChatInput';
import { EMOJI_ONLY_CLASS, isEmojiOnly, renderContent } from '../chat/ChatMessage';
import { DeletedBubble, MessageEditor, OwnMessageActions, useEditWindow } from '../chat/MessageEditing';
import { CreatePlanModal } from '../plans/CreatePlanModal';
import { ReportMessageModal } from '../chat/ReportMessageModal';
import api from '../../services/api';
import { isCircleManager } from '../../lib/settings';
import { intlLocale, t } from '../../i18n';
import { optionLabel } from '../../lib/dates';
import { REACTION_EMOJIS } from '../../lib/reactions';

type Tab = 'dates' | 'chat';

const displayName = (u: { pseudo: string; firstName?: string | null }) => firstNameOf(u) ?? `@${u.pseudo}`;

interface Props {
  pollId: string;
  circle: Circle;
  onBack: () => void;
  /** Sondage supprimé, converti ou devenu inaccessible */
  onClosed: () => void;
  onPlanCreated: (plan: Plan) => void;
}

// Détail d'un sondage de dates : qui est disponible à quelle date, qui n'est pas disponible,
// qui n'a pas encore répondu, et un chat pour en discuter.
export function PollDetail({ pollId, circle, onBack, onClosed, onPlanCreated }: Props) {
  const { user } = useAuth();
  const [poll, setPoll] = useState<CirclePoll | null>(null);
  const [messages, setMessages] = useState<CirclePollMessage[]>([]);
  // Signalement en cours ; messages des personnes masquées cachés (lib/moderation.ts)
  const [reporting, setReporting] = useState<CirclePollMessage | null>(null);
  const blocked = new Set(user?.blockedUserIds ?? []);
  const visibleMessages = messages.filter(m => !blocked.has(m.author.id));
  const [tab, setTab] = useState<Tab>('dates');
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [convertOption, setConvertOption] = useState<CirclePollOption | null>(null);
  // Dates ajoutées par le créateur du sondage (null = formulaire fermé)
  const [newDates, setNewDates] = useState<string[] | null>(null);
  const [addError, setAddError] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  function loadPoll() {
    return api.get(`/circles/polls/${pollId}`)
      .then(res => {
        if (res.data.resolvedAt) { onClosed(); return; }
        setPoll(res.data);
      })
      .catch(err => { if ([403, 404].includes(err.response?.status)) onClosed(); });
  }

  function loadMessages() {
    return api.get(`/circles/polls/${pollId}/messages`).then(res => setMessages(res.data)).catch(() => {});
  }

  useEffect(() => {
    setPoll(null);
    setMessages([]);
    setTab('dates');
    setConfirmDelete(false);
    setNewDates(null);
    loadPoll();
    loadMessages();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pollId]);

  useEffect(() => {
    if (tab === 'chat') endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [tab, messages.length]);

  // Temps réel : votes / pas disponibles / suppression (circle-updated), messages (poll-message),
  // et rattrapage après une coupure de connexion.
  useSocketEvent<{ circleId: string }>('circle-updated', p => { if (p.circleId === circle.id) loadPoll(); });
  useSocketEvent<{ pollId: string; message: CirclePollMessage }>('poll-message', p => {
    if (p.pollId !== pollId) return;
    setMessages(prev => prev.some(m => m.id === p.message.id) ? prev : [...prev, p.message]);
  });
  useSocketEvent('connect', () => { loadPoll(); loadMessages(); });
  useResync(() => { loadPoll(); loadMessages(); });
  // Message modifié ou supprimé par son auteur
  const replaceMessage = (msg: CirclePollMessage) => setMessages(prev => prev.map(m => m.id === msg.id ? msg : m));
  useSocketEvent<{ pollId: string; message: CirclePollMessage }>('poll-message-updated', p => {
    if (p.pollId === pollId) replaceMessage(p.message);
  });

  if (!user) return null;
  if (!poll) {
    return <div className="flex-1 flex items-center justify-center bg-white text-sm text-slate-400">{t('common.loading')}</div>;
  }

  const isCreator = poll.creator.id === user.id;
  // Créer le Plan : le créateur du sondage s'il peut créer des Plans, ou le créateur/un organisateur
  // du Cercle (cas d'un sondage lancé par un membre alors que les Plans sont réservés)
  const isManager = isCircleManager(circle, user.id);
  const canConvert = isManager || (isCreator && circle.planCreationMode !== 'creator');
  const declines = poll.declines ?? [];
  const exclusions = poll.exclusions ?? [];
  const iDeclined = declines.some(d => d.userId === user.id);
  const excludedIds = new Set(exclusions.map(e => e.userId));
  const audience = circle.members.filter(m => !excludedIds.has(m.userId));
  const answered = new Set<string>([
    ...declines.map(d => d.userId),
    ...poll.options.flatMap(o => o.votes.map(v => v.userId)),
  ]);
  const pending = audience.filter(m => !answered.has(m.userId));
  const maxVotes = Math.max(1, ...poll.options.map(o => o.votes.length));
  const now = Date.now();
  const isPast = (o: CirclePollOption) => !!o.eventDate && new Date(o.eventDate).getTime() < now;
  const endsLabel = new Intl.DateTimeFormat(intlLocale(), { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(new Date(poll.expiresAt));
  const nameOf = (userId: string, pseudo: string) => {
    const m = circle.members.find(x => x.userId === userId);
    return m ? displayName(m.user) : `@${pseudo}`;
  };

  async function run(action: () => Promise<{ data: CirclePoll }>) {
    setBusy(true);
    try { setPoll((await action()).data); } catch { /* le rechargement temps réel corrigera */ } finally { setBusy(false); }
  }

  async function addDates() {
    const valid = (newDates ?? []).filter(Boolean);
    if (!valid.length) { setAddError(t('common.required.oneDate')); return; }
    setBusy(true); setAddError('');
    try {
      const { data } = await api.post(`/circles/polls/${pollId}/options`, { options: valid.map(d => ({ label: formatOptionLabel(d), eventDate: localDateTimeToISO(d) })) });
      setPoll(data); setNewDates(null);
    } catch (err: any) {
      setAddError(err.response?.data?.error || t('common.error'));
    } finally { setBusy(false); }
  }

  async function handleSend(content: string) {
    try {
      const { data } = await api.post(`/circles/polls/${pollId}/messages`, { content });
      setMessages(prev => prev.some(m => m.id === data.id) ? prev : [...prev, data]);
    } catch { /* message non envoyé */ }
  }

  async function handleDelete() {
    await api.delete(`/circles/polls/${pollId}`);
    onClosed();
  }

  return (
    <div className="flex-1 flex flex-col bg-white overflow-hidden short:overflow-y-auto">
      {/* En-tête */}
      <div className="px-4 md:px-6 py-4 border-b border-slate-200 flex-shrink-0">
        <div className="flex items-start gap-2">
          <button
            onClick={onBack}
            className="md:hidden p-1 -ml-1 mt-0.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors flex-shrink-0"
          >
            <ChevronLeft size={18} />
          </button>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-indigo-600 uppercase tracking-wide mb-0.5">{t('circle.poll.label')}</p>
            <h1 className="text-lg font-bold text-slate-900 leading-tight">{poll.question}</h1>
            <p className="text-xs text-slate-500 mt-1">
              {t('circle.poll.proposedBy', { pseudo: poll.creator.pseudo, answered: answered.size, total: audience.length })}
            </p>
            <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1" title={t('circle.poll.endsHint')}>
              <Hourglass size={11} className="flex-shrink-0" />
              {t('circle.poll.ends', { date: endsLabel })}
            </p>
          </div>
          {isCreator && (
            confirmDelete ? (
              <div className="flex items-center gap-1 flex-shrink-0">
                <span className="text-xs text-slate-500 mr-1">{t('circle.poll.deleteQ')}</span>
                <button onClick={handleDelete} className="text-xs px-2 py-1 rounded-lg bg-red-600 text-white">{t('common.yes')}</button>
                <button onClick={() => setConfirmDelete(false)} className="text-xs px-2 py-1 rounded-lg bg-slate-100 text-slate-600">{t('common.no')}</button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmDelete(true)}
                title={t('circle.poll.delete')}
                className="p-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors flex-shrink-0"
              >
                <Trash2 size={16} />
              </button>
            )
          )}
        </div>
        {exclusions.length > 0 && (
          <div className="mt-3 flex items-start gap-2 text-xs text-indigo-800 bg-indigo-50 border border-indigo-100 rounded-lg px-3 py-2">
            {poll.surprise !== false ? <Gift size={14} className="flex-shrink-0 mt-px" /> : <EyeOff size={14} className="flex-shrink-0 mt-px" />}
            <span>{t(poll.surprise !== false ? 'circle.pollSurprise' : 'circle.pollHidden', { names: exclusions.map(e => `@${e.user.pseudo}`).join(', ') })}</span>
          </div>
        )}
      </div>

      {/* Onglets */}
      <div className="flex border-b border-slate-200 flex-shrink-0 bg-white short:sticky short:top-0 short:z-10">
        {([['dates', Calendar, t('circle.poll.dates')], ['chat', MessageSquare, messages.length ? t('circle.poll.chatCount', { count: messages.length }) : t('circle.poll.chat')]] as const).map(([key, Icon, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex-1 flex items-center justify-center gap-1.5 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
              tab === key ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <Icon size={14} />{label}
          </button>
        ))}
      </div>

      {tab === 'dates' && (
        <div className="flex-1 overflow-y-auto px-4 md:px-6 py-4 space-y-5 bg-slate-50 short:flex-none short:overflow-visible">
          <div className="space-y-2">
            {poll.options.map(opt => {
              const iVoted = opt.votes.some(v => v.userId === user.id);
              const pct = Math.round((opt.votes.length / maxVotes) * 100);
              const past = isPast(opt);
              return (
                <div key={opt.id} className={`bg-white rounded-xl border p-3 ${past ? 'opacity-50' : ''} ${iVoted ? 'border-emerald-300' : 'border-slate-200'}`}>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => run(() => api.post(`/circles/polls/options/${opt.id}/vote`))}
                      disabled={busy || past}
                      title={past ? t('circle.poll.pastDate') : iVoted ? t('circle.poll.removeAvailability') : t('circle.poll.available')}
                      className={`w-6 h-6 rounded-md border flex items-center justify-center flex-shrink-0 transition-colors disabled:opacity-50 ${
                        iVoted ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-300 hover:border-emerald-400'
                      }`}
                    >
                      {iVoted && <Check size={14} />}
                    </button>
                    <span className="flex-1 text-sm font-medium text-slate-800">
                      {optionLabel(opt)}
                      {past && <span className="ml-2 text-xs font-normal text-slate-500">{t('circle.poll.pastDate')}</span>}
                    </span>
                    <span className="text-sm font-bold text-slate-700">{opt.votes.length}</span>
                    {canConvert && !past && (
                      <button
                        onClick={() => setConvertOption(opt)}
                        title={t('circle.poll.createPlanWith')}
                        className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-indigo-600 hover:bg-indigo-50 transition-colors flex-shrink-0"
                      >
                        <CalendarPlus size={14} />
                        <span className="hidden sm:inline">{t('circle.poll.createPlan')}</span>
                      </button>
                    )}
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden mt-2">
                    <div className="h-full bg-emerald-400 rounded-full transition-all" style={{ width: `${opt.votes.length ? pct : 0}%` }} />
                  </div>
                  {opt.votes.length > 0 && (
                    <p className="text-xs text-slate-500 mt-1.5">
                      {opt.votes.map(v => nameOf(v.userId, v.user.pseudo)).join(', ')}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {isCreator && (newDates ? (
            <div className="bg-white rounded-xl border border-indigo-200 p-3 space-y-2">
              <p className="text-sm font-medium text-slate-800">{t('circle.poll.addDates')}</p>
              {newDates.map((d, i) => (
                <div key={i} className="flex gap-2">
                  <DateTimeField value={d} onChange={v => setNewDates(newDates.map((x, j) => j === i ? v : x))}
                    openAt={newDates.find(Boolean) || poll.options.find(o => o.eventDate)?.eventDate?.slice(0, 16)} className="flex-1 min-w-0" />
                  {newDates.length > 1 && (
                    <button type="button" onClick={() => setNewDates(newDates.filter((_, j) => j !== i))} className="text-slate-400 hover:text-red-500 p-1"><X size={15} /></button>
                  )}
                </div>
              ))}
              {poll.options.length + newDates.length < 12 && (
                <button type="button" onClick={() => setNewDates([...newDates, ''])} className="flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-700 font-medium">
                  <Plus size={13} />{t('circle.createPoll.addDate')}
                </button>
              )}
              <p className="text-xs text-slate-500">{t('circle.poll.addDatesHint')}</p>
              {addError && <p className="text-xs text-red-500">{addError}</p>}
              <div className="flex gap-2">
                <button onClick={addDates} disabled={busy || !newDates.some(Boolean)} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50">{t('circle.poll.addDatesConfirm')}</button>
                <button onClick={() => { setNewDates(null); setAddError(''); }} className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-600 text-sm">{t('common.cancel')}</button>
              </div>
            </div>
          ) : poll.options.length < 12 && (
            <button onClick={() => setNewDates([''])} className="w-full flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-dashed border-indigo-300 text-sm font-medium text-indigo-600 hover:bg-indigo-50 transition-colors">
              <Plus size={15} />{t('circle.poll.addDates')}
            </button>
          ))}

          <button
            onClick={() => run(() => api.post(`/circles/polls/${pollId}/decline`))}
            disabled={busy}
            className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors disabled:opacity-50 ${
              iDeclined
                ? 'bg-amber-50 border-amber-300 text-amber-800'
                : 'bg-white border-slate-200 text-slate-600 hover:border-amber-300 hover:text-amber-700'
            }`}
          >
            <ThumbsDown size={15} />
            {iDeclined ? t('circle.poll.declinedCancel') : t('circle.poll.decline')}
          </button>

          <PeopleGroup
            title={t('circle.poll.notInterested')}
            tone="amber"
            people={declines.map(d => nameOf(d.userId, d.user.pseudo))}
            empty={t('circle.poll.nobodyYet')}
          />
          <PeopleGroup
            title={t('circle.poll.notAnswered')}
            tone="slate"
            people={pending.map(m => displayName(m.user))}
            empty={t('circle.poll.everyone')}
          />
        </div>
      )}

      {tab === 'chat' && (
        <div className="flex-1 flex flex-col overflow-hidden short:flex-none short:overflow-visible">
          <div className="flex-1 overflow-y-auto px-4 md:px-6 py-4 space-y-3 bg-slate-50 short:flex-none short:overflow-visible">
            {visibleMessages.length === 0 ? (
              <div className="text-center text-slate-400 text-sm pt-12">
                {t('circle.poll.noMessage')}
                <p className="text-xs mt-1">{t('circle.poll.kept')}</p>
              </div>
            ) : visibleMessages.map(m => (
              <PollChatMessage
                key={m.id}
                message={m}
                isMe={m.author.id === user.id}
                userId={user.id}
                onReact={emoji => api.post(`/circles/polls/messages/${m.id}/reactions`, { emoji }).then(r => replaceMessage(r.data)).catch(() => {})}
                onReport={() => setReporting(m)}
                onEdit={content => api.put(`/circles/polls/messages/${m.id}`, { content }).then(r => replaceMessage(r.data)).catch(() => {})}
                onDelete={() => api.delete(`/circles/polls/messages/${m.id}`).then(r => replaceMessage(r.data)).catch(() => {})}
              />
            ))}
            <div ref={endRef} />
          </div>
          <ChatInput draftKey={`poll:${pollId}`} onFocus={() => [100, 400].forEach(ms => setTimeout(() => endRef.current?.scrollIntoView({ block: 'end' }), ms))} onSend={handleSend} members={audience.map(m => ({ pseudo: m.user.pseudo }))} />
        </div>
      )}

      {reporting && (
        <ReportMessageModal kind="poll" messageId={reporting.id} author={reporting.author} onClose={() => setReporting(null)} />
      )}

      {convertOption && (
        <CreatePlanModal
          circleId={circle.id}
          circleMembers={circle.members}
          fromPoll={{
            pollId: poll.id,
            optionId: convertOption.id,
            suggestedTitle: poll.question,
            suggestedEventDateISO: convertOption.eventDate,
            excludedUserIds: exclusions.map(e => e.userId),
            surprise: poll.surprise !== false,
          }}
          onClose={() => setConvertOption(null)}
          onCreated={plan => { setConvertOption(null); onPlanCreated(plan); }}
        />
      )}
    </div>
  );
}

function PeopleGroup({ title, tone, people, empty }: { title: string; tone: 'amber' | 'slate'; people: string[]; empty: string }) {
  const chip = tone === 'amber' ? 'bg-amber-100 text-amber-800' : 'bg-slate-200 text-slate-700';
  return (
    <div>
      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5 flex items-center gap-1.5">
        <Users size={11} />{title} {people.length > 0 && `(${people.length})`}
      </p>
      {people.length === 0
        ? <p className="text-xs text-slate-400 italic">{empty}</p>
        : (
          <div className="flex flex-wrap gap-1.5">
            {people.map((p, i) => <span key={i} className={`text-xs px-2.5 py-1 rounded-full font-medium ${chip}`}>{p}</span>)}
          </div>
        )}
    </div>
  );
}

// Message du chat d'un sondage, modifiable / supprimable par son auteur pendant 15 minutes
function PollChatMessage({ message: m, isMe, userId, onReact, onEdit, onDelete, onReport }: {
  message: CirclePollMessage; isMe: boolean; userId: string; onReact: (emoji: string) => void;
  onEdit: (content: string) => void; onDelete: () => void; onReport: () => void;
}) {
  const [editing, setEditing] = useState(false);
  // Réactions (liste commune, lib/reactions.ts) : un toucher ailleurs referme la liste
  const [picker, setPicker] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!picker) return;
    const close = (e: PointerEvent) => { if (!pickerRef.current?.contains(e.target as Node)) setPicker(false); };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [picker]);
  const groups = new Map<string, string[]>();
  for (const r of m.reactions ?? []) groups.set(r.emoji, [...(groups.get(r.emoji) ?? []), r.userId]);
  const editable = useEditWindow(m.createdAt, m.deletedAt, isMe);
  const time = new Intl.DateTimeFormat(intlLocale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(m.createdAt))
    + (m.editedAt && !m.deletedAt ? t('chat.message.edited') : '');
  return (
    <div className={`flex gap-3 ${isMe ? 'flex-row-reverse' : ''}`}>
      {!isMe && <Avatar pseudo={m.author.pseudo} size="sm" person={{ userId: m.author.id, pseudo: m.author.pseudo }} />}
      <div className={`max-w-xs lg:max-w-md flex flex-col gap-1 ${isMe ? 'items-end' : 'items-start'}`}>
        <div className="flex items-center gap-2">
          {!isMe && <span className="text-xs font-semibold text-slate-600">{m.author.pseudo}</span>}
          <span className="text-xs text-slate-400">{time}</span>
        </div>
        {m.deletedAt ? (
          <DeletedBubble isMe={isMe} />
        ) : editing ? (
          <MessageEditor initial={m.content} onCancel={() => setEditing(false)} onSave={text => { setEditing(false); onEdit(text); }} />
        ) : (
          isEmojiOnly(m.content) ? <div className={EMOJI_ONLY_CLASS}>{m.content}</div> : (
          <div className={`px-4 py-2 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap break-words ${
            isMe ? 'bg-indigo-600 text-white rounded-tr-sm' : 'bg-white text-slate-800 border border-slate-200 rounded-tl-sm shadow-sm'
          }`}>
            {renderContent(m.content, isMe)}
          </div>)
        )}
        {!m.deletedAt && groups.size > 0 && (
          <div className="flex flex-wrap gap-1">
            {[...groups].map(([emoji, ids]) => (
              <button key={emoji} type="button" onClick={() => onReact(emoji)}
                className={`px-1.5 py-0.5 rounded-full text-xs border ${ids.includes(userId) ? 'bg-indigo-50 border-indigo-300' : 'bg-white border-slate-200'}`}>
                {emoji} {ids.length}
              </button>
            ))}
          </div>
        )}
        {!m.deletedAt && !editing && (picker ? (
          <div ref={pickerRef} className="grid grid-cols-8 gap-0.5 bg-white border border-slate-200 rounded-2xl p-1.5 shadow-lg">
            {REACTION_EMOJIS.map(e => (
              <button key={e} type="button" onClick={() => { setPicker(false); onReact(e); }} aria-label={t('chat.message.reactWith', { emoji: e })}
                className="text-2xl leading-none w-9 h-9 flex items-center justify-center rounded-full hover:bg-slate-100 hover:scale-110 active:scale-95 transition-transform">{e}</button>
            ))}
          </div>
        ) : (
          <button type="button" onClick={() => setPicker(true)} title={t('circle.chat.react')} className="text-slate-400 hover:text-indigo-600"><SmilePlus size={13} /></button>
        ))}
        {editable && !editing && <OwnMessageActions onEdit={() => setEditing(true)} onDelete={onDelete} />}
        {!isMe && !m.deletedAt && (
          <button onClick={onReport} title={t('chat.message.reportTitle')} className="flex items-center gap-1 text-xs text-slate-300 hover:text-red-500 transition-colors">
            <Flag size={11} /> {t('chat.message.report')}
          </button>
        )}
      </div>
    </div>
  );
}
