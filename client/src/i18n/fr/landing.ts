// Site d'accueil d'EvLY (page / sur le web, 2026-11-17). Les apps ouvrent toujours directement la connexion.
export default {
  pageTitle: 'EvLY : organisez vos sorties entre amis, en famille ou en association',
  metaDescription: "On organise moins, on se voit plus. EvLY réunit les réponses, le chat, les dépenses et les trajets de vos sorties. Gratuit, sans pub, hébergé en Suisse.",
  nav: { discover: 'Sorties', demo: 'Démo', login: 'Se connecter', signup: 'Créer un compte' },
  hero: {
    kicker: 'Gratuit · sans pub · hébergé en Suisse',
    title: "On organise moins. On se voit plus.",
    text: 'EvLY réunit tout ce qu’il faut pour sortir ensemble : un événement clair, la réponse de chacun, le chat, les dépenses, les trajets… Pour tes amis, ta famille, ton club ou tes collègues.',
    cta: 'Créer mon compte gratuit',
    demo: 'Voir la démo',
    guests: 'Tes invités répondent même sans compte.',
  },
  mock: {
    title: 'Apéro sur le toit 🌅',
    when: 'Samedi · 19:00',
    where: 'Chez Julie',
    in: 'Je suis in',
    maybe: 'Peut-être',
    out: 'Je passe',
    count: '{{n}} in · 1 peut-être',
    bring: 'Tom apporte le vin 🍷',
  },
  santa: {
    badge: 'Noël approche 🎄',
    title: 'Ton Secret Santa, organisé en 2 minutes',
    text: 'Le tirage au sort, les envies de chacun et les messages secrets : tout se passe dans l’app EvLY, gratuitement. Pour la famille, les collègues ou les amis.',
    p1: 'Tirage au sort automatique, couples séparés',
    p2: 'Listes d’envies et budget',
    p3: 'Messages anonymes avec ton Père Noël secret',
    p4: 'Rappels et grande révélation',
    cta: 'Organiser mon Secret Santa',
    more: 'Comment ça marche',
    example: 'Voir un exemple',
  },
  compare: {
    title: 'La même soirée, deux façons de l’organiser',
    beforeTitle: 'Le groupe de discussion',
    before1: 'c’était où déjà ?',
    before2: 'qui vient ??',
    before3: 'on dit 19h ou 20h ?',
    before4: 'je vois rien passer 😩',
    unread: '143 messages non lus',
    afterTitle: 'Un événement EvLY',
    after1: '📅 Samedi 19:00 · Chez Julie',
    after2: '✅ 6 in · 1 peut-être · 1 absent',
    after3: '🍷 Tom apporte le vin, Léa le dessert',
    after4: '🚗 2 places dans la voiture de Noah',
  },
  audiences: {
    title: 'Pour tous tes groupes',
    seeExample: 'Voir un exemple',
    friends: { tab: 'Entre amis', p1: 'Qui vient, en un geste : « Je suis in », « Peut-être », « Je passe »', p2: 'Qui apporte quoi, et les comptes faits tout seuls', p3: 'Des jeux pour la soirée : quiz, Killer, mot piège' },
    family: { tab: 'Famille', p1: 'L’anniversaire surprise, caché à la personne fêtée', p2: 'Le Secret Santa de Noël, avec les envies de chacun', p3: 'Les vacances : trajets, dépenses, photos' },
    work: { tab: 'Collègues', p1: 'L’afterwork : on vote pour le lieu, tout le monde voit qui vient', p2: 'Le pot de départ en surprise, avec une cagnotte', p3: 'La fête d’équipe : tâches, déroulé, planning' },
    clubs: { tab: 'Associations et clubs', p1: 'L’assemblée générale : convocation, présences, votes, procès-verbal', p2: 'Les entraînements de chaque semaine et la liste d’attente', p3: 'Le planning des bénévoles et le matériel du club' },
    pros: { tab: 'Professionnels', p1: 'Annoncer une soirée, un cours ou un spectacle avec une affiche', p2: 'Les inscriptions, les places restantes et la liste d’attente', p3: 'Les cours qui se répètent, chaque semaine' },
  },
  features: {
    title: 'Tout au même endroit',
    rsvp: { title: 'Qui vient, enfin clair', text: 'Chacun répond en un geste. Les invités sans compte aussi, depuis un simple lien.' },
    surprise: { title: 'Les surprises restent des surprises', text: 'Un événement peut être caché à la personne fêtée : pas besoin d’un deuxième groupe.' },
    money: { title: 'Les comptes, faits pour vous', text: 'Chacun note ses dépenses, EvLY dit qui doit combien à qui.' },
    travel: { title: 'Y aller ensemble', text: 'Covoiturage et horaires des transports publics suisses, jusqu’au dernier retour de la nuit.' },
    games: { title: 'Des jeux de groupe', text: 'Quiz en direct, Killer, mot piège, roue de la décision, Secret Santa.' },
    discover: { title: 'Des idées de sorties', text: 'Les événements et les lieux de Suisse et de France, près de chez toi.' },
  },
  discover: {
    title: 'Pas d’idée pour ce week-end ?',
    text: 'Concerts, expositions, restaurants, balades… Les sorties de Suisse et de France, près de chez toi, à proposer à tes amis en un geste.',
    button: 'Voir toutes les sorties',
  },
  trust: {
    title: 'Une app suisse, faite pour vous, pas pour la pub',
    free: { title: 'Gratuit', text: 'Pour toi et pour tous tes invités.' },
    noads: { title: 'Sans pub', text: 'Ni dans l’app, ni ailleurs.' },
    data: { title: 'Tes données restent à toi', text: 'Jamais vendues, messages chiffrés.' },
    swiss: { title: 'Hébergé en Suisse', text: 'Serveurs chez Infomaniak, une entreprise suisse.' },
  },
  brochures: {
    title: 'Pour les associations et les professionnels',
    text: 'Toutes les fonctions pour votre club, votre comité ou votre établissement, en quelques pages illustrées.',
    download: 'Télécharger la brochure (PDF)',
    assoc: { title: 'Associations et clubs', text: 'Assemblée générale, planning des bénévoles, tâches du comité, matériel, sondages et inscriptions.' },
    pro: { title: 'Professionnels', text: 'Bars, salles, écoles, cours et activités : annonces avec affiche, inscriptions, liste d’attente, cours récurrents.' },
  },
  album: {
    kicker: 'Nouveau · sans compte',
    title: 'L’album photo de ta soirée, en 10 secondes',
    text: 'Mariage, anniversaire, soirée d’entreprise : tu crées l’album, tu poses l’affiche avec le QR code sur les tables, et tes invités y ajoutent leurs photos depuis leur téléphone. Sans application, sans compte.',
    p1: 'Toutes les photos de la soirée au même endroit',
    p2: 'Un QR code à imprimer, prêt à poser sur les tables',
    p3: 'Chacun enregistre seulement les photos qu’il n’a pas encore',
    cta: 'Créer mon album gratuit',
    note: 'Gratuit, 100 photos sans compte · 600 avec un compte gratuit',
    card: 'Partage tes photos de la soirée !',
  },
  faq: {
    title: 'Questions fréquentes',
    q1: 'Est-ce vraiment gratuit ?',
    a1: 'Oui. EvLY est gratuit et sans publicité, pour toi comme pour tes invités.',
    q2: 'Mes amis doivent-ils créer un compte ?',
    a2: 'Non. Ils peuvent répondre à un événement depuis un simple lien, avec leur prénom. Un compte sert à profiter du chat, des notifications et de tout le reste.',
    q3: 'Est-ce que ça remplace WhatsApp ?',
    a3: 'Pour organiser vos sorties, oui : chaque sortie a son événement, avec son chat, ses réponses et ses infos. Fini les infos noyées dans un groupe qui parle de tout.',
    q4: 'Sur quels appareils ?',
    a4: 'Sur iPhone, sur Android et sur le web (evly.ch), en français, allemand, italien et anglais.',
    q5: 'Que faites-vous de mes données ?',
    a5: 'Elles servent seulement à faire fonctionner l’app : jamais vendues, jamais utilisées pour de la pub. Tout est hébergé en Suisse.',
    q6: 'Et pour une association ?',
    a6: 'EvLY gère aussi les assemblées générales, le planning des bénévoles, les tâches du comité et le matériel du club.',
  },
  final: {
    title: 'Ton prochain événement commence ici.',
    text: 'Crée ton compte en une minute, puis invite tes amis avec un simple lien.',
  },
  footer: {
    brochure: 'Brochure associations (PDF)',
    brochurePro: 'Professionnels (PDF)',
    privacy: 'Confidentialité',
    deleteAccount: 'Supprimer mon compte',
    childSafety: 'Sécurité des enfants',
    contact: 'Contact',
    made: 'Créé à Genève · hébergé en Suisse',
  },
  // Effets et navigation du site d'accueil (2026-11-21)
  fx: {
      "chat1": "c’était où déjà ?",
      "chat2": "qui vient ??",
      "chat3": "on dit 19 h ou 20 h ?",
      "chat4": "moi je peux que dimanche",
      "chat5": "quelqu’un prend les chips ?",
      "chat6": "attendez je relis tout",
      "chat7": "c’est chez Julie non ?",
      "chat8": "JE SUIS IN 🙌",
      "chat9": "ah non finalement 19 h 30",
      "chat10": "qui ramène le vin ?",
      "chat11": "vous avez vu mon message ?",
      "chat12": "ok mais c’est OÙ ??",
      "chat13": "+1",
      "chat14": "on fait un sondage ?",
      "chat15": "j’ai raté 40 messages 😅",
      "chat16": "je vois rien passer 😩",
      "briefKicker": "En bref",
      "briefTitle": "Tout ce qui te concerne, en un coup d’œil",
      "briefText": "Pas besoin d’ouvrir l’événement ni de relire le chat : « En bref » te dit l’essentiel, rien que pour toi.",
      "briefP1": "Quand, où, et qui vient",
      "briefP2": "Ta place en voiture, ce qui manque encore",
      "briefP3": "Ce que tu dois, et à qui",
      "briefP4": "Un résumé à copier, avec un lien pour répondre sans compte",
      "briefAlt": "Écran « En bref » d’un événement dans EvLY",
      "rotPrefix": "Fini les 300 messages pour savoir qui vient…",
      "rot1": "samedi",
      "rot2": "à l’anniversaire de Mamie",
      "rot3": "à l’entraînement",
      "rot4": "à l’AG",
      "rot5": "au Secret Santa",
      "tapHint": "À toi ! Touche « Je suis in »",
      "you": "Toi",
      "welcome": "Bienvenue dans l’événement 🎉",
      "again": "Recommencer",
      "storyKicker": "Comment ça marche",
      "storyTitle": "Du groupe qui déborde à l’événement qui tient",
      "s1": {
          "title": "Le groupe déborde",
          "text": "« C’est où ? », « Qui vient ? », « 19 h ou 20 h ? »… Les infos se perdent dans 143 messages."
      },
      "s2": {
          "title": "Tu crées un événement",
          "text": "Un titre, une date, un lieu. En 30 secondes, tout le monde a la même info au même endroit."
      },
      "s3": {
          "title": "Chacun répond en un geste",
          "text": "« Je suis in », « Peut-être » ou « Je passe ». Tu sais enfin qui vient, même tes invités sans compte."
      },
      "s4": {
          "title": "Tout s’organise tout seul",
          "text": "Qui apporte quoi, les places en voiture, les dépenses partagées : chaque chose a sa place."
      },
      "s5": {
          "title": "Et la prochaine sortie ?",
          "text": "Découvrir te propose les événements et les idées de sorties près de chez toi. Un geste, et c’est un nouvel événement."
      },
      "created": "Nouvel événement",
      "bringTitle": "Qui apporte quoi",
      "bring1": "Tom · le vin 🍷",
      "bring2": "Léa · le dessert 🍰",
      "bring3": "Les chips · à prendre",
      "car": "Noah · 2 places 🚗",
      "expenses": "Dépenses · 84 CHF, partagées",
      "nearYou": "Près de chez toi",
      "idea1": "🎄 Marché de Noël",
      "idea2": "⛸️ Patinoire",
      "idea3": "🛷 Piste de luge",
      "goCircle": "Y aller avec un Cercle",
      "drag": "Fais glisser pour comparer",
      "nav": {
          "hero": "Accueil",
          "story": "Comment ça marche",
          "compare": "En bref",
          "album": "Album photo",
          "audiences": "Pour qui",
          "features": "Fonctions",
          "videos": "Vidéos",
          "discover": "Sorties",
          "trust": "Confiance",
          "faq": "Questions"
      },
      "big": {
          "free": "{{n}} CHF",
          "noads": "{{n}} pub",
          "data": "{{n}} donnée vendue",
          "swiss": "{{n}} % suisse"
      },
      "plans": {
          "friends": {
              "title": "Apéro sur le toit 🌅",
              "when": "Samedi · 19:00"
          },
          "family": {
              "title": "Les 80 ans de Mamie 🎂",
              "when": "Dimanche · 12:00"
          },
          "work": {
              "title": "Afterwork de fin de mois 🍻",
              "when": "Jeudi · 18:30"
          },
          "clubs": {
              "title": "Assemblée générale 🏛️",
              "when": "Mardi · 20:00"
          },
          "pros": {
              "title": "Soirée salsa 💃",
              "when": "Vendredi · 21:00"
          }
      },
      "featured": "Pour toi"
  },
  heroPhone: {
    "day": "Samedi",
    "now": "maintenant",
    "notifTitle": "Julie",
    "notifText": "t’invite : Apéro sur le toit 🌅",
    "tapNotif": "Touche la notification",
    "youIn": "Tu es in ✅",
    "chat": "j’ai pris les glaçons 🧊"
},
  santaStory: {
    "kicker": "Secret Santa, pas à pas",
    "s1": {
        "title": "Tu crées l’événement",
        "text": "« Noël en famille », la date de l’échange et un budget. Tu invites tout le monde avec un lien."
    },
    "s2": {
        "title": "Chacun note ses envies",
        "text": "Une liste d’envies, ou « pas d’envie particulière ». Tu vois qui a déjà répondu."
    },
    "s3": {
        "title": "Le tirage se fait tout seul",
        "text": "Un toucher, et chacun découvre en secret la personne qu’il gâte. Les couples peuvent être séparés."
    },
    "s4": {
        "title": "Des messages anonymes",
        "text": "Pose tes questions à la personne que tu gâtes, sans te trahir. Ton Père Noël secret peut t’écrire aussi."
    },
    "s5": {
        "title": "La grande révélation",
        "text": "Le jour de l’échange, tout le monde découvre qui gâtait qui. Fous rires garantis."
    },
    "eventTitle": "Noël en famille 🎄",
    "eventWhen": "24 décembre · 19:00",
    "budget": "Budget : 30 CHF",
    "participants": "6 participants",
    "wishTitle": "Ma liste d’envies",
    "wish1": "📚 Un bon roman",
    "wish2": "🧦 Des chaussettes rigolotes",
    "wish3": "☕ Un joli mug",
    "wishStatus": "5 sur 6 ont répondu",
    "drawTitle": "Tirage au sort",
    "drawYou": "Tu gâtes…",
    "drawName": "Mamie",
    "drawGift": "Prépare-lui un beau cadeau 🎁",
    "giveTitle": "La personne que TU gâtes",
    "give1": "Tu préfères le thé ou le café ?",
    "give2": "Le thé, toujours ! 🍵",
    "getTitle": "La personne qui TE gâte",
    "get1": "Ton cadeau est prêt 🤫",
    "revealTitle": "Ton Père Noël secret était…",
    "revealName": "Tom !",
    "revealText": "Merci pour le livre 📚"
},
  brief: {
    "sheet": "En bref",
    "title": "Raclette chez Tom 🧀",
    "l1": "📅 Samedi 19:00 · Chez Tom",
    "l2": "✅ 6 in · 1 peut-être · toi aussi",
    "l3": "🚗 Avec Noah, départ 18:30",
    "l4": "🧺 Il manque encore : le pain",
    "l5": "💸 Tu dois 14 CHF à Léa",
    "copy": "Copier le résumé",
    "copied": "Copié !",
    "group": "Les copains",
    "msg": "Raclette chez Tom 🧀\nSamedi 19:00, chez Tom\n6 viennent · il manque le pain\nRéponds ici, sans compte :",
    "link": "evly.ch/invitation…",
    "again": "Revoir"
},
  // Vidéos d’aide sur la page d’accueil (2026-12-02)
  videos: {
      "title": "EvLY en vidéo",
      "text": "7 petites vidéos, de ton premier Cercle aux sorties près de chez toi.",
      "frenchOnly": "Les vidéos sont en français pour l’instant."
  },
};
