export interface User {
  id: string;
  pseudo: string;
  // Découvrir : peut publier ses Plans en Mode annonce (accordé dans le panneau admin)
  canPublishDiscover?: boolean;
  // Organisations : peut en créer une (accordé dans le panneau admin)
  canCreateOrganisation?: boolean;
  /** Montrer son nom de famille aux membres de ses Cercles */
  showLastName?: boolean;
  firstName?: string | null;
  lastName?: string | null;
  /** Faux pour un compte créé avec Google (pas de mot de passe) */
  hasPassword?: boolean;
  status: string;
  isAdmin: boolean;
  termsAccepted: boolean;
  email: string | null;
  emailVerified: boolean;
  /** Nouvelle adresse en attente de confirmation (changement d'email) */
  pendingEmail?: string | null;
  weeklyDigestEnabled: boolean;
  /** Récapitulatif PDF par email avant la suppression des Plans gérés */
  recapEmailEnabled?: boolean;
  /** Discussions des Cercles : un push pour chaque message */
  circleChatPush?: boolean;
  availabilityPush?: boolean;
  /** Canal des notifications : push, push + email (défaut) ou email */
  notificationChannel?: NotificationChannel;
  /** Personnes masquées : leurs messages ne sont pas affichés (serveur : lib/moderation.ts) */
  blockedUserIds?: string[];
  /** Langue choisie (fr, de, it, en) ; null = pas encore choisie */
  locale?: string | null;
}

export type NotificationChannel = 'push' | 'both' | 'email';

export interface CircleMember {
  userId: string;
  circleId: string;
  role: string;
  user: User;
}

export interface CircleDeleteVote {
  userId: string;
  circleId: string;
  user: { id: string; pseudo: string };
}

export interface CircleJoinRequest {
  id: string;
  createdAt: string;
  user: { id: string; pseudo: string };
  votes: { userId: string }[];
}

export type DeletionMode = 'vote' | 'creator';
export type AdmissionMode = 'vote' | 'creator' | 'open';
export type EditMode = 'creator' | 'all';
export type PlanCreationMode = 'all' | 'creator';
export type PlanFeature = 'chat' | 'trajets' | 'votes' | 'depenses' | 'fichiers';
/** Fonctions à activer (absentes par défaut) */
export type OptionalFeature = 'benevoles' | 'taches' | 'fournisseurs' | 'deroule' | 'idees' | 'pere_noel' | 'killer' | 'equipes' | 'cagnotte' | 'mot_piege' | 'assemblee' | 'quiz' | 'capsule' | 'mystere' | 'materiel' | 'points';

export interface Circle {
  /** Dernière activité (GET /circles) : sert à l'ordre de la liste */
  lastActivityAt?: string | null;
  id: string;
  name: string;
  code: string;
  description?: string | null;
  color?: string | null;
  /** Photo de couverture 2:1 (lib/photos.ts), null = lettre colorée */
  /** Discussion du Cercle : open (tout le monde écrit), announce (créateur et organisateurs), off */
  chatMode?: 'open' | 'announce' | 'off';
  /** Message de la discussion non lu */
  chatUnseen?: boolean;
  /** Dernier message (7 derniers jours) : auteur, aperçu, date */
  chatLast?: { author: string; text: string; at: string } | null;
  /** « Je suis dispo » : fonction active, seuil pour proposer un Plan, et qui est libre (GET /circles) */
  availabilityEnabled?: boolean;
  suppliersEnabled?: boolean;
  equipmentEnabled?: boolean;
  availabilityThreshold?: number;
  dispo?: { count: number; pseudos: string[] } | null;
  photoKey?: string | null;
  /** Paramètres avancés : suppression à la majorité ou par le créateur seul */
  deletionMode?: DeletionMode;
  /** Admission : vote à la majorité, validation par le créateur, ou entrée libre avec le code */
  admissionMode?: AdmissionMode;
  /** Qui peut créer des Plans */
  planCreationMode?: PlanCreationMode;
  /** Qui peut lancer des sondages de dates (mêmes valeurs) */
  pollCreationMode?: PlanCreationMode;
  creatorId: string;
  creator: User;
  members: CircleMember[];
  /** Cercle personnel « Mes Plans » (Plan express) */
  isPersonal?: boolean;
  /** Cercle d'une Organisation (null pour un Cercle ordinaire) */
  organisation?: { id: string; name: string; fixedOrder?: boolean } | null;
  orgKind?: 'unit' | 'team' | 'auto' | null;
  orgPosition?: number;
  createdAt?: string;
  deleteVotes?: CircleDeleteVote[];
  joinRequests?: CircleJoinRequest[];
  /** Un de mes Plans dans ce Cercle a du nouveau depuis ma dernière visite */
  hasUnseen?: boolean;
  /** Sondages de dates ouverts, et ceux qui attendent ma réponse (ni vote ni « Pas disponible ») */
  pollCount?: number;
  pendingPolls?: { id: string; question: string }[];
  _count?: { plans: number };
  plans?: { id: string; title: string; eventDate?: string | null; endDate: string }[];
}

