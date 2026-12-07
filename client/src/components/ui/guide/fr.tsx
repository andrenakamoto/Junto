import { L, P, type Group, type GuideText } from './parts';

// Guide d'utilisation en français. À tenir à jour (dans les 4 langues) à chaque nouvelle fonction.
const groups: Group[] = [
  {
    title: 'Les bases',
    topics: [
      {
        id: 'discussion', emoji: '💬', title: 'Discussion du Cercle', summary: 'Parler entre deux sorties, sans tout mélanger',
        body: <>
          <P>Chaque Cercle peut avoir sa <strong>Discussion</strong> : la carte « 💬 Discussion » en haut de la liste des événements. On y parle de
            tout ce qui n'est pas encore une sortie (« Quelqu'un dispo samedi ? »). Les messages <strong>disparaissent au bout de 7 jours</strong> (dans une Organisation : 3 mois, et 1 mois pour les photos) :
            ce qui compte va dans un événement.</P>
          <P><strong>Faire un événement</strong> sous un message ouvre « Créer un événement » avec ce message en titre. Réactions, photos et mentions
            @pseudo comme dans le chat d'un événement.</P>
          <P>Le créateur et les organisateurs choisissent dans les réglages du Cercle : <strong>Ouverte</strong> (tout le monde écrit),{' '}
            <strong>Annonces</strong> (eux seuls écrivent, les autres réagissent) ou <strong>Désactivée</strong>. Notifications : un point
            orange et un push à chaque message (tu peux les limiter aux messages qui te mentionnent dans Notifications).</P>
        </>,
      },
      {
        id: 'vocabulaire', emoji: '🧭', title: 'Cercle, événement, Chat', summary: 'Les trois mots à connaître',
        body: <>
          <P>Un <strong>Cercle</strong> est ton groupe : amis, famille, collègues, club, association. Un <strong>événement</strong> est
            un événement précis dans un Cercle (« Resto vendredi ? », « Loto annuel »). Chaque événement a son propre{' '}
            <strong>Chat</strong> et ses rubriques : un anniversaire et un apéro ne se mélangent jamais.</P>
          <P>À gauche : <strong>« + Créer »</strong> (un événement, un sondage de dates, un Cercle, ou rejoindre un Cercle), puis{' '}
            <strong>« Tous mes événements »</strong> (par date, en liste ou en <strong>calendrier</strong>), « Découvrir » et tes Cercles.
            Cercles et événements d'un Cercle sont triés par dernière activité.</P>
        </>,
      },
      {
        id: 'cercle', emoji: '👥', title: 'Créer, rejoindre, inviter dans un Cercle', summary: 'Code d’accès, lien, QR code ou invitation',
        body: <>
          <P><strong>« Créer un Cercle »</strong> sous « Mes Cercles » (nom, description, couleur). <strong>« Rejoindre un Cercle »</strong>{' '}
            avec son <strong>code d'accès</strong>, un lien ou un QR code. Si tu as déjà un compte, un membre peut aussi t'inviter
            par pseudo ou email : l'invitation arrive dans la cloche 🔔.</P>
          <P>Selon le Cercle, une demande est acceptée par les <strong>organisateurs</strong> (par défaut), par un vote à la
            majorité des membres, ou tout de suite. En mode vote, personne ne peut refuser seul.</P>
          <P>La liste des membres s'ouvre en touchant « N membres » sur le Cercle ou le bouton <strong>« Membres »</strong> en haut de ses événements (les autres actions du Cercle sont dans le menu ⋯) : qui est en
            ligne, rôles, bouton « Inviter ».</P>
        </>,
      },
      {
        id: 'contacts', emoji: '📇', title: 'Mes contacts', summary: 'Toutes les personnes de tes Cercles, au même endroit',
        body: <>
          <P>Le bouton <strong>« Contacts »</strong> (dans le menu ☰ en bas de la liste des Cercles) réunit toutes les personnes
            avec qui tu partages un Cercle, avec leurs Cercles en commun. Recherche par prénom ou pseudo ; toucher un Cercle l'ouvre.</P>
          <P>Toucher une personne ouvre sa <strong>fiche</strong> : Cercles et événements à venir en commun, <strong>« Faire un événement »</strong>{' '}
            dans un Cercle en commun, et <strong>« Inviter »</strong> dans un de tes autres Cercles. La même fiche s'ouvre en touchant
            un avatar (membres, chat).</P>
          <P>Dans « Inviter » d'un Cercle, <strong>« Parmi mes contacts »</strong> propose les membres de tes autres Cercles : coche-les
            et invite-les d'un coup. Tu ne vois que des personnes que tu vois déjà dans tes Cercles (prénom et pseudo) ; celles
            que tu as masquées n'apparaissent pas.</P>
        </>,
      },
      {
        id: 'decouvrir', emoji: '🧭', title: 'Découvrir', summary: 'Les sorties près de chez toi, et y aller à plusieurs',
        body: <>
          <P>Le bouton <strong>« Découvrir »</strong> (à côté de « Tous mes événements ») montre les événements des 14 prochains jours et des
            <strong> idées de sorties</strong> (escape games, bowling, musées, restaurants par spécialité…) partout en <strong>Suisse</strong> et en <strong>France</strong> (en France, les idées de sorties d’un coin regardé pour la première fois arrivent après quelques minutes).
            Choisis le lieu (une ville, un village ou « Autour de moi ») et le rayon (10, 25 ou 50 km), filtre par jour ou par catégorie, ou cherche un mot (« salsa », « concert »…). Le bouton <strong>« Carte »</strong> montre tout sur la carte (swisstopo en Suisse, IGN en France) ; touche une épingle pour voir le lieu. Sur un lieu aussi, « Y aller avec un Cercle » propose un événement (la date reste à choisir).</P>
          <P>Sur un événement, <strong>« Y aller avec un Cercle »</strong> ouvre un événement déjà rempli (titre, date, lieu, lien) dans le
            Cercle de ton choix ; <strong>« Plus d'infos »</strong> ouvre le site de l'organisateur ou de l'agenda d'où vient l'annonce.</P>
          <P>Les annonces viennent d'agendas publics (par exemple celui de la Ville de Genève) et de l'équipe EvLY.
            <strong> Elles peuvent contenir des erreurs</strong> : vérifie toujours sur le site de l'organisateur, et utilise
            « Signaler une erreur » si quelque chose ne va pas. Découvrir est aussi visible sans compte, sur evly.ch/sorties.</P>
          <P><strong>« Poster un événement public »</strong> arrive prochainement pour les organisateurs : laisse tes coordonnées pour être prévenu. Les comptes déjà autorisés par EvLY publient un événement en <strong>Mode annonce</strong> avec <strong>« Publier dans Découvrir »</strong> (menu ⋮ ou icône 🧭 de l’événement) : l'annonce suit l’événement, et chacun peut <strong>« S'inscrire »</strong> par son lien d'invitation.</P>
        </>,
      },
      {
        id: 'dispo', emoji: '🟢', title: '« Je suis dispo »', summary: 'Dire qu’on est libre, et en faire un événement',
        body: <>
          <P>Dans un Cercle, <strong>« Je suis dispo »</strong> (le bouton vert, à côté de « Discussion ») : <strong>maintenant</strong> (pendant 3 heures) ou{' '}
            <strong>ce soir</strong>, avec si tu veux une activité (🍻 Apéro, 🍕 Manger, 🎬 Ciné…) et un petit mot. Tu peux le dire dans
            plusieurs Cercles à la fois. Les membres sont prévenus, et la carte du Cercle affiche « 🟢 3 dispo ».</P>
          <P>Dès que <strong>assez de personnes sont dispo</strong> (3 par défaut), <strong>« Lancer un événement »</strong> propose un événement
            tout prêt (« Apéro ce soir 🍻 », heure proposée) ; les dispos s'effacent ensuite. Tout disparaît aussi tout seul à la fin du
            moment choisi.</P>
          <P>Dans la fenêtre, <strong>« Événement proposé dès »</strong> reprend le nombre du Cercle ; tu peux le changer pour ta dispo (par exemple « dès 2 » si un tête-à-tête te suffit).</P>
          <P>La fonction est <strong>désactivée par défaut</strong> : le créateur et les organisateurs l’activent ou la coupent et choisissent le nombre de personnes dans les paramètres
            du Cercle. Pour ne plus être prévenu : Notifications → « Dispo de mes Cercles ».</P>
        </>,
      },
      {
        id: 'plan', emoji: '📅', title: 'Créer et modifier un événement', summary: 'Titre, date, lieu, limite, fonctions',
        body: <>
          <P>Le plus rapide : <strong>« + Créer » › Événement simple</strong>, tout en haut de la liste des Cercles. Tu remplis l’événement, puis tu
            choisis <strong>avec qui</strong> : un de tes Cercles, ou <strong>« Juste un lien »</strong> (tu invites qui tu veux, même sans
            l'app). Lieu pas encore choisi ? Coche <strong>« À définir »</strong> et ajoute-le plus tard. Une fois l’événement créé, touche
            <strong>« Inviter »</strong> en haut de l’événement pour envoyer le lien. Dans l’événement, Trajets, Votes et Dépenses n'apparaissent que s'ils servent : sinon, touche
            <strong>« + Ajouter »</strong>.</P>
          <P><strong>« Créer un événement »</strong> en bas de la liste des événements : titre, description, date, lieu, limite de participants,{' '}
            <strong>informations importantes</strong> (encadré bien visible). La <strong>date de fin est obligatoire</strong> : le
            Événement passe alors en lecture seule, puis il est supprimé 24 h plus tard (3 semaines au plus après son début). Les membres du Cercle sont prévenus.</P>
          <P>Le créateur modifie son événement avec le crayon ; il peut laisser tout le monde changer les dates et le lieu, ou les
            informations importantes. Chaque changement est gardé dans l'<strong>historique</strong>.</P>
          <P>Dans <strong>« Paramètres avancés »</strong>, la liste <strong>« Fonctions de l’événement »</strong> est rangée par catégorie
            (Échanger, Organiser, Fêter et offrir, Jouer) : décoche ce dont tu n'as pas besoin, coche les fonctions à activer
            (planning, assemblée, cagnotte, jeux…). Modifiable ensuite avec l'icône réglages de l’événement.</P>
        </>,
      },
      {
        id: 'types', emoji: '✨', title: 'Événement simple ou modèle', summary: 'Des modèles déjà réglés : surprise, Père Noël secret, assemblée…',
        body: <>
          <P>Dans un Cercle, <strong>« Créer »</strong> propose <strong>Événement simple</strong> (l’essentiel en 30 secondes),
            <strong> Partir d’un modèle</strong> et <strong>Proposer des dates</strong>. Un modèle arrive déjà réglé pour son usage :</P>
          <P>🎂 <strong>Surprise</strong> (tu choisis pour qui : l’événement lui est caché, cagnotte activée) · 🎅 <strong>Père Noël secret (Secret Santa)</strong>
            (du 24 au 31 décembre ; une fois les cadeaux échangés, la révélation termine l’événement le soir même) · 🗳️ <strong>Assemblée</strong>
            (créateur et organisateurs du Cercle) · 📋 <strong>Organisation à plusieurs</strong> (planning des tâches) · 📣 <strong>Annonce</strong>
            (Mode annonce) · 🔁 <strong>Cours</strong> (chaque semaine, 1 h 30) · 🎲 <strong>Soirée jeux</strong> (tu choisis les jeux) ·
            🧳 <strong>Week-end ou voyage</strong> (sur plusieurs jours).</P>
          <P>Tout reste modifiable : dans « Plus d'options » avant de créer, puis dans « Modifier ».</P>
        </>,
      },
      {
        id: 'repondre', emoji: '✋', title: 'Répondre et liste d’attente', summary: 'Je suis in · Peut-être · Absent(e)',
        body: <>
          <P>Rejoindre un événement, c'est donner ton accord : <strong>Je suis in</strong>, <strong>Peut-être</strong> ou{' '}
            <strong>Absent(e)</strong>, visible de tous les participants. Les autres sont prévenus quand quelqu'un arrive ou se
            désiste.</P>
          <P><strong>Liste d'attente</strong> : un événement avec une limite est complet quand les « Je suis in » et « Peut-être »
            l'atteignent. Inscris-toi en attente : dès qu'une place se libère, tu es inscrit(e) automatiquement, dans l'ordre,
            et prévenu(e). Ta position s'affiche sur la carte (« En attente n°2 »).</P>
          <P><strong>Rubrique Membres</strong> : les réponses par groupe (Je suis in, Peut-être, liste d'attente, Absent(e)) et les
            membres du Cercle qui n'ont <strong>pas encore répondu</strong> ; toucher un chiffre du résumé n'affiche que ce groupe. Le
            créateur de l’événement et les organisateurs peuvent <strong>relancer</strong> ceux qui n'ont pas répondu, une fois par jour.</P>
          <P><strong>Accompagnants</strong> : sur ta ligne de la rubrique Membres (ou sous tes réponses en Mode annonce, et sur la page
            d’invitation sans compte), indique combien vous serez, toi compris (1 par défaut). Le total s’affiche en haut de la rubrique,
            et les places d’un événement limité comptent tout le monde. Le créateur peut le corriger pour quelqu’un, changer le maximum (5
            accompagnants par défaut) ou désactiver les accompagnants dans « Participants ».</P>
        </>,
      },
      {
        id: 'sondage-dates', emoji: '🗓️', title: 'Sondage de dates', summary: 'Trouver la date avant de créer l’événement',
        body: <>
          <P>Dans un Cercle, <strong>« Créer » › « Proposer des dates »</strong> : chacun coche toutes les dates qui lui vont, ou « Pas
            disponible ». Le sondage a son chat. Quand une date se dégage, <strong>« Créer l’événement »</strong> le transforme en
            Événement (la conversation suit). Son créateur peut <strong>ajouter des dates</strong> en cours de route : ceux qui ont
            déjà répondu sont prévenus.</P>
          <P>Il se termine le lendemain de la dernière date proposée, 30 jours au plus ; son créateur reçoit un rappel la veille.</P>
        </>,
      },
      {
        id: 'recurrent', emoji: '🔁', title: 'Événements récurrents', summary: 'Chaque semaine, toutes les 2 semaines, chaque mois',
        body: <>
          <P>À la création, choisis <strong>« Répéter »</strong> : chaque semaine, toutes les 2 semaines ou chaque mois, avec « Jusqu'au » facultatif. Dès que la date
            est passée, l’événement suivant est créé avec les mêmes infos et réglages, réponses remises à zéro. Sondages, matchs et roues sont repris sans les votes : chacun revote. Menu de l’événement :{' '}
            <strong>« Annuler cette fois »</strong> ou <strong>« Arrêter la répétition »</strong>.</P>
        </>,
      },
      {
        id: 'surprise', emoji: '🤫', title: 'Qui voit cet événement (surprise, réservé)', summary: 'Cacher un événement à certaines personnes, ou le réserver à quelques-unes',
        body: <P>Dans <strong>Plus d'options › Participants › Qui voit cet événement ?</strong> : <strong>« Cacher à… »</strong> (pour
          ces personnes, l’événement n'existe pas : ni liste, ni notification, ni email) ou <strong>« Réservé à… »</strong> (seules
          les personnes choisies le voient, par exemple le comité d'une association ; celles qui rejoignent le Cercle plus tard
          ne le voient pas non plus). Pour un anniversaire, coche <strong>« C'est une surprise »</strong> : les autres voient un
          bandeau « Chut, ne dis rien ! ». Même chose pour les sondages de dates.</P>,
      },
      {
        id: 'plusieurs-cercles', emoji: '🔗', title: 'Événement pour plusieurs Cercles', summary: 'Un même événement pour plusieurs groupes',
        body: <P>Si tu es créateur ou organisateur de plusieurs Cercles (une école, un club avec plusieurs groupes), coche
          <strong> « Événement pour plusieurs Cercles »</strong> dans « Participants » à la création : l’événement apparaît dans chaque Cercle
          choisi, avec un seul chat et une seule liste de participants. Les Cercles ne se changent plus ensuite. Avant de
          rejoindre, chacun est prévenu que des personnes d'autres Cercles verront son prénom et son pseudo.</P>,
      },
      {
        id: 'annonce', emoji: '📣', title: 'Mode annonce', summary: 'Informer et savoir qui vient (spectacle, cours…)',
        body: <P>À la création, dans <strong>Fonctions › Organiser</strong>, coche <strong>« Mode annonce »</strong> : toutes les fonctions sont décochées et la liste des
          participants est réservée au créateur et aux organisateurs. Les participants voient les infos, l'affiche et les
          documents, et répondent ; ils ne voient que leur propre réponse (et les places restantes si l’événement est limité). Le
          créateur et les organisateurs ajoutent l'affiche (photos en grand en haut des infos) et les documents ; les participants
          n'en ajoutent pas (règle « Qui ajoute des photos et fichiers », dans Règles, valable pour tout événement).</P>,
      },
      {
        id: 'allerAvec', emoji: '🎟️', title: 'Y aller avec un Cercle', summary: 'Aller à un événement avec ses amis',
        body: <>
          <P>Dans un événement en Mode annonce (un gala, une soirée…), le bouton <strong>« Y aller avec un Cercle »</strong> crée un événement
            dans un de tes Cercles, déjà rempli avec le titre, les dates et le lieu. Tes amis s'y organisent : qui vient, chat,
            trajets.</P>
          <P>L’événement des amis montre une carte <strong>« Événement »</strong> avec le bouton « S'inscrire à l'événement » : chacun
            s'inscrit lui-même, les places de l'organisateur sont respectées. Répondre dans l’événement des amis n'inscrit pas à
            l'événement. L'organisateur peut couper cette possibilité dans les Règles de l’événement.</P>
        </>,
      },
      {
        id: 'invites', emoji: '🔗', title: 'Inviter quelqu’un d’extérieur', summary: 'Un lien vers un seul événement, avec ou sans compte',
        body: <>
          <P>Dans un événement, <strong>Inviter</strong> → « Lien de l’événement » : un lien à partager (WhatsApp, SMS, QR code). La personne voit{' '}
            <strong>cet événement seulement</strong>, rien d'autre du Cercle. La règle <strong>« Qui invite des personnes extérieures »</strong>
            (Règles de l’événement) dit qui peut le partager : tous les participants, le créateur et les organisateurs, ou personne. Dans un
            Cercle, <strong>Inviter</strong> propose le code et le lien du Cercle, selon sa règle d'admission.</P>
          <P>Sans compte, elle peut répondre avec son <strong>prénom</strong> (in, peut-être, je passe). Si elle crée un compte
            ensuite, ses réponses la suivent.</P>
          <P>Hors d'un Cercle, <strong>« Organiser une sortie »</strong> (page de connexion) crée un événement en 30 secondes, même sans
            compte, rangé dans ton Cercle personnel « Mes événements ».</P>
        </>,
      },
    ],
  },
  {
    title: 'Dans un événement',
    topics: [
      {
        id: 'fiche', emoji: '📱', title: 'La fiche de l’événement', summary: 'Cartes sur téléphone, onglets sur grand écran',
        body: <>
          <P>Sur téléphone, la fiche montre une <strong>carte par rubrique</strong> (Chat, Infos, Trajets, Membres, Votes,
            Dépenses et fonctions activées). Un point orange signale du nouveau. Retour : flèche, bouton retour ou glisser
            depuis le bord gauche. En bas, la <strong>barre d'actions</strong> : Inviter, Photos, Agenda, Story et Récap.</P>
          <P>Sur ordinateur et tablette, les rubriques sont des onglets.</P>
        </>,
      },
      {
        id: 'en-bref', emoji: '✨', title: 'En bref', summary: 'Ta synthèse de l’événement en un coup d’œil',
        body: <>
          <P>Le bouton <strong>En bref</strong> (sur la carte de l’événement, dans la liste des événements) résume l’événement, sans avoir à l’ouvrir, <strong>pour
            toi</strong> : date, lieu, qui vient, informations importantes, ton trajet, ce que tu apportes, ce que tu dois ou ce
            qu’on te doit, ta cagnotte, tes postes du planning et ce qui attend ta réponse. Touche une ligne pour ouvrir la
            rubrique.</P>
          <P><strong>Copier le résumé</strong> copie un texte à envoyer à quelqu’un (date, lieu, qui vient, places libres, ce
            qui manque), avec un lien pour répondre, même sans compte. Rien de personnel n’y figure. Réservé aux réponses
            « Je suis in » et « Peut-être ».</P>
        </>,
      },
      {
        id: 'chat', emoji: '💬', title: 'Chat', summary: 'Mentions, réactions, photos, messages vocaux',
        body: <>
          <L items={[
            <><strong>@pseudo</strong> pour mentionner quelqu'un (notifié même en mode silencieux).</>,
            <>Réactions emoji et <strong>réponses</strong> : « Répondre » sous un message (même une réponse) le cite au-dessus de ta réponse, toucher la citation remonte au message d’origine ; sur téléphone, touche un message pour réagir.</>,
            <><strong>Photos</strong> (appareil photo ou galerie) et <strong>messages vocaux</strong> (bouton micro, 2 minutes au plus).</>,
            <>Modifier ou supprimer ton message pendant <strong>15 minutes</strong> ; la photo que tu as envoyée se supprime à tout moment.</>,
            <><strong>Signaler</strong> un message à l'équipe EvLY, ou <strong>masquer</strong> une personne (ses messages et notifications disparaissent pour toi).</>,
          ]} />
        </>,
      },
      {
        id: 'infos', emoji: '📋', title: 'Infos, photos et fichiers', summary: 'Informations importantes, galerie, documents',
        body: <P>L'onglet <strong>Infos</strong> regroupe la description, les <strong>informations importantes</strong>, les
          fichiers et la galerie photo. <strong>« Télécharger toutes les photos »</strong> récupère tout d'un coup (ZIP) : pense
          à le faire avant la date de fin. 10 Mo par fichier, 200 Mo par événement. La description (500 caractères) et les informations
          importantes (5 000 caractères) se mettent en forme avec les boutons au-dessus du champ : <strong>gras</strong>,
          <em>italique</em>, <u>souligné</u>, listes à puces ou numérotées.</P>,
      },
      {
        id: 'votes', emoji: '🗳️', title: 'Votes : sondage, Match, Qui s’y colle ?', summary: 'Trois façons de décider ensemble',
        body: <>
          <L items={[
            <><strong>Sondage</strong> : une question, un choix. Anonyme ou non ; s'il ne l'est pas, chacun voit qui a voté quoi.</>,
            <><strong>Match</strong> ❤️ : chacun dit oui ou non à chaque proposition (cartes à glisser, photo facultative). Les
              réponses des autres restent cachées tant que tu n'as pas fini. « C'est un match » quand tout le monde a dit oui. Quand
              tout le monde a joué (ou à l'échéance), la proposition qui a le <strong>plus de oui gagne</strong>, tirée au sort en cas d'égalité :
              personne ne peut choisir autre chose. Le créateur de l’événement peut clore le match si quelqu'un n'a pas joué, et ajouter le
              gagnant aux informations importantes. Le match sert à toutes sortes de votes : un lieu, un menu, la plus belle citrouille…</>,
            <><strong>Qui s'y colle ?</strong> 🎡 : une roue tire au sort une personne de l’événement (« Je suis in » et « Peut-être »).
              Décoche celles à retirer : leurs noms s'affichent avec le résultat. La roue tourne en même temps sur tous les
              téléphones qui regardent l’événement. Option « Pas deux fois la même personne ».</>,
          ]} />
        </>,
      },
      {
        id: 'trajets', emoji: '🚗', title: 'Trajets (covoiturage)', summary: 'Proposer, monter, chercher une place',
        body: <P>Un conducteur propose un trajet aller (départ, heure, places, note pour le retour). Les passagers touchent{' '}
          <strong>« Je monte »</strong> ; sans voiture, <strong>« Je cherche une place »</strong>. Passer « Absent(e) » te retire
          de ton trajet. <strong>À plusieurs</strong> (avec des enfants…) : choisis le nombre de places avec − / + avant de monter ou dans ta demande ; il part du nombre de personnes indiqué dans Membres, et se change une fois à bord.</P>,
      },
      {
        id: 'transports', emoji: '🚌', title: 'En transports publics', summary: 'Horaires, voyager ensemble, dernier retour',
        body: <P>Dans la rubrique Trajets, indique d'où tu pars et où tu vas : une adresse, un lieu ou un arrêt
          (départ à mémoriser si tu veux). Personne d'autre ne voit ton adresse. EvLY affiche les correspondances pour arriver à l'heure (bus, trams et trains de toute la Suisse) et le
          <strong> dernier retour</strong> de la nuit. <strong>« Je propose ce trajet »</strong> invite les autres à voyager avec toi ;
          rappel 30 minutes avant le départ.</P>,
      },
      {
        id: 'depenses', emoji: '💶', title: 'Dépenses et « qui apporte quoi »', summary: 'Liste à apporter, frais partagés, CHF ou €',
        body: <>
          <P><strong>Qui apporte quoi</strong> : une liste (avec quantité) où chacun touche « Je prends ça ».</P>
          <P><strong>Dépenses</strong> : qui a payé quoi et pour qui ; EvLY calcule les soldes et propose les virements les plus
            simples. CHF et euros sont comptés séparément, sans conversion. Aucun argent ne passe par EvLY. Si des dépenses
            existent, un résumé est envoyé par email avant la suppression de l’événement.</P>
        </>,
      },
    ],
  },
  {
    title: 'Fonctions à activer',
    topics: [
      {
        id: 'taches', emoji: '✅', title: 'Tâches', summary: 'Les actions à mener avant l’événement, et ce qui doit être fait avant',
        body: <P>Pour préparer une fête ou un événement en équipe. Range les tâches par <strong>lot</strong> (Lieu, Traiteur, Animation… ou
          « Commencer avec des lots types »), confie chacune à un ou plusieurs <strong>responsables</strong> et fixe une <strong>échéance</strong> :
          ils reçoivent un rappel deux jours avant. Dans « Commencer après », indique les tâches qui doivent être terminées avant :
          tant qu'elles ne le sont pas, la tâche est <strong>bloquée</strong> 🔒, et quand la dernière se termine, ses responsables sont
          prévenus qu'ils peuvent commencer. La vue <strong>« Par état »</strong> montre ce qui est en cours, prêt, bloqué ou terminé ;
          « Mes tâches » et « En retard » filtrent la liste. Chaque tâche a un numéro pour la repérer. Touche-la (ou sa flèche) pour la
          déplier : la commencer, la terminer, la commenter, la prendre (« Je m'en occupe ») ou la modifier. Tout le monde ajoute et fait avancer les tâches ; les supprimer : la personne qui
          les a créées et les organisateurs. Pour les postes du jour même, utilise plutôt le Planning. En bas, la rubrique
          <strong> 📎 Documents</strong> réunit les fichiers de l'équipe (devis, plan de salle, budget… : PDF, Word, Excel, PowerPoint ou photo,
          20 Mo par document), rangés par lot si tu veux ; « Tout télécharger » les récupère en ZIP avant la suppression de l’événement.</P>,
      },
      {
        id: 'fournisseurs', emoji: '🤝', title: 'Fournisseurs', summary: 'Traiteur, salle, sono : devis, paiements et contacts au même endroit',
        body: <P>Pour suivre les prestataires d'un événement. « Ajouter un fournisseur » le prend dans le <strong>carnet du Cercle</strong>
          (avec « Déjà utilisé pour… » des événements précédents) ou en crée un nouveau, gardé dans le carnet pour la prochaine fois.
          Une frise montre où il en est : <strong>à contacter → devis demandé → devis reçu → confirmé → payé</strong>. Touche l'étape où
          vous en êtes, en avant comme en arrière ; « Mettre de côté » le grise sans perdre son étape, et l'historique garde chaque changement. Choisis un <strong>responsable</strong>, rattache-le à un lot des Tâches, note ce qui
          compte pour cet événement et commentez à plusieurs ; touche son téléphone pour l'appeler. Les <strong>montants</strong> (devis,
          acompte, solde, échéances) et les <strong>documents</strong> (devis, contrat, facture) ne sont visibles que par les organisateurs
          (créateur de l’événement, créateur et organisateurs du Cercle), qui seuls marquent « payé » ; ils peuvent aussi les montrer à tous les participants (« Qui voit les devis… » en haut de la rubrique), qui les consultent sans pouvoir les changer. Rappels : 3 jours avant un acompte ou un solde,
          et une relance si un devis demandé n'est pas arrivé après 7 jours. Le carnet complet s'ouvre depuis le menu ⋯ du Cercle (à cocher dans ses réglages, « Outils du Cercle » ; déjà là dans une Organisation).</P>,
      },
      {
        id: 'materiel', emoji: '📦', title: 'Matériel', summary: 'Sono, tables, tentes : réserver et savoir qui l’a',
        body: <><P><strong>Inventaire</strong> : menu ⋯ du Cercle → « Inventaire du matériel » (à cocher dans les réglages du Cercle, « Outils du Cercle » ; déjà là dans une Organisation, où il est commun à tous ses Cercles). L’organisation y note chaque objet avec sa quantité, son rangement et son état ; tout le monde voit <strong>où il se trouve</strong> : au rangement ou chez qui, et ses prochaines réservations.</P>
          <P>Dans un événement, active <strong>« Matériel »</strong> (Préparer en équipe) : « Réserver du matériel » demande d’abord les dates de <strong>prise</strong> et de <strong>retour</strong> (souvent la veille et le lendemain), puis tu coches tout ce qu’il te faut d’un coup : les dates valent pour chaque objet, et tu peux en changer pour un seul. EvLY montre ce qui est libre sur ces dates et prévient s’il en manque (déjà réservé ailleurs). Au moment de le prendre, touche <strong>« Je le prends »</strong> ; au retour, <strong>« Rendu »</strong> avec l’état (en ordre, abîmé ou il en manque).</P>
          <P>Pas rendu le lendemain de la fin ? Un rappel part à la personne qui l’a. Dans une Organisation, le cockpit liste le matériel pas rendu, les conflits de réservation et ce qui est en réparation.</P></>,
      },
      {
        id: 'deroule', emoji: '🎬', title: 'Déroulé', summary: 'Le programme de la soirée, minute par minute',
        body: <P>Ajoute les moments dans l'ordre (accueil, discours, repas…) avec leur <strong>durée</strong> : chacun commence à la fin
          du précédent, le premier au début de l’événement, et les heures se recalculent toutes seules. Un moment peut aussi commencer à une
          <strong> heure précise</strong> : il se range tout seul à sa place, <strong>en séquence</strong> (la suite vient après lui) ou
          <strong> en parallèle</strong> (en même temps que d'autres moments, sans décaler la suite). Pour chacun : lieu ou salle, responsables (prévenus quand on leur confie le moment ou que son heure ou son lieu change, puis <strong>une heure et 10 minutes avant</strong> ; « Mes moments », « Ajouter à mon agenda » et « En bref » leur montrent leurs moments). Chaque moment est soit du <strong>programme des invités</strong>, soit de la <strong>préparation</strong> (coulisses, en gris) ; « Copier le programme » ne reprend que celui des invités, matériel et
          technique, remarques ; les bénévoles du Planning prévus à ce moment s'affichent aussi. Le soir même, le moment en cours est
          mis en évidence avec le suivant, et <strong>« +15 min »</strong> décale toute la suite quand on prend du retard. « Copier le
          programme » donne les heures et les titres, à coller dans l’événement qui annonce la soirée aux invités ; « Feuille de route » crée
          un PDF complet à imprimer pour l'équipe et les prestataires.</P>,
      },
      {
        id: 'idees', emoji: '💡', title: 'Idées', summary: 'Le brainstorming en séance, l’app projetée sur un écran',
        body: <P>Pour chercher des idées tous ensemble : projette EvLY, une personne tape au clavier, tout le monde regarde et discute.
          <strong> « Projeter en plein écran »</strong> affiche les thèmes en colonnes, en gros caractères, avec un <strong>minuteur</strong> :
          choisis le thème en bas, tape l'idée, Entrée. Glisse une idée d'un thème à l'autre à la souris. Touche une idée pour noter les
          <strong> votes à main levée</strong> (+1 / −1), la marquer ⭐ Retenue, ❓ À creuser ou ✖ Écartée, lui donner une couleur, la
          <strong> fusionner</strong> avec une idée proche ou, si les Tâches sont activées, la <strong>transformer en tâche</strong> (lot et
          responsables). Double-clic pour corriger le texte. Après la séance, le tableau reste dans l’événement, chacun le relit sur son
          téléphone, et « Copier le compte rendu » donne les idées retenues et à creuser, par thème.</P>,
      },
      {
        id: 'benevoles', emoji: '🙋', title: 'Planning', summary: 'Postes et horaires, chacun s’inscrit',
        body: <P>Le créateur de l’événement et les organisateurs du Cercle créent les postes (horaire, nombre de personnes). S'inscrire
          vaut « Je suis in ». Résumé « Il manque X personnes », filtre « Mes postes », avertissement si deux postes se
          chevauchent. Rappel par notification <strong>une heure avant</strong> la prise de poste. Avec <strong>0 personne</strong>, la ligne s’affiche simplement au programme (ouverture
          des portes, repas…), sans inscription. Sur place, les inscrits du poste (et les organisateurs) peuvent le
          <strong> commenter</strong> (« il manque une rallonge ») : la personne qui a créé le poste est prévenue. Ils le
          déclarent aussi <strong>« Tâche terminée »</strong>, ce qui la prévient également. L'icône 📅 d'un poste l'<strong>ajoute à ton agenda</strong> (téléphone ou compte calendrier), avec son horaire, le lieu de l’événement et un lien vers le planning.</P>,
      },
      {
        id: 'assemblee', emoji: '🏛️', title: 'Assemblée', summary: 'Ordre du jour, procurations, votes, procès-verbal',
        body: <>
          <P>Pour l'assemblée générale d'une association ou un comité. La date de l’événement est celle de l'assemblée ; le créateur du
            Événement et les organisateurs du Cercle l'organisent, avec un ou une secrétaire facultatif.</P>
          <L items={[
            <><strong>Avant</strong> : ordre du jour (information, vote, élection) avec documents, convocation (app, notification,
              email), <strong>procurations</strong> à un autre membre.</>,
            <><strong>Réglages</strong> : membres votants (décoche les membres passifs), quorum, assemblée <strong>hybride</strong> (participation à distance).</>,
            <><strong>Pointage</strong> : à l'ouverture, « Afficher le code en grand » projette le code de la salle et un QR code.
              Chacun se pointe avec son téléphone en tapant le code ou en scannant le QR code ; l'organisateur coche celles et ceux qui n'ont pas leur téléphone dans la liste de
              présence (pas encore pointés en premier, recherche). <strong>Sans téléphone</strong>, une personne vote sur l'appareil de
              l'organisateur (« Faire voter quelqu'un sur cet appareil », son bulletin reste secret). Un membre <strong>sans EvLY</strong> s'ajoute à la main dans la liste de présence.</>,
            <><strong>Pendant</strong> : seules les personnes pointées présentes votent, une fois pour elles et une fois par
              procuration. Quorum en direct, votes au <strong>bulletin secret</strong> ou à main levée, majorité simple, absolue
              ou des deux tiers, élections, décisions par acclamation.</>,
            <><strong>Après</strong> : procès-verbal PDF (présents, procurations, résultats, élus), envoyé au créateur de l’événement à
              la clôture. Pense à le conserver : l’événement sera supprimé 24 h après sa date de fin.</>,
          ]} />
          <P>Au bulletin secret, personne ne peut savoir qui a voté quoi. Ce sont les statuts de l'association qui font foi.</P>
        </>,
      },
      {
        id: 'cagnotte', emoji: '🐷', title: 'Cagnotte cadeau', summary: 'Un cadeau commun, idées et votes',
        body: <P>Pour qui, objectif, montant proposé, comment payer. Chacun indique sa participation puis « J'ai payé » ;
          l'organisateur coche « Reçu ». Le montant de chacun n'est visible que par l'organisateur. Idées de cadeau avec votes.
          Aucun argent ne passe par EvLY. Pense à cacher l’événement à la personne fêtée (« Cacher à… », « C'est une surprise »).</P>,
      },
      {
        id: 'album', emoji: '📸', title: 'Album souvenir', summary: 'Toutes les photos de la soirée, sans compte',
        body: <P>Dans l'onglet Infos d'un événement, le créateur de l’événement ou un organisateur du Cercle touche « Ouvrir l'album souvenir ». Chacun reçoit ensuite le lien ou scanne le QR code de l'affiche (« Créer l'affiche » : une affiche A4 avec le titre de la soirée et un grand QR code, à télécharger, imprimer pour les tables et l'entrée, ou projeter) et ajoute ses photos sans compte ni app : le prénom est demandé une fois, plusieurs photos partent d'un coup. Tout le monde voit l'album, met des cœurs, ouvre les photos en grand et les enregistre : <strong>« Enregistrer les nouvelles photos »</strong> ne reprend ni les siennes ni celles déjà enregistrées sur l'appareil (marquées d'une coche verte), les pastilles « Tout le monde · Robert · Moi… » montrent les photos d'une ou de plusieurs personnes (un toucher ajoute la personne, un second la retire), et « Choisir des photos » permet de cocher celles qu'on veut (sur ordinateur, en ZIP). Chacun retire ses propres photos ; l'organisation masque ou retire n'importe laquelle, et peut créer un nouveau lien. L'album reste disponible 7 jours après la soirée (même quand l’événement est supprimé) : les participants sont prévenus 3 jours avant l'effacement. Pendant ces 7 jours, l'album se retrouve aussi en haut de la colonne du Cercle et dans « Tous mes événements » (section « Albums souvenirs »), pour ceux qui ont participé. Sur la page de l'album, l'organisation peut <strong>couper le téléchargement</strong> (les invités regardent seulement ; une capture d'écran reste possible) ou <strong>supprimer l'album</strong>. <strong>Sans événement</strong> : la page « Créer un album photo » (www.evly.ch/nouvel-album, aussi sur la page de connexion) ouvre un album avec juste un nom et une date, même sans compte — 100 photos et effacé 3 jours après la soirée ; avec un compte gratuit, 600 photos et 7 jours, avec le même lien. <strong>« Créer le film de la soirée »</strong> (dès 3 photos) fait un petit clip vertical avec les photos les plus aimées (sans le prénom des personnes qui les ont prises), une musique au choix ou sans musique, à enregistrer ou partager ; il est fabriqué dans le téléphone, rien n'est envoyé.</P>,
      },
      {
        id: 'capsule', emoji: '⏳', title: 'Capsule temporelle', summary: 'Des souvenirs à rouvrir dans un an',
        body: <P>À activer dans les fonctions de l’événement (Fêter et offrir). Le créateur de l’événement choisit la date d'ouverture (dans 1 an, ou une
          autre date dans l'année). Pendant l’événement et jusqu'à 7 jours après sa fin, chacun dépose un mot, une photo ou un
          message vocal : personne ne voit ceux des autres. Les participants sont prévenus à la création et la veille de la fin des dépôts ; la capsule se scelle alors toute seule (le
          créateur peut aussi la « Sceller maintenant »). Elle apparaît dans la colonne du Cercle, sous « Capsules temporelles ». Le jour venu, tout le groupe est prévenu et
          l'ouvre ensemble, souvenir après souvenir, depuis le Cercle (la capsule reste même quand l’événement est supprimé). Elle est
          effacée 30 jours après l'ouverture : enregistre tes photos préférées. « On se retrouve ? » propose un nouvel événement.</P>,
      },
      {
        id: 'mystere', emoji: '🔍', title: 'Événement mystère', summary: 'Une destination secrète, dévoilée petit à petit',
        body: <P>« Créer › Partir d’un modèle › Événement mystère ». Les invités ne voient que le titre public (« Samedi, on sort. Point. »), l'heure et
          le point de rendez-vous ; le vrai titre et le vrai lieu restent secrets. Dans la rubrique Mystère, le créateur de l’événement (lui seul) prépare des
          indices qui se dévoilent tout seuls à leur heure, avec une notification, et choisit des complices qui voient tout. Les invités
          parient sur la destination. À l'heure du dévoilement (au plus tard au début de l’événement), le vrai titre et le vrai lieu apparaissent
          pour tous, avec les paris de chacun. « Tout dévoiler maintenant » avance le moment, s'il pleut par exemple.</P>,
      },
      {
        id: 'pere-noel', emoji: '🎅', title: 'Père Noël secret (Secret Santa)', summary: 'Tirage au sort et cadeaux anonymes',
        body: <P>La date de l’événement est celle de l'échange des cadeaux. Chacun note ses envies (ou « pas d'envie particulière »),
          l'organisateur lance le tirage. Tu ne connais que la personne que tu gâtes ; deux conversations anonymes permettent
          de poser des questions. Révélation à partir du jour de l'échange.</P>,
      },
      {
        id: 'quiz', emoji: '🧠', title: 'Quiz', summary: 'Questions en direct, bonus de rapidité',
        body: <P>Une personne prépare des questions à choix multiple (2 à 4 réponses, photo facultative) et anime sans jouer. Au lancement, chaque question s’affiche en même temps sur tous les téléphones : plus on répond vite, plus on gagne de points (1 000 au maximum). Quand tout le monde a répondu ou que le temps est écoulé : bonne réponse et classement. L’animatrice ou l’animateur passe à la question suivante. Option <strong>écran de salle</strong> : un lien à ouvrir sur une télévision ou un projecteur.</P>,
      },
      {
        id: 'killer', emoji: '🎯', title: 'Killer', summary: 'Une cible, un objet, un lieu',
        body: <P>Chaque joueur reçoit en secret une cible, un objet et un lieu : il doit lui faire tenir l'objet à cet endroit, sans éveiller ses soupçons. « J'ai eu ma cible »,
          la cible confirme, et tu hérites de sa mission. Le dernier en jeu gagne. Jouez dans le respect de chacun et en
          toute sécurité.</P>,
      },
      {
        id: 'mot-piege', emoji: '🗣️', title: 'Le mot piège', summary: 'Faire dire un mot secret',
        body: <P>Chacun doit faire dire un mot secret à sa cible sans se faire repérer. La cible confirme, ou démasque le
          piégeur. Mode points (classement en direct, fin à l'heure choisie) ou élimination.</P>,
      },
      {
        id: 'equipes', emoji: '🏆', title: 'Équipes et tournoi', summary: 'Tirage équilibré, championnat ou élimination',
        body: <P>Tirage des équipes (2 à 8, équilibrées par niveau si tu veux), puis championnat ou élimination directe.
          L'organisateur saisit les scores, le classement se calcule tout seul. En championnat, choisis combien de fois chaque équipe rencontre les autres (1, 2 ou 3 fois : à 2 équipes, une série en 3 manches) ; toutes les journées sont créées d'un coup, la journée en cours s'affiche en premier et les journées jouées se replient. « Ajouter une journée » relance une revanche ou départage une égalité. Les personnes qui jouent sans l'app s'ajoutent par leur prénom dans les réglages du tirage.</P>,
      },
      { id: 'points', emoji: '🎲', title: 'Compteur de points', summary: 'Jeux de société : manches, objectifs, classement de la soirée',
        body: <P>Une partie par jeu : tape son nom (Skyjo, Uno, Belote ou 6 qui prend se règlent tout seuls). Les joueurs : les participants, les équipes de la rubrique Équipes, ou des prénoms ajoutés à la main pour ceux qui n'ont pas l'app. Deux façons de compter : <strong>partie en manches</strong> (un tableau, le total se calcule tout seul) ou <strong>compteur rapide</strong> (+ / −, ou toucher un score pour ajouter beaucoup de points d'un coup). Le plus haut ou le plus bas gagne, et un objectif (ou une limite) termine la partie tout seul. <strong>Seul le marqueur</strong> (la personne qui crée la partie) saisit les scores ; il peut confier la saisie à quelqu'un d'autre. Tout le monde suit le classement en direct, aussi en <strong>grand écran</strong> sur la télé. « Rejouer » relance la partie, et le <strong>classement de la soirée</strong> donne 3, 2 et 1 points aux trois premiers de chaque partie terminée.</P>,
      },
    ],
  },
  {
    title: 'Rester informé',
    topics: [
      {
        id: 'notifications', emoji: '🔔', title: 'Notifications et cloche', summary: 'App, téléphone, email : à toi de choisir',
        body: <>
          <P>Menu ☰ → <strong>« Notifications »</strong> : notifications sur le téléphone, emails, ou les deux ; résumé
            hebdomadaire ; récapitulatif PDF avant la suppression de tes événements.</P>
          <P>La <strong>cloche</strong> 🔔 en bas de la liste des Cercles regroupe ce que tu n'as pas encore vu, les invitations et
            les demandes d'adhésion. Rappels automatiques : la veille d'un événement, avant la fin d'un sondage de dates, une heure
            avant un poste du planning.</P>
          <P>Dans la cloche, chaque événement dit ce qui s'est passé (« 3 nouveaux messages de @emma », nouvelles réponses…) et
            une pastille orange par rubrique l'ouvre directement. Dans l’événement, ce qui a changé depuis ta dernière visite est
            <strong>entouré d'orange</strong> avec « Nouveau » (messages, membres, votes, dépenses, trajets, photos, tâches,
            postes) ; à la visite suivante, tout revient à la normale.</P>
        </>,
      },
      {
        id: 'silence', emoji: '🔕', title: 'Mode silencieux', summary: 'Couper un événement ou tout un Cercle',
        body: <P>Touche la cloche sur la carte d'un événement (à côté de ta réponse) ou en haut de la liste des événements d'un Cercle :
          plus de notification ni d'email pour cet événement ou ce Cercle. Les points orange restent. Passent quand même : les
          mentions, les rappels de poste, une place libérée en liste d'attente et l'ouverture d'un vote d'assemblée.</P>,
      },
    ],
  },
  {
    title: 'Règles et organisation',
    topics: [
      {
        id: 'roles', emoji: '👑', title: 'Rôles et décisions', summary: 'Créateur, organisateurs, votes à la majorité',
        body: <L items={[
          <><strong>Créateur du Cercle</strong> : gère le Cercle et nomme les <strong>organisateurs</strong> (liste des membres).</>,
          <><strong>Organisateurs</strong> : gèrent le Cercle avec lui (réglages, demandes, événements réservés) mais ne modifient pas
            les événements des autres et ne suppriment pas le Cercle.</>,
          <><strong>Créateur d'un événement</strong> : modifie son événement et ses réglages.</>,
          <>Le créateur d'un événement et les organisateurs peuvent <strong>retirer quelqu'un d'un événement</strong> (rubrique Membres) ;
            le créateur et les organisateurs peuvent <strong>retirer quelqu'un du Cercle</strong> (fenêtre Membres).</>,
          <>Par défaut, les <strong>organisateurs</strong> acceptent les nouveaux membres et seul le <strong>créateur</strong> supprime un Cercle ou un événement ; un vote à la majorité peut être choisi à la place.</>,
        ]} />,
      },
      {
        id: 'parametres', emoji: '⚙️', title: 'Paramètres avancés', summary: 'Pour les associations, clubs, entreprises',
        body: <L items={[
          <>Cercle : admission (vote, organisateurs, libre), création des événements et des sondages (tous ou organisateurs),
            suppression (vote ou créateur seul).</>,
          <>Événement : fonctions de l’événement, qui modifie dates et lieu, qui modifie les informations importantes, suppression.</>,
          <>Visibles par tous (icône réglages) ; un historique garde les changements du Cercle.</>,
        ]} />,
      },
    ],
  },
  {
    title: 'Organisations (associations)',
    topics: [
      {
        id: 'org-creer', emoji: '🏛️', title: 'Créer une Organisation', summary: 'Réunir tous les groupes d’une association',
        body: <><P>Pour les associations à plusieurs niveaux (scouts, clubs, chorales…). Une Organisation réunit plusieurs Cercles, avec des rôles et des droits. Si tu ne fais pas partie d’une Organisation, rien ne change pour toi.</P>
          <P>La création se fait sur autorisation : écris à info@evly.ch. Ensuite, <strong>« + Créer » › « Créer une Organisation »</strong> : le nom, un modèle (Jeunesse, Club sportif, Chorale, Association avec comité ou Vierge), puis les rôles, unités et équipes, tous modifiables. EvLY crée tous les Cercles d’un coup.</P>
          <P>Pour faire entrer les membres, donne à chacun le <strong>code de son équipe</strong>, visible avec la roue dentée du bloc. Les responsables valident les demandes, et la personne reçoit le rôle prévu pour cette équipe.</P></>,
      },
      {
        id: 'org-cercles', emoji: '🧩', title: 'Unités, équipes et groupes automatiques', summary: 'Comment les Cercles sont rangés',
        body: <><L items={[<><strong>Unités</strong> : les groupes de travail de la direction (trésorerie, matériel…).</>, <><strong>Équipes</strong> : les groupes de membres, avec leur rôle à l’entrée (parent, jeune, joueur…).</>, <><strong>Groupes automatiques</strong> : des Cercles normaux dont EvLY tient la liste. Une personne nommée responsable y entre seule, et en sort quand elle n’a plus ce rôle.</>]} />
          <P>Dans « Mes Cercles », les Cercles d’une Organisation sont réunis dans un <strong>bloc dépliable</strong>. L’option « Garder toujours le même ordre » (roue dentée, onglet Cercles) les garde dans l’ordre choisi pour tout le monde ; les administrateurs le changent avec les flèches ↑ ↓.</P></>,
      },
      {
        id: 'org-roles', emoji: '🔑', title: 'Rôles et droits', summary: 'Qui peut créer, écrire, inviter',
        body: <><P>Dans la roue dentée, l’onglet <strong>Droits</strong> indique ce que chaque rôle peut faire : créer un événement ou un sondage, écrire dans le chat d’un événement, ajouter des fichiers, gérer le Planning, inviter des personnes extérieures, voir les montants, envoyer une annonce, gérer les membres, intégrer tous les Cercles. Seuls les administrateurs de l’Organisation le voient. De nouveaux rôles s’ajoutent en bas de l’onglet Droits.</P>
          <P>Le rôle dépend du Cercle : on peut être Chef chez les Bleu et Parent chez les Vert. Pour nommer un Chef ou donner un autre rôle : roue dentée, onglet <strong>Personnes</strong>, touche la personne et choisis son rôle en face du Cercle. Elle doit d’abord être entrée dans un Cercle de l’Organisation avec son code. On peut aussi choisir le rôle en acceptant sa demande. Le même onglet sert à l’ajouter à une équipe, à la retirer et à composer la direction. Les responsables et la direction voient aussi le nom de famille des membres.</P>
          <P><strong>Direction</strong> : le bouton « Intégrer » permet d’entrer dans n’importe quel Cercle sans code. On y arrive en silence, on apparaît comme membre et on ne vote pas aux Assemblées de ce Cercle.</P>
          <P><strong>Discussion</strong> : dans les paramètres de chaque Cercle, coche les rôles qui peuvent y écrire. Les responsables et la direction écrivent toujours.</P></>,
      },
      {
        id: 'org-admins', emoji: '🛡️', title: 'Administrateurs, direction et départs', summary: 'Qui gère, et comment partir',
        body: <><P><strong>Administrateurs</strong> : ils règlent les rôles, les droits et la direction (roue dentée › onglet <strong>Personnes</strong>). Un administrateur en nomme un autre seul, et les autres sont prévenus. Pour en <strong>retirer</strong> un, il faut l’accord de la majorité des autres administrateurs, avec au moins 2 voix ; ceux nommés depuis moins de 7 jours ne votent pas, et la personne visée est prévenue. Sans majorité, la demande s’efface après 14 jours. L’historique garde la trace de chaque changement. En cas de blocage, écris à info@evly.ch.</P>
          <P><strong>Direction</strong> : un administrateur y met ou en retire quelqu’un. Le groupe de la direction est un <strong>groupe automatique</strong> : on ne peut pas le quitter directement, on y serait remis aussitôt. Pour en sortir : roue dentée › <strong>Ma place dans l’Organisation</strong> › « Quitter la direction ».</P>
          <P><strong>Partir</strong> : « Quitter l’Organisation » (menu ⋯ d’un de ses Cercles, ou Ma place dans l’Organisation) fait sortir de tous ses Cercles. Un administrateur peut aussi retirer quelqu’un de l’Organisation depuis l’onglet Personnes, mais jamais un autre administrateur sans vote. Le dernier administrateur doit d’abord en nommer un autre.</P></>,
      },
      {
        id: 'org-pourqui', emoji: '🎯', title: '« Pour qui ? »', summary: 'Un événement ou un sondage pour plusieurs groupes',
        body: <><P>En créant un événement ou un sondage de dates, les personnes autorisées voient la ligne <strong>« Pour qui ? »</strong> : toute l’Organisation, ou certaines équipes, unités et certains groupes. On peut aussi viser des rôles dans les équipes, par exemple « Orange + Chef » : les parents ne voient alors rien. EvLY indique combien de personnes seront concernées.</P>
          <P>Une personne dans plusieurs Cercles choisis ne voit l’événement qu’une fois et ne vote qu’une fois. Une personne qui arrive plus tard, ou qui change de rôle, voit ce qui la concerne. Quand plusieurs Cercles sont visés, la liste des participants est réservée à l’organisation par défaut (modifiable dans Règles).</P>
          <P>La direction peut viser tous les Cercles ; un responsable, ses équipes.</P></>,
      },
      {
        id: 'org-annonce', emoji: '📣', title: 'Annonces', summary: 'Un message dans plusieurs Discussions',
        body: <><P>Le <strong>mégaphone</strong> du bloc envoie un même message dans la Discussion de chaque Cercle choisi, même là où les membres ne font que lire. Il y apparaît encadré, avec le nom de l’Organisation.</P>
          <P>Chacun ne reçoit qu’une notification, et le mode silencieux est respecté. Comme tout message de Discussion, l’annonce disparaît après 3 mois : pour une information durable, préfère un événement. Une Discussion désactivée ne la reçoit pas, et tu vois laquelle. On ne peut pas choisir des rôles, car tout le Cercle lit la Discussion.</P>
          <P>La même fenêtre liste tes annonces récentes pour les modifier ou les supprimer partout.</P></>,
      },
      {
        id: 'org-cockpit', emoji: '🧭', title: 'Cockpit de l’Organisation', summary: 'Tout voir d’un coup d’œil (direction)',
        body: <><P>Bouton <strong>« Cockpit »</strong> du bloc de l’Organisation, pour la direction et l’administration. <strong>À traiter</strong> : demandes d’adhésion, équipes sans responsable, personnes sans rôle, sondages qui se terminent, événements proches où la moitié n’a pas répondu. <strong>Agenda</strong> des 14 prochains jours : réponses, places, liste d’attente, postes à pourvoir, assemblées.</P>
          <P><strong>Équipes</strong> : membres, événements à venir, taux de réponse et une pastille (vert actif, orange à surveiller, rouge calme). Puis les annonces récentes, et les tâches en retard. Toucher une ligne ouvre l’événement ou le Cercle.</P>
          <P>Seulement les événements que tu vois déjà, et des chiffres par équipe : pas de suivi individuel. Un <strong>résumé chaque lundi par email</strong> reprend l’essentiel ; décoche-le en bas du cockpit.</P></>,
      },
    ],
  },
  {
    title: 'Garder une trace',
    topics: [
      {
        id: 'trace', emoji: '📸', title: 'Story, agenda, récapitulatif', summary: 'Souvenirs et documents à garder',
        body: <L items={[
          <><strong>Story</strong> : une image souvenir (titre, date, lieu, présents) avec la photo de ton choix.</>,
          <><strong>Agenda</strong> : ajoute l’événement à ton calendrier (fichier .ics).</>,
          <><strong>Récap</strong> (créateur de l’événement et organisateurs) : un PDF avec infos, participants, liste d'attente, planning, dépenses, votes, résultats de l'assemblée et des jeux terminés, cagnotte (pas le chat).</>,
          <><strong>Historique</strong> des modifications : menu de l’événement.</>,
        ]} />,
      },
      {
        id: 'suppression', emoji: '⏳', title: 'Suppression automatique', summary: 'Un événement disparaît 24 h après sa fin',
        body: <P>À sa date de fin, un événement passe <strong>« Terminé »</strong> : il reste visible <strong>24 heures en lecture seule</strong>, puis il est
          supprimé avec tout son contenu (c'est voulu, EvLY reste léger). Pendant ces 24 h : télécharge les photos, le récapitulatif ou
          le procès-verbal ; ceux qui avaient répondu « Je suis in » sont prévenus 4 h avant la suppression. L'événement déborde ?
          Repousse la date de fin dans « Modifier ». Le temps restant s'affiche dans la fiche (⏳).</P>,
      },
    ],
  },
  {
    title: 'Ton compte',
    topics: [
      {
        id: 'hors-ligne', emoji: '📵', title: 'Sans réseau', summary: 'Ton événement reste lisible dans un chalet ou un parking',
        body: <>
          <P>EvLY garde dans ton téléphone la dernière version de ce que tu as consulté : tes Cercles, tes événements, leurs informations, les
            derniers messages des chats, tes tâches, le déroulé, les trajets. Sans réseau, tu les retrouves, avec un bandeau « Pas de
            connexion » qui dit de quand datent ces infos.</P>
          <P>Pour tes <strong>événements des 3 prochains jours</strong> (« Je suis in » ou « Peut-être »), tout est enregistré d'avance, même si tu
            ne les as pas ouverts : adresse, heure, informations importantes (code de la porte…), ton trajet, tes postes et tes tâches,
            l'affiche.</P>
          <P>Sans réseau, rien ne peut être modifié ni envoyé : tu le feras quand le réseau revient, EvLY se met à jour tout seul. Ces copies
            sont effacées quand tu te déconnectes.</P>
        </>,
      },
      {
        id: 'photos', emoji: '🖼️', title: 'Photos de profil et de Cercle', summary: 'Ta tête, et celle de ton groupe',
        body: <>
          <P><strong>Photo de profil</strong> : menu ☰ → <strong>Mon profil</strong> → « Ajouter une photo ». Cadre-la en la faisant
            glisser, zoome à deux doigts. Elle remplace tes initiales partout : chat, membres, votes… Seules les personnes avec qui tu
            partages un Cercle ou un événement la voient.</P>
          <P><strong>Photo du Cercle</strong> : le créateur et les organisateurs l'ajoutent dans les réglages du Cercle (⚙︎). Elle
            s'affiche en bandeau en haut de la carte du Cercle et de la liste de ses événements.</P>
          <P>Touche l'avatar de quelqu'un pour voir sa photo en grand. Une photo choquante ? <strong>Signaler la photo</strong>{' '}
            (dans sa fiche, ou dans les réglages du Cercle) : l'équipe d'EvLY la vérifie et peut la retirer. Les photos sont gardées en
            Suisse, sans leur position GPS.</P>
        </>,
      },
      {
        id: 'compte', emoji: '👤', title: 'Compte, apps et suggestions', summary: 'Profil, applications, proposer une idée',
        body: <>
          <P>Menu ☰ en bas à gauche : <strong>Mon profil</strong> (prénom, nom, email), mot de passe, notifications,{' '}
            <strong>Proposer une amélioration</strong> (et suivre la réponse), suppression du compte. Les autres membres voient
            ton prénom et ton pseudo, jamais ton nom de famille (sauf dans le procès-verbal d'une assemblée).</P>
          <P><strong>Langue</strong> : EvLY existe en français, allemand, italien et anglais. Change-la dans{' '}
            <strong>Mon profil</strong> ; les emails et notifications suivent ta langue.</P>
          <P><strong>Téléphone perdu ?</strong> Depuis un autre appareil, ouvre <strong>Mon profil</strong> →{' '}
            « Se déconnecter de tous les appareils » : toutes tes autres sessions se ferment et ne reçoivent plus de notifications.
            Changer ton mot de passe (ou « Mot de passe oublié ») les déconnecte aussi. Sans ça, une session reste ouverte
            30 jours après ta dernière utilisation.</P>
          <P>EvLY existe aussi en <strong>application iPhone et Android</strong>, avec notifications sur le téléphone. Tout se
            met à jour en direct ; un bandeau propose de recharger quand une nouvelle version est en ligne.</P>
        </>,
      },
      {
        id: 'limites', emoji: '📏', title: 'Limites à connaître', summary: 'Fichiers, durée, Cercles, pseudo',
        body: <L items={[
          'Fichiers : 10 Mo par fichier, 200 Mo par événement.',
          'Un événement dure 3 semaines au plus.',
          '20 Cercles créés au maximum par personne.',
          'Pseudo : lettres sans accent, chiffres et _ (2 à 24 caractères), sans distinction de majuscules.',
        ]} />,
      },
    ],
  },
];

const summary: GuideText['summary'] = [
  { emoji: '👥', text: <>Un <strong>Cercle</strong> pour chaque groupe, un <strong>événement</strong> pour chaque événement, un chat par événement.</> },
  { emoji: '✋', text: <>Chacun répond <strong>in / peut-être / absent</strong> ; liste d'attente si c'est complet.</> },
  { emoji: '🗳️', text: <>On décide ensemble : <strong>dates</strong>, sondages, <strong>Match</strong>, roue <strong>Qui s'y colle ?</strong></> },
  { emoji: '🚗', text: <>On s'organise : <strong>trajets</strong>, <strong>qui apporte quoi</strong>, <strong>dépenses</strong>, <strong>planning</strong>.</> },
  { emoji: '🏛️', text: <>Les associations tiennent leur <strong>assemblée</strong> : votes, procurations, procès-verbal.</> },
  { emoji: '🎉', text: <>On s'amuse : <strong>quiz</strong>, <strong>cagnotte</strong>, <strong>Père Noël secret</strong>, <strong>Killer</strong>, <strong>mot piège</strong>, <strong>tournoi</strong>.</> },
  { emoji: '⏳', text: <>Un événement <strong>disparaît 24 h après sa fin</strong> (lecture seule entre-temps) : garde photos, récap ou PV.</> },
];

const fr: GuideText = {
  title: 'Guide d’utilisation',
  subtitle: 'L’essentiel d’abord, puis chaque fonction en détail',
  briefTitle: 'EvLY en bref',
  tocTitle: 'Sommaire',
  close: 'Fermer',
  summary,
  groups,
};
export default fr;
