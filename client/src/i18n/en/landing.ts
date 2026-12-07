import type { Dict } from '../fr';

const landing: Dict['landing'] = {
  pageTitle: 'EvLY: organise outings with friends, family or your club',
  metaDescription: "Less organising, more getting together. EvLY brings together the answers, chat, expenses and travel for your outings. Free, no ads, hosted in Switzerland.",
  nav: { discover: 'Outings', demo: 'Demo', login: 'Log in', signup: 'Create an account' },
  hero: {
    kicker: 'Free · no ads · hosted in Switzerland',
    title: "Less organising. More getting together.",
    text: 'EvLY brings together everything you need to go out together: a clear event, everyone’s answer, the chat, expenses, travel… For your friends, your family, your club or your colleagues.',
    cta: 'Create my free account',
    demo: 'See the demo',
    guests: 'Your guests can answer even without an account.',
  },
  mock: {
    title: 'Rooftop drinks 🌅',
    when: 'Saturday · 7:00 pm',
    where: 'At Julie’s',
    in: 'I’m in',
    maybe: 'Maybe',
    out: 'I’ll pass',
    count: '{{n}} in · 1 maybe',
    bring: 'Tom is bringing the wine 🍷',
  },
  santa: {
    badge: 'Christmas is coming 🎄',
    title: 'Your Secret Santa, organised in 2 minutes',
    text: 'The draw, everyone’s wish list and the secret messages: it all happens in the EvLY app, for free. For family, colleagues or friends.',
    p1: 'Automatic draw, couples kept apart',
    p2: 'Wish lists and budget',
    p3: 'Anonymous messages with your Secret Santa',
    p4: 'Reminders and the big reveal',
    cta: 'Organise my Secret Santa',
    more: 'How it works',
    example: 'See an example',
  },
  compare: {
    title: 'Same evening, two ways to organise it',
    beforeTitle: 'The group chat',
    before1: 'where was it again?',
    before2: 'who’s coming??',
    before3: '7 or 8 pm?',
    before4: 'i can’t keep up 😩',
    unread: '143 unread messages',
    afterTitle: 'An EvLY event',
    after1: '📅 Saturday 7 pm · At Julie’s',
    after2: '✅ 6 in · 1 maybe · 1 out',
    after3: '🍷 Tom brings the wine, Léa the dessert',
    after4: '🚗 2 seats in Noah’s car',
  },
  audiences: {
    title: 'For all your groups',
    seeExample: 'See an example',
    friends: { tab: 'Friends', p1: 'Who’s coming, in one tap: “I’m in”, “Maybe”, “I’ll pass”', p2: 'Who brings what, and the money sorted out for you', p3: 'Games for the evening: quiz, Killer, trap word' },
    family: { tab: 'Family', p1: 'The surprise birthday, hidden from the person being celebrated', p2: 'The Christmas Secret Santa, with everyone’s wish list', p3: 'Holidays: travel, expenses, photos' },
    work: { tab: 'Colleagues', p1: 'After-work drinks: vote on the place, everyone sees who’s coming', p2: 'The surprise leaving do, with a collection', p3: 'The team party: tasks, run sheet, schedule' },
    clubs: { tab: 'Associations & clubs', p1: 'The general meeting: notice, attendance, votes, minutes', p2: 'Weekly training sessions and the waiting list', p3: 'The volunteer schedule and the club’s equipment' },
    pros: { tab: 'Professionals', p1: 'Announce an evening, a class or a show with a poster', p2: 'Sign-ups, places left and the waiting list', p3: 'Classes that repeat every week' },
  },
  features: {
    title: 'Everything in one place',
    rsvp: { title: 'Who’s coming, finally clear', text: 'Everyone answers in one tap. Guests without an account too, from a simple link.' },
    surprise: { title: 'Surprises stay surprises', text: 'An event can be hidden from the person being celebrated: no need for a second group.' },
    money: { title: 'Expenses, sorted for you', text: 'Everyone adds what they paid, EvLY says who owes how much to whom.' },
    travel: { title: 'Getting there together', text: 'Car sharing and Swiss public transport timetables, right up to the last ride home.' },
    games: { title: 'Group games', text: 'Live quiz, Killer, trap word, decision wheel, Secret Santa.' },
    discover: { title: 'Ideas for going out', text: 'Events and places from Switzerland and France, near you.' },
  },
  discover: {
    title: 'No idea for this weekend?',
    text: 'Concerts, exhibitions, restaurants, walks… Outings from Switzerland and France, near you, to suggest to your friends in one tap.',
    button: 'See all outings',
  },
  trust: {
    title: 'A Swiss app, made for you, not for advertisers',
    free: { title: 'Free', text: 'For you and all your guests.' },
    noads: { title: 'No ads', text: 'Not in the app, not anywhere.' },
    data: { title: 'Your data stays yours', text: 'Never sold, messages encrypted.' },
    swiss: { title: 'Hosted in Switzerland', text: 'Servers at Infomaniak, a Swiss company.' },
  },
  brochures: {
    title: 'For associations and professionals',
    text: 'Every feature for your club, committee or business, in a few illustrated pages (in French).',
    download: 'Download the brochure (PDF)',
    assoc: { title: 'Associations and clubs', text: 'General meetings, volunteer schedule, committee tasks, equipment, polls and sign-ups.' },
    pro: { title: 'Professionals', text: 'Bars, venues, schools, classes and activities: announcements with a poster, sign-ups, waiting list, recurring classes.' },
  },
  album: {
    kicker: 'New · no account',
    title: 'Your party’s photo album, in 10 seconds',
    text: 'Wedding, birthday, company party: you create the album, put the poster with the QR code on the tables, and your guests add their photos from their phones. No app, no account.',
    p1: 'All the party’s photos in one place',
    p2: 'A QR code to print, ready for the tables',
    p3: 'Everyone saves only the photos they don’t have yet',
    cta: 'Create my free album',
    note: 'Free, 100 photos without an account · 600 with a free account',
    card: 'Share your photos of the party!',
  },
  faq: {
    title: 'Frequently asked questions',
    q1: 'Is it really free?',
    a1: 'Yes. EvLY is free and ad-free, for you and for your guests.',
    q2: 'Do my friends need an account?',
    a2: 'No. They can answer an event from a simple link, with their first name. An account gives them the chat, notifications and everything else.',
    q3: 'Does it replace WhatsApp?',
    a3: 'For organising your outings, yes: each outing has its event, with its chat, answers and info. No more details lost in a group that talks about everything.',
    q4: 'On which devices?',
    a4: 'On iPhone, Android and the web (evly.ch), in French, German, Italian and English.',
    q5: 'What do you do with my data?',
    a5: 'It’s only used to run the app: never sold, never used for advertising. Everything is hosted in Switzerland.',
    q6: 'And for an association?',
    a6: 'EvLY also handles general meetings, the volunteer schedule, committee tasks and the club’s equipment.',
  },
  final: {
    title: 'Your next event starts here.',
    text: 'Create your account in a minute, then invite your friends with a simple link.',
  },
  footer: {
    brochure: 'Associations brochure (PDF, French)',
    brochurePro: 'Professionals (PDF, French)',
    privacy: 'Privacy',
    deleteAccount: 'Delete my account',
    childSafety: 'Child safety',
    contact: 'Contact',
    made: 'Made in Geneva · hosted in Switzerland',
  },
  // Effets et navigation du site d'accueil (2026-11-21)
  fx: {
      "chat1": "where was it again?",
      "chat2": "who’s coming??",
      "chat3": "7 or 8 pm?",
      "chat4": "I can only do Sunday",
      "chat5": "is someone bringing crisps?",
      "chat6": "wait, I’m reading it all back",
      "chat7": "it’s at Julie’s, right?",
      "chat8": "I’M IN 🙌",
      "chat9": "oh no, 7:30 after all",
      "chat10": "who’s bringing the wine?",
      "chat11": "did you see my message?",
      "chat12": "ok but WHERE??",
      "chat13": "+1",
      "chat14": "shall we do a poll?",
      "chat15": "I missed 40 messages 😅",
      "chat16": "I can’t keep up 😩",
      "briefKicker": "At a glance",
      "briefTitle": "Everything that concerns you, at a glance",
      "briefText": "No need to open the event or scroll back through the chat: “At a glance” gives you the essentials, just for you.",
      "briefP1": "When, where and who’s coming",
      "briefP2": "Your seat in the car, what’s still missing",
      "briefP3": "What you owe, and to whom",
      "briefP4": "A summary to copy, with a link to answer without an account",
      "briefAlt": "“At a glance” screen of an event in EvLY",
      "rotPrefix": "No more 300 messages to find out who’s coming…",
      "rot1": "on Saturday",
      "rot2": "to Grandma’s birthday",
      "rot3": "to training",
      "rot4": "to the AGM",
      "rot5": "to Secret Santa",
      "tapHint": "Your turn! Tap “I’m in”",
      "you": "You",
      "welcome": "Welcome to the event 🎉",
      "again": "Start again",
      "storyKicker": "How it works",
      "storyTitle": "From an overflowing group chat to an event that holds",
      "s1": {
          "title": "The group chat overflows",
          "text": "“Where is it?”, “Who’s coming?”, “7 or 8 pm?”… The info gets lost in 143 messages."
      },
      "s2": {
          "title": "You create an event",
          "text": "A title, a date, a place. In 30 seconds, everyone has the same info in the same place."
      },
      "s3": {
          "title": "Everyone answers in one tap",
          "text": "“I’m in”, “Maybe” or “I’ll pass”. You finally know who’s coming, even guests without an account."
      },
      "s4": {
          "title": "Everything falls into place",
          "text": "Who brings what, seats in the car, shared expenses: everything has its place."
      },
      "s5": {
          "title": "What about the next outing?",
          "text": "Discover suggests events and outing ideas near you. One tap, and it’s a new event."
      },
      "created": "New event",
      "bringTitle": "Who brings what",
      "bring1": "Tom · the wine 🍷",
      "bring2": "Léa · dessert 🍰",
      "bring3": "Crisps · up for grabs",
      "car": "Noah · 2 seats 🚗",
      "expenses": "Expenses · CHF 84, shared",
      "nearYou": "Near you",
      "idea1": "🎄 Christmas market",
      "idea2": "⛸️ Ice rink",
      "idea3": "🛷 Sledging run",
      "goCircle": "Go with a Circle",
      "drag": "Drag to compare",
      "nav": {
          "hero": "Home",
          "story": "How it works",
          "compare": "At a glance",
          "album": "Photo album",
          "audiences": "Who it’s for",
          "features": "Features",
          "videos": "Videos",
          "discover": "Outings",
          "trust": "Trust",
          "faq": "Questions"
      },
      "big": {
          "free": "CHF {{n}}",
          "noads": "{{n}} ads",
          "data": "{{n}} data sold",
          "swiss": "{{n}}% Swiss"
      },
      "plans": {
          "friends": {
              "title": "Rooftop drinks 🌅",
              "when": "Saturday · 19:00"
          },
          "family": {
              "title": "Grandma’s 80th 🎂",
              "when": "Sunday · 12:00"
          },
          "work": {
              "title": "End-of-month afterwork 🍻",
              "when": "Thursday · 18:30"
          },
          "clubs": {
              "title": "General meeting 🏛️",
              "when": "Tuesday · 20:00"
          },
          "pros": {
              "title": "Salsa night 💃",
              "when": "Friday · 21:00"
          }
      },
      "featured": "For you"
  },
  heroPhone: {
    "day": "Saturday",
    "now": "now",
    "notifTitle": "Julie",
    "notifText": "invites you: Rooftop drinks 🌅",
    "tapNotif": "Tap the notification",
    "youIn": "You’re in ✅",
    "chat": "I got the ice 🧊"
},
  santaStory: {
    "kicker": "Secret Santa, step by step",
    "s1": {
        "title": "You create the event",
        "text": "“Family Christmas”, the day of the exchange and a budget. You invite everyone with a link."
    },
    "s2": {
        "title": "Everyone adds their wishes",
        "text": "A wish list, or “nothing in particular”. You can see who has already answered."
    },
    "s3": {
        "title": "The draw does itself",
        "text": "One tap, and everyone secretly finds out who they are spoiling. Couples can be kept apart."
    },
    "s4": {
        "title": "Anonymous messages",
        "text": "Ask the person you are spoiling your questions without giving yourself away. Your Secret Santa can write to you too."
    },
    "s5": {
        "title": "The big reveal",
        "text": "On the day of the exchange, everyone finds out who was spoiling whom. Laughs guaranteed."
    },
    "eventTitle": "Family Christmas 🎄",
    "eventWhen": "24 December · 19:00",
    "budget": "Budget: 30 CHF",
    "participants": "6 participants",
    "wishTitle": "My wish list",
    "wish1": "📚 A good novel",
    "wish2": "🧦 Funny socks",
    "wish3": "☕ A nice mug",
    "wishStatus": "5 of 6 have answered",
    "drawTitle": "The draw",
    "drawYou": "You’re spoiling…",
    "drawName": "Grandma",
    "drawGift": "Find her a lovely present 🎁",
    "giveTitle": "The person YOU are spoiling",
    "give1": "Tea or coffee?",
    "give2": "Tea, always! 🍵",
    "getTitle": "The person spoiling YOU",
    "get1": "Your present is ready 🤫",
    "revealTitle": "Your Secret Santa was…",
    "revealName": "Tom!",
    "revealText": "Thanks for the book 📚"
},
  brief: {
    "sheet": "At a glance",
    "title": "Raclette at Tom’s 🧀",
    "l1": "📅 Saturday 19:00 · At Tom’s",
    "l2": "✅ 6 in · 1 maybe · you too",
    "l3": "🚗 With Noah, leaving 18:30",
    "l4": "🧺 Still missing: the bread",
    "l5": "💸 You owe Léa 14 CHF",
    "copy": "Copy the summary",
    "copied": "Copied!",
    "group": "The gang",
    "msg": "Raclette at Tom’s 🧀\nSaturday 19:00, at Tom’s\n6 coming · bread still missing\nReply here, no account needed:",
    "link": "evly.ch/invitation…",
    "again": "Replay"
},
  // Vidéos d’aide sur la page d’accueil (2026-12-02)
  videos: {
      "title": "EvLY on video",
      "text": "7 short videos, from your first Circle to outings near you.",
      "frenchOnly": "The videos are in French for now."
  },
};
export default landing;