export interface PlanMember {
  userId: string;
  planId: string;
  rsvp: 'in' | 'maybe' | 'out';
  /** Personnes qui viennent avec cette réponse, la personne comprise (accompagnants, 1 par défaut) */
  partySize?: number;
  /** Arrivée dans le Plan (inchangée quand la réponse change) */
  joinedAt?: string;
  /** Dernier changement de réponse (mise en évidence, 2026-11-17) */
  rsvpAt?: string | null;
  user: User;
  /** Invité externe : membre du Plan sans être membre du Cercle */
  isGuest?: boolean;
}

export interface BringItem {
  id: string;
  label: string;
  claimedBy?: string | null;
  /** Auteur (peut retirer l'élément, comme le créateur du Plan) ; absent pour les anciens éléments */
  createdById?: string | null;
  /** Quantité facultative, en texte libre (« 3 kg ») */
  quantity?: string | null;
  planId: string;
}

export interface PollVote {
  userId: string;
  pollOptionId: string;
}

export interface PollOption {
  id: string;
  text: string;
  votes: PollVote[];
}

export interface Poll {
  id: string;
  question: string;
  anonymous: boolean;
  planId: string;
  options: PollOption[];
}

export interface PlanDeleteVote {
  userId: string;
  planId: string;
  user: { id: string; pseudo: string };
}

export interface Attachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  uploadedBy: string;
  createdAt: string;
}

export interface PlanChangeLog {
  id: string;
  field: string;
  oldValue: string | null;
  newValue: string | null;
  changedAt: string;
  changedBy?: { id: string; pseudo: string } | null;
}

export interface Plan {
  /** Qui voit les participants : tout le monde, ou le créateur et les organisateurs (Mode annonce) */
  membersVisibility?: 'all' | 'managers';
  /** La liste est réservée et la personne ne la voit pas : `members` ne contient que sa propre réponse */
  membersHidden?: boolean;
  /** Places occupées d'un Plan limité, quand la liste est masquée */
  participantCount?: number;
  /** Créateur ou organisateur : ajoute photos et fichiers même si la fonction est décochée (affiche) */
  canManageFiles?: boolean;
  /** Plan pour plusieurs Cercles : les Cercles réunis (absent sinon, et pour un invité externe) */
  circles?: { id: string; name: string; color?: string | null }[];
  /** Dernière activité (GET /circles/:id/plans) : sert à l'ordre de la liste du Cercle */
  lastActivityAt?: string | null;
  id: string;
  title: string;
  /** Onglets avec du nouveau depuis ma dernière visite (chat, infos, trajets, membres, votes, depenses) */
  unseen?: string[];
  /** Trajets, votes, dépenses : ont-ils du contenu ? (GET /plans/:id ; vide → rangé sous « + Ajouter ») */
  content?: { trajets: boolean; votes: boolean; depenses: boolean };
  /** Date de la dernière activité non vue (cloche) */
  unseenAt?: string | null;
  /** Dernière visite de chaque rubrique (mise en évidence de ce qui a changé, lib/newSince.tsx) */
  seenAt?: Record<string, string> | null;
  /** Cloche : nouveaux messages (et de qui), nouvelles réponses (et de qui) */
  unseenCounts?: { chat?: { count: number; from: string[] }; membres?: { count: number; who: string[] } };
  description: string;
  eventDate?: string | null;
  endDate: string;
  location?: string | null;
  maxParticipants?: number | null;
  /** Accompagnants permis par réponse (0 = désactivé ; absent dans la démo = désactivé) */
  companionsMax?: number;
  /** Liste d'attente (Plan complet), dans l'ordre ; `user` seulement dans le détail du Plan */
  waitlist?: { userId: string; createdAt?: string; user?: { id: string; pseudo: string; firstName?: string | null } }[];
  /** Membres des Cercles qui n'ont pas encore répondu (GET /plans/:id, lib/planPending.ts du serveur) */
  pending?: { id: string; pseudo: string; firstName?: string | null }[];
  /** Relancer ceux qui n'ont pas répondu (créateur du Plan et organisation) ; prochaine relance possible */
  canNudge?: boolean;
  nextNudgeAt?: string | null;
  deletionMode?: DeletionMode;
  /** Fonctions masquées (les données sont conservées) */
  disabledFeatures?: PlanFeature[];
  /** Fonctions activées en plus (planning des bénévoles) */
  enabledFeatures?: OptionalFeature[];
  /** Qui peut modifier les dates et le lieu (titre, description, etc. : créateur seul) */
  editMode?: EditMode;
  /** Informations importantes (après la description) */
  importantInfo?: string | null;
  /** Qui peut modifier les informations importantes (indépendant d'editMode) */
  importantInfoMode?: EditMode;
  /** Plan récurrent : weekly | biweekly | monthly (null = ne se répète pas) */
  recurrence?: 'weekly' | 'biweekly' | 'monthly' | null;
  recurrenceUntil?: string | null;
  /** Plan suivant déjà créé (« ended » : la série s'arrête là) */
  nextOccurrenceId?: string | null;
  archived: boolean;
  creatorId: string;
  creator: User;
  circleId: string;
  circle?: { id: string; name: string; color?: string | null } | null;
  members: PlanMember[];
  deleteVotes?: PlanDeleteVote[];
  polls?: Poll[];
  items?: BringItem[];
  changeLogs?: PlanChangeLog[];
  attachments?: Attachment[];
  _count?: { messages: number };
  /** Membres du Cercle pour qui le Plan est invisible (« Cacher à… », ou tous les non-choisis en « Réservé à… » : liste
   *  vide pour les autres que le créateur) */
  exclusions?: { userId: string; user: { id: string; pseudo: string } }[];
  /** « hidden » = caché aux exclusions ; « reserved » = seulement les personnes choisies (lib/planAccess.ts du serveur) */
  visibility?: 'hidden' | 'reserved';
  /** Caché pour une surprise : bandeau « Chut » */
  surprise?: boolean;
  /** Qui ajoute des photos et fichiers : tous les participants, ou le créateur et les organisateurs (Mode annonce) */
  filesMode?: 'all' | 'managers';
  /** Qui invite des personnes extérieures (lien /invitation) */
  guestInviteMode?: 'all' | 'managers' | 'none';
  /** La personne qui regarde peut créer ou partager le lien des personnes extérieures */
  canInviteGuests?: boolean;
  /** Cercle d'une Organisation : le rôle peut interdire d'écrire dans le chat */
  canWriteChat?: boolean;
  /** Liste « Tous mes plans » : Plan où je suis invité externe (nom du Cercle masqué) */
  isGuest?: boolean;
  /** Détail d'un Plan : l'utilisateur courant y est invité externe */
  viewerIsGuest?: boolean;
  /** Jeton (12 h) pour afficher les photos/fichiers via /api/attachments/:id/view */
  mediaToken?: string;
  /** Peut télécharger le récapitulatif PDF (créateur du Plan, gestionnaires du Cercle) */
  canRecap?: boolean;
  /** Supprimer les sondages : créateur, gestionnaires du Cercle, ou tous si le Plan laisse modifier dates et lieu */
  canDeletePolls?: boolean;
  /** Mode annonce : les membres peuvent y aller avec un de leurs Cercles */
  allowCirclePlans?: boolean;
  /** Détail : « Y aller avec un Cercle » est possible pour la personne */
  canGoWithCircle?: boolean;
  // Découvrir (comptes autorisés) : publication du Plan et ce qui l'empêche
  canPublishDiscover?: boolean;
  discover?: { region: string; category: string } | null;
  discoverBlocker?: 'annonce' | 'date' | 'ended' | null;
  /** Plan créé avec « Y aller avec un Cercle » : l'événement d'origine (rien de son Cercle) */
  source?: PlanSource;
}

export interface PlanSource {
  /** L'événement a été annulé ou supprimé */
  gone: boolean;
  title: string;
  eventDate?: string | null;
  endDate?: string;
  location?: string | null;
  ended?: boolean;
  /** Jeton du lien d'invitation de l'événement (absent si l'organisateur ne le permet plus) */
  token?: string | null;
}

export interface MessageReaction {
  id: string;
  emoji: string;
  userId: string;
  user: User;
}

/** Extrait du message cité par une réponse (texte limité à 160 caractères, vide s'il est supprimé) */
export interface QuotedMessage {
  id: string;
  content: string;
  deletedAt?: string | null;
  author: { id: string; pseudo: string };
  attachment?: { mimeType: string } | null;
}

export interface Message {
  id: string;
  content: string;
  createdAt: string;
  author: User;
  planId: string;
  parentId?: string | null;
  /** Message auquel celui-ci répond (affiché en citation, 2026-11-13) ; `parent` pour les réponses plus anciennes */
  quoteId?: string | null;
  quote?: QuotedMessage | null;
  parent?: QuotedMessage | null;
  /** Modifié par son auteur (dans les 15 min) */
  editedAt?: string | null;
  /** Supprimé par son auteur : contenu vide, affiché « Message supprimé » */
  deletedAt?: string | null;
  reactions?: MessageReaction[];
  _count?: { replies: number };
  /** Photo envoyée dans le chat (aussi dans l'onglet Infos) ; null si retirée depuis Infos */
  attachment?: { id: string; name: string; mimeType: string } | null;
}

export type Currency = 'CHF' | 'EUR';

export interface Expense {
  id: string;
  description: string;
  amount: number;
  currency: Currency;
  createdAt: string;
  paidById: string;
  paidBy: { id: string; pseudo: string };
  splitWith: { userId: string; user: { id: string; pseudo: string } }[];
}

export interface Reimbursement {
  id: string;
  amount: number;
  currency: Currency;
  createdAt: string;
  fromUserId: string;
  toUserId: string;
}

export interface ExpenseBalance {
  userId: string;
  pseudo: string;
  /** Un solde par devise utilisée dans le Plan (pas de conversion) */
  amounts: { currency: Currency; balance: number }[];
}

export interface SuggestedTransfer {
  fromUserId: string;
  toUserId: string;
  amount: number;
  currency: Currency;
  fromPseudo?: string;
  toPseudo?: string;
}

export interface ExpensesData {
  /** Devise proposée pour une nouvelle dépense : celle de la dernière saisie */
  defaultCurrency: Currency;
  expenses: Expense[];
  reimbursements: Reimbursement[];
  balances: ExpenseBalance[];
  suggestedTransfers: SuggestedTransfer[];
}

export interface RidePassenger {
  userId: string;
  /** Places prises, la personne comprise (1 par défaut ; covoiturage à plusieurs, 2026-12-01) */
  seats?: number;
  user: { id: string; pseudo: string };
}

export interface Ride {
  id: string;
  departure: string;
  departureAt?: string | null;
  seats: number;
  note?: string | null;
  driver: { id: string; pseudo: string };
  passengers: RidePassenger[];
}

export interface RideRequest {
  id: string;
  fromLocation: string;
  /** Places cherchées, la personne comprise */
  seats?: number;
  user: { id: string; pseudo: string };
}

export interface CirclePollVote {
  userId: string;
  user: { id: string; pseudo: string };
}

export interface CirclePollOption {
  id: string;
  label: string;
  eventDate?: string | null;
  votes: CirclePollVote[];
}

export interface CirclePoll {
  id: string;
  question: string;
  createdAt: string;
  resolvedAt?: string | null;
  /** Supprimé à cette date s'il n'a pas été converti en Plan (dernière date + 1 jour, 30 jours max) */
  expiresAt: string;
  creator: { id: string; pseudo: string };
  options: CirclePollOption[];
  /** Sondage surprise : membres du Cercle à qui il est caché */
  exclusions?: { userId: string; user: { id: string; pseudo: string } }[];
  /** Caché pour une surprise (bandeau « Chut ») plutôt que simplement réservé */
  surprise?: boolean;
  /** « Pas disponible » */
  declines?: { userId: string; user: { id: string; pseudo: string } }[];
  _count?: { messages: number };
}

export interface CirclePollMessage {
  id: string;
  content: string;
  createdAt: string;
  editedAt?: string | null;
  deletedAt?: string | null;
  author: { id: string; pseudo: string };
  /** Réactions (absentes des anciennes données de la démo) */
  reactions?: { emoji: string; userId: string }[];
}

// Planning des bénévoles : poste d'un Plan et ses inscrits
export interface VolunteerShift {
  id: string;
  title: string;
  needed: number;
  note: string | null;
  startsAt: string | null;
  endsAt: string | null;
  signups: { userId: string; user: { id: string; pseudo: string; firstName?: string | null } }[];
  /** Commentaires (« il manque du matériel ») ; absents des anciennes données de la démo */
  comments?: { id: string; content: string; createdAt: string; author: { id: string; pseudo: string; firstName?: string | null } }[];
  doneAt?: string | null;
  doneBy?: { pseudo: string } | null;
}

// Tâches de préparation d'un Plan (fonction « taches », routes/tasks.ts côté serveur)
export type TaskStatus = 'todo' | 'doing' | 'done';
export interface PlanTaskGroup { id: string; title: string; createdById: string | null }
/** Document de la rubrique Tâches (pièce jointe rangée à part, éventuellement dans un lot) */
export interface PlanTaskDoc { id: string; name: string; mimeType: string; size: number; uploadedBy: string; createdAt: string; groupId: string | null }
export interface PlanTask {
  id: string;
  title: string;
  note: string | null;
  /** « AAAA-MM-JJ » */
  dueDate: string | null;
  status: TaskStatus;
  groupId: string | null;
  createdById: string | null;
  createdAt: string;
  doneAt: string | null;
  doneBy: { pseudo: string } | null;
  assignees: { userId: string; user: { id: string; pseudo: string; firstName?: string | null } }[];
  /** Tâches qui doivent être terminées avant */
  dependsOn: string[];
  comments: { id: string; content: string; createdAt: string; author: { id: string; pseudo: string; firstName?: string | null } }[];
}

// Moment du Déroulé d'un Plan (fonction « deroule », routes/program.ts) ; start / end calculés par le serveur
export interface ProgramItem {
  id: string;
  title: string;
  durationMin: number;
  fixedStart: string | null;
  /** En même temps que les autres, sans décaler la suite (Déroulé, 2026-12-02) */
  parallel?: boolean;
  /** Programme des invités ou préparation de l'équipe (2026-12-03) ; absent = invités */
  audience?: 'guests' | 'team';
  place: string | null;
  tech: string | null;
  note: string | null;
  createdById: string | null;
  start: string | null;
  end: string | null;
  assignees: { userId: string; user: { id: string; pseudo: string; firstName?: string | null } }[];
}

// Message de la discussion d'un Cercle (effacé après 7 jours)
export interface CircleMessage {
  id: string;
  circleId: string;
  author: { id: string; pseudo: string; firstName?: string | null };
  content: string;
  imageKey: string | null;
  createdAt: string;
  editedAt?: string | null;
  deletedAt?: string | null;
  reactions: { emoji: string; userId: string }[];
  /** Annonce d'une Organisation (même identifiant dans chaque Cercle) */
  announcementId?: string | null;
  /** Organisation : photo effacée après 1 mois */
  photoExpired?: boolean;
}

// « Mes contacts » (GET /api/contacts, server/src/lib/contacts.ts)
export interface ContactCircle { id: string; name: string; color: string | null }
export interface Contact {
  id: string;
  pseudo: string;
  firstName: string | null;
  circles: ContactCircle[];
  /** Fenêtre « Inviter » : une invitation à ce Cercle attend déjà la personne */
  invited?: boolean;
}
// Fiche d'une personne (GET /api/contacts/:userId)
export interface PersonDetails {
  contact: boolean;
  circles: ContactCircle[];
  plans: { id: string; title: string; eventDate: string | null; endDate: string; circleId: string }[];
  invitable: (ContactCircle & { invited: boolean })[];
}

// « Je suis dispo » (GET /api/availability/circles/:id, server/src/lib/availability.ts)
export type AvailabilitySlot = 'now' | 'tonight';
export interface AvailabilityEntry {
  slot: AvailabilitySlot;
  tags: string[];
  note: string | null;
  minPeople?: number | null;
  createdAt: string;
  expiresAt: string;
  user: { id: string; pseudo: string; firstName: string | null };
}
