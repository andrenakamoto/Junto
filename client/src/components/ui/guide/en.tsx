import { L, P, type Group, type GuideText } from './parts';

// User guide in English
const groups: Group[] = [
  {
    title: 'The basics',
    topics: [
      {
        id: 'discussion', emoji: '💬', title: 'Circle discussion', summary: 'Talk between outings, without mixing everything up',
        body: <>
          <P>Each Circle can have its <strong>Discussion</strong>: the “💬 Discussion” card at the top of the list of events. It's for anything
            that isn't an outing yet (“Anyone free on Saturday?”). Messages <strong>disappear after 7 days</strong> (in an Organisation: 3 months, and 1 month for photos): what matters goes into an event.</P>
          <P><strong>Make an event</strong> under a message opens “Create an event” with that message as the title. Reactions, photos and
            @username mentions, like in an event's chat.</P>
          <P>The creator and organisers choose in the Circle settings: <strong>Open</strong> (everyone writes),{' '}
            <strong>Announcements</strong> (only they write, the others react) or <strong>Off</strong>. Notifications: an orange dot and a
            push for every message (in Notifications you can limit them to messages that mention you).</P>
        </>,
      },
      {
        id: 'vocabulaire', emoji: '🧭', title: 'Circle, event, Chat', summary: 'The three words to know',
        body: <>
          <P>A <strong>Circle</strong> is your group: friends, family, colleagues, club, association. An <strong>event</strong>{' '}
            is a specific event in a Circle (“Pizza on Friday?”, “Annual bingo”). Each event has its own{' '}
            <strong>Chat</strong> and sections: a birthday and a drinks evening never get mixed up.</P>
          <P>On the left: <strong>“+ Create”</strong> (an event, a date poll, a Circle, or join a Circle), then{' '}
            <strong>“All my events”</strong> (by date, as a list or a <strong>calendar</strong>), “Discover” and your Circles.
            Circles and a Circle’s events are sorted by latest activity.</P>
        </>,
      },
      {
        id: 'cercle', emoji: '👥', title: 'Create, join, invite to a Circle', summary: 'Access code, link, QR code or invitation',
        body: <>
          <P><strong>“Create a Circle”</strong> under “My Circles” (name, description, colour). <strong>“Join a
            Circle”</strong> with its <strong>access code</strong>, a link or a QR code. If you already have an account, a
            member can also invite you by username or email: the invitation arrives in the bell 🔔.</P>
          <P>Depending on the Circle, a request is accepted by the <strong>organisers</strong> (the default), by a majority
            vote of members, or straight away. In vote mode, nobody can decline on their own.</P>
          <P>Open the member list by tapping “N members” on the Circle or the <strong>“Members”</strong> button at the top of its events (the Circle’s other actions are in the ⋯ menu): who’s online,
            roles, “Invite” button.</P>
        </>,
      },
      {
        id: 'contacts', emoji: '📇', title: 'My contacts', summary: 'Everyone from your Circles, in one place',
        body: <>
          <P>The <strong>“Contacts”</strong> button (in the ☰ menu at the bottom of the Circle list) lists everyone you share a Circle with,
            with your Circles in common. Search by first name or username; tap a Circle to open it.</P>
          <P>Tap a person to open their <strong>card</strong>: Circles and upcoming events in common, <strong>“Make an event”</strong>{' '}
            in a shared Circle, and <strong>“Invite”</strong> to one of your other Circles. The same card opens when you tap an
            avatar (members, chat).</P>
          <P>In a Circle's “Invite” window, <strong>“From my contacts”</strong> suggests members of your other Circles: tick them and
            invite them all at once. You only see people you already see in your Circles (first name and username); people
            you've hidden don't appear.</P>
        </>,
      },
      {
        id: 'decouvrir', emoji: '🧭', title: 'Discover', summary: 'Outings near you, and going together',
        body: <>
          <P>The <strong>“Discover”</strong> button (next to “All my events”) shows events for the next 14 days and
            <strong> outing ideas</strong> (escape rooms, bowling, museums, restaurants by cuisine…) all over <strong>Switzerland</strong> and <strong>France</strong> (in France, outing ideas for an area viewed for the first time arrive after a few minutes).
            Choose the place (a town, a village or “Near me”) and the radius (10, 25 or 50 km), filter by day or category, or search for a word (“salsa”, “concert”…). The <strong>“Map”</strong> button shows everything on the map (swisstopo in Switzerland, IGN in France); tap a pin to see the place. On a place too, “Go with a Circle” suggests an event (you pick the date).</P>
          <P>On an event, <strong>“Go with a Circle”</strong> opens a ready-filled event (title, date, place, link) in the
            Circle of your choice; <strong>“More info”</strong> opens the website of the organiser or of the agenda the listing comes from.</P>
          <P>Listings come from public agendas (for example the City of Geneva’s) and from the EvLY team.
            <strong> They may contain mistakes</strong>: always check the organiser’s website, and use “Report a mistake” if
            something is wrong. Discover is also visible without an account, at evly.ch/sorties.</P>
          <P><strong>“Post a public event”</strong> is coming soon for organisers: leave your details to be notified. Accounts already authorised by EvLY publish an event in <strong>announcement mode</strong> with <strong>“Publish in Discover”</strong> (the event’s ⋮ menu or 🧭 icon): the listing follows the event, and anyone can <strong>“Sign up”</strong> through its invitation link.</P>
        </>,
      },
      {
        id: 'dispo', emoji: '🟢', title: '“I’m free”', summary: 'Say you’re free, and turn it into an event',
        body: <>
          <P>In a Circle, <strong>“I’m free”</strong> (the green button, next to “Discussion”): <strong>now</strong> (for 3 hours) or{' '}
            <strong>tonight</strong>, with an activity if you like (🍻 Drinks, 🍕 Food, 🎬 Cinema…) and a short note. You can say it in
            several Circles at once. Members get a notification, and the Circle's card shows “🟢 3 free”.</P>
          <P>As soon as <strong>enough people are free</strong> (3 by default), <strong>“Start an event”</strong> suggests a ready-made
            Event (“Drinks tonight 🍻”, with a suggested time); the availabilities are then cleared. Everything also disappears on its
            own at the end of the chosen time.</P>
          <P>In the window, <strong>“Suggest an event from”</strong> starts at the Circle’s number; you can change it for your own availability (for example “from 2” if a one-to-one is enough).</P>
          <P>The feature is <strong>off by default</strong>: the Circle's creator and organisers turn it on or off and choose the number of people in the Circle settings.
            To stop the notifications: Notifications → “Who’s free in my Circles”.</P>
        </>,
      },
      {
        id: 'plan', emoji: '📅', title: 'Create and edit an event', summary: 'Title, date, place, limit, features',
        body: <>
          <P>The quickest way: <strong>"+ Create" › Simple event</strong>, at the very top of the Circle list. Fill in the event, then choose
            <strong>who with</strong>: one of your Circles, or <strong>"Just a link"</strong> (invite anyone you like, even without the
            app). Place not chosen yet? Tick <strong>"To be decided"</strong> and add it later. Once the event is created, tap
            <strong>"Invite"</strong> at the top of the event to send the link. In the event, Rides, Votes and Expenses only show up when they're used: otherwise, tap
            <strong>"+ Add"</strong>.</P>
          <P><strong>“Create an event”</strong> at the bottom of the event list: title, description, date, place, participant
            limit, <strong>important information</strong> (a box that stands out). The <strong>end date is
            required</strong>: the event is deleted that day (3 weeks at most after it starts). The Circle’s members are
            notified.</P>
          <P>The creator edits their event with the pencil; they can let everyone change the dates and place, or the important
            information. Every change is kept in the <strong>history</strong>.</P>
          <P>In <strong>“Advanced settings”</strong>, the <strong>“Event features”</strong> list is sorted by category (Talk,
            Organise, Celebrate and give, Play): untick what you don’t need and tick the features to turn on (schedule,
            assembly, gift pot, games…). You can change this later with the event’s settings icon.</P>
        </>,
      },
      {
        id: 'types', emoji: '✨', title: 'Simple event or template', summary: 'Ready-made events: surprise, Secret Santa, general meeting…',
        body: <>
          <P>In a Circle, <strong>“Create”</strong> offers <strong>Simple event</strong> (the essentials in 30 seconds),
            <strong> Start from a template</strong> and <strong>Suggest dates</strong>. An event from a template comes already set up for its purpose:</P>
          <P>🎂 <strong>Surprise</strong> (you choose who it’s for: the event is hidden from them, gift pot on) · 🎅 <strong>Secret Santa</strong>
            (24 to 31 December; once the gifts are exchanged, the reveal ends the event that evening) · 🗳️ <strong>General meeting</strong>
            (Circle creator and organisers) · 📋 <strong>Organising together</strong> (task schedule) · 📣 <strong>Announcement</strong>
            (announcement mode) · 🔁 <strong>Class</strong> (every week, 1 h 30) · 🎲 <strong>Game night</strong> (you choose the games) ·
            🧳 <strong>Weekend or trip</strong> (over several days).</P>
          <P>Everything can still be changed: in “More options” before creating, then in “Edit”.</P>
        </>,
      },
      {
        id: 'repondre', emoji: '✋', title: 'Replying and the waiting list', summary: 'I’m in · Maybe · Can’t make it',
        body: <>
          <P>Joining an event means giving your agreement: <strong>I’m in</strong>, <strong>Maybe</strong> or{' '}
            <strong>Can’t make it</strong>, visible to all participants. Others are told when someone joins or drops
            out.</P>
          <P><strong>Waiting list</strong>: an event with a limit is full when the “I’m in” and “Maybe” replies reach it. Join
            the waiting list: as soon as a spot opens up, you’re added automatically, in order, and notified. Your position
            shows on the card (“Waiting no. 2”).</P>
          <P><strong>Members section</strong>: replies by group (I’m in, Maybe, waiting list, Can’t make it) and the Circle members who
            <strong> haven’t answered yet</strong>; tap a number in the summary to see only that group. The event’s creator and the
            organisers can <strong>remind</strong> those who haven’t answered, once a day.</P>
          <P><strong>Companions</strong>: on your line in the Members section (or under your answers in Announcement mode, and on the
            invitation page without an account), say how many of you are coming, including you (1 by default). The total shows at the top
            of the section, and spots in a limited event count everyone. The creator can correct it for someone, change the maximum (5
            companions by default) or turn companions off under “Participants”.</P>
        </>,
      },
      {
        id: 'sondage-dates', emoji: '🗓️', title: 'Date poll', summary: 'Find the date before creating the event',
        body: <>
          <P>In a Circle, <strong>“Create” › “Suggest dates”</strong>: everyone ticks all the dates that suit them, or “Not
            available”. The poll has its own chat. When a date stands out, <strong>“Create the event”</strong> turns it into
            an event (the conversation carries over). Its creator can <strong>add dates</strong> along the way: people who have
            already answered are notified.</P>
          <P>It ends the day after the last suggested date, 30 days at most; its creator gets a reminder the day before.</P>
        </>,
      },
      {
        id: 'recurrent', emoji: '🔁', title: 'Repeating events', summary: 'Every week, every 2 weeks, every month',
        body: <P>When creating, choose <strong>“Repeat”</strong>: every week, every 2 weeks or every month, with an optional
          “Until”. As soon as the date has passed, the next event is created with the same info and settings, and replies are
          reset. Polls, matches and wheels carry over without the votes: everyone votes again. Event menu: <strong>“Cancel this time”</strong> or <strong>“Stop repeating”</strong>.</P>,
      },
      {
        id: 'surprise', emoji: '🤫', title: 'Who sees this event (surprise, reserved)', summary: 'Hide an event from some people, or reserve it for a few',
        body: <P>In <strong>More options › Participants › Who sees this event?</strong>: <strong>“Hide from…”</strong> (for these
          people the event doesn’t exist: no list, notification or email) or <strong>“Only for…”</strong> (only the people you
          choose see it, for example an association’s committee; people who join the Circle later don’t see it either). For a
          birthday, tick <strong>“It’s a surprise”</strong>: others see a “Shh, don’t tell!” banner. The same goes for date
          polls.</P>,
      },
      {
        id: 'plusieurs-cercles', emoji: '🔗', title: 'Event for several Circles', summary: 'One event for several groups',
        body: <P>If you created or organise several Circles (a school, a club with several groups), tick
          <strong> “Event for several Circles”</strong> under “Participants” when creating: the event appears in every chosen Circle,
          with one chat and one list of participants. The Circles can’t be changed afterwards. Before joining, everyone is told
          that people from other Circles will see their first name and username.</P>,
      },
      {
        id: 'annonce', emoji: '📣', title: 'Announcement mode', summary: 'Inform people and know who’s coming (show, class…)',
        body: <P>When creating, under <strong>Features › Organise</strong>, tick <strong>“Announcement mode”</strong>: all features are off and the participant list is
          reserved for the creator and organisers. Participants see the info, poster and documents, and reply; they only see
          their own reply (and the places left if the event is limited). The creator and organisers add the poster (photos shown
          large at the top of the info) and documents; participants can’t add any (“Who adds photos and files” rule under
          Rules, available for any event).</P>,
      },
      {
        id: 'allerAvec', emoji: '🎟️', title: 'Go with a Circle', summary: 'Go to an event with your friends',
        body: <>
          <P>In an event in Announcement mode (a gala, a party…), the <strong>“Go with a Circle”</strong> button creates an event in
            one of your Circles, already filled in with the title, dates and place. Your friends get organised there: who’s
            coming, chat, travel.</P>
          <P>The friends’ event shows an <strong>“Event”</strong> card with the “Register for the event” button: everyone registers
            themselves, and the organiser’s places are respected. Replying in the friends’ event doesn’t register you for the
            event. The organiser can turn this off in the event’s Rules.</P>
        </>,
      },
      {
        id: 'invites', emoji: '🔗', title: 'Invite someone from outside', summary: 'A link to a single event, with or without an account',
        body: <>
          <P>In an event, <strong>Invite</strong> → “Event link”: a link to share (WhatsApp, text, QR code). The person sees{' '}
            <strong>this event only</strong>, nothing else of the Circle. The <strong>“Who invites outside people”</strong> rule
            (the event’s Rules) says who can share it: all participants, the creator and organisers, or nobody. In a Circle,
            <strong>Invite</strong> offers the Circle’s code and link, following its admission rule.</P>
          <P>Without an account, they can reply with their <strong>first name</strong> (in, maybe, I’ll pass). If they later
            create an account, their replies follow them.</P>
          <P>Outside a Circle, <strong>“Organise an outing”</strong> (login page) creates an event in 30 seconds, even without
            an account, kept in your personal Circle “My events”.</P>
        </>,
      },
    ],
  },
  {
    title: 'In an event',
    topics: [
      {
        id: 'fiche', emoji: '📱', title: 'The event page', summary: 'Cards on phones, tabs on large screens',
        body: <>
          <P>On a phone, the page shows <strong>one card per section</strong> (Chat, Info, Rides, Members, Votes, Expenses
            and features turned on). An orange dot flags something new. Back: arrow, back button or swipe from the left
            edge. At the bottom, the <strong>action bar</strong>: Invite, Photos, Calendar, Story and Summary.</P>
          <P>On computers and tablets, the sections are tabs.</P>
        </>,
      },
      {
        id: 'en-bref', emoji: '✨', title: 'At a glance', summary: 'Your summary of the event in one look',
        body: <>
          <P>The <strong>At a glance</strong> button (on the event card, in the list of events) sums up the event, without opening it,
            <strong>for you</strong>: date, place, who’s coming, important info, your ride, what you’re bringing, what you owe
            or are owed, your group gift, your shifts and what’s waiting for your answer. Tap a line to open that
            section.</P>
          <P><strong>Copy the summary</strong> copies a text to send to someone (date, place, who’s coming, free seats,
            what’s still needed) with a link to reply, even without an account. Nothing personal is included. Only for
            “I’m in” and “Maybe” answers.</P>
        </>,
      },
      {
        id: 'chat', emoji: '💬', title: 'Chat', summary: 'Mentions, reactions, photos, voice messages',
        body: <>
          <L items={[
            <><strong>@username</strong> to mention someone (notified even when muted).</>,
            <>Emoji reactions and <strong>replies</strong>: “Reply” under a message (even a reply) quotes it above your reply, and tapping the quote jumps back to the original message; on a phone, tap a message to react.</>,
            <><strong>Photos</strong> (camera or gallery) and <strong>voice messages</strong> (microphone button, 2 minutes at most).</>,
            <>Edit or delete your message for <strong>15 minutes</strong>; you can delete a photo you sent at any time.</>,
            <><strong>Report</strong> a message to the EvLY team, or <strong>hide</strong> a person (their messages and notifications disappear for you).</>,
          ]} />
        </>,
      },
      {
        id: 'infos', emoji: '📋', title: 'Info, photos and files', summary: 'Important information, gallery, documents',
        body: <P>The <strong>Info</strong> section brings together the description, <strong>important information</strong>,
          files and the photo gallery. <strong>“Download all photos”</strong> gets everything at once (ZIP): do it before
          the end date. 10 MB per file, 200 MB per event. The description (500 characters) and important information (5,000
          characters) can be formatted with the buttons above the field: <strong>bold</strong>, <em>italic</em>, <u>underline</u>, bulleted or numbered lists.</P>,
      },
      {
        id: 'votes', emoji: '🗳️', title: 'Votes: poll, Match, Whose turn?', summary: 'Three ways to decide together',
        body: <>
          <L items={[
            <><strong>Poll</strong>: one question, one choice. Anonymous or not; if not, everyone sees who voted for what.</>,
            <><strong>Match</strong> ❤️: everyone says yes or no to each suggestion (swipeable cards, optional photo).
              Others’ answers stay hidden until you’ve finished. “It’s a match” when everyone said yes. Once
              everyone has played (or at the deadline), <strong>the suggestion with the most yeses wins</strong>, drawn by lot if there’s a tie:
              nobody can pick anything else. The event’s creator can close the match if someone hasn’t played, and add the winner to the
              important information. The match works for any kind of vote: a place, a menu, the best pumpkin…</>,
            <><strong>Whose turn?</strong> 🎡: a wheel picks someone from the event at random (“I’m in” and “Maybe”). Untick
              the people to take off: their names are shown with the result. The wheel spins at the same time on every phone
              watching the event. Option “Never the same person twice”.</>,
          ]} />
        </>,
      },
      {
        id: 'trajets', emoji: '🚗', title: 'Rides (car sharing)', summary: 'Offer, ride along, look for a seat',
        body: <P>A driver offers an outbound ride (departure, time, seats, note for the way back). Passengers tap{' '}
          <strong>“I’m in”</strong>; without a car, <strong>“I’m looking for a seat”</strong>. Replying “Can’t make it”
          takes you off your ride. <strong>Several of you</strong> (with children…): pick the number of seats with − / + before getting in or in your request; it starts from the number of people set in Members, and can be changed once aboard.</P>,
      },
      {
        id: 'transports', emoji: '🚌', title: 'By public transport', summary: 'Timetables, travelling together, last ride back',
        body: <P>In the Rides section, say where you’re leaving from and where you’re going: an address, a place or a stop
          (departure saved if you want). Nobody else sees your address. EvLY
          shows the connections to arrive on time (buses, trams and trains across Switzerland) and the <strong>last ride back</strong>{' '}
          of the night. <strong>“I suggest this connection”</strong> invites the others to travel with you; reminder 30 minutes
          before departure.</P>,
      },
      {
        id: 'depenses', emoji: '💶', title: 'Expenses and “who brings what”', summary: 'List to bring, shared costs, CHF or €',
        body: <>
          <P><strong>Who brings what</strong>: a list (with quantities) where everyone taps “I’ll bring it”.</P>
          <P><strong>Expenses</strong>: who paid what for whom; EvLY works out the balances and suggests the simplest
            transfers. Francs and euros are counted separately, with no conversion. No money goes through EvLY. If there are
            expenses, a summary is emailed before the event is deleted.</P>
        </>,
      },
    ],
  },
  {
    title: 'Features to turn on',
    topics: [
      {
        id: 'taches', emoji: '✅', title: 'Tasks', summary: 'What to do before the event, and what must be done first',
        body: <P>To prepare a party or an event as a team. Sort tasks into <strong>areas</strong> (Venue, Catering, Entertainment… or
          “Start with typical areas”), give each one to one or more <strong>people in charge</strong> and set a <strong>due date</strong>: they
          get a reminder two days before. In “Start after”, list the tasks that must be done first: until they are, the task is
          <strong> blocked</strong> 🔒, and when the last one is done, the people in charge are told they can start. The <strong>“By
          status”</strong> view shows what is in progress, ready, blocked or done; “My tasks” and “Overdue” filter the list. Each task has a
          number so you can find it; tap it (or its arrow) to open it: start it, finish it, comment, take it on (“I’ll take it”) or edit it. Everyone adds tasks and moves them forward;
          the person who created a task and the organisers can delete it. For shifts on the day itself, use the Schedule instead. At the bottom,
          <strong>📎 Documents</strong> gathers the team's files (quotes, room layout, budget… as PDF, Word, Excel, PowerPoint or photo, 20 MB
          per document), filed by area if you like; “Download all” gets them as a ZIP before the event is deleted.</P>,
      },
      {
        id: 'fournisseurs', emoji: '🤝', title: 'Suppliers', summary: 'Caterer, venue, sound: quotes, payments and contacts in one place',
        body: <P>To keep track of an event's suppliers. “Add a supplier” takes one from the <strong>Circle's supplier book</strong> (with “Already used
          for…” from earlier events) or creates a new one, kept in the book for next time. A bar shows where it stands:
          <strong>to contact → quote requested → quote received → confirmed → paid</strong>. Tap the step you have reached, forwards or backwards;
          “Put on hold” greys it out without losing its step, and the history keeps every change.
          Choose who is <strong>in charge</strong>, link it to a Tasks group, note what matters for this event and comment together; tap the phone
          number to call. The <strong>amounts</strong> (quote, deposit, balance, due dates) and the <strong>documents</strong> (quote, contract,
          invoice) are only visible to the organisers (whoever created the event, whoever created the Circle and its organisers), who alone can mark
          “paid”; they can also show them to all participants (“Who sees quotes…” at the top of the section), who can view but not change them. Reminders: 3 days before a deposit or balance is due, and a follow-up if a requested quote hasn't arrived after 7 days. The full
          supplier book opens from the Circle's ⋯ menu (tick it in the Circle’s settings, “Circle tools”; already there in an Organisation).</P>,
      },
      {
        id: 'materiel', emoji: '📦', title: 'Equipment', summary: 'Sound, tables, tents: book them and know who has them',
        body: <><P><strong>Inventory</strong>: the Circle’s ⋯ menu → “Equipment inventory” (tick it in the Circle’s settings, “Circle tools”; already there in an Organisation, where it’s shared by all its Circles). The organisers list each item with its quantity, storage place and condition; everyone can see <strong>where it is</strong>: in storage or with whom, and its next bookings.</P>
          <P>In an event, turn on <strong>“Equipment”</strong> (Prepare as a team): “Book equipment” first asks for the <strong>pick-up</strong> and <strong>return</strong> dates (often the day before and the day after), then you tick everything you need at once: the dates apply to every item, and you can change them for just one. EvLY shows what’s free on those dates and warns if some is short (already booked elsewhere). When you pick it up, tap <strong>“I’ll take it”</strong>; when you bring it back, <strong>“Returned”</strong> with its condition (fine, damaged or some missing).</P>
          <P>Not returned the day after the end? The person who has it gets a reminder. In an Organisation, the cockpit lists unreturned equipment, booking conflicts and what’s under repair.</P></>,
      },
      {
        id: 'deroule', emoji: '🎬', title: 'Run of show', summary: 'The evening’s programme, minute by minute',
        body: <P>Add the items in order (guests arrive, speech, dinner…) with their <strong>duration</strong>: each one starts when the
          previous one ends, the first when the event starts, and the times are worked out for you. An item can also start at a <strong>set
          time</strong>: it is placed automatically, <strong>in sequence</strong> (the rest follows it) or <strong>in parallel</strong> (at the
          same time as other items, without moving the rest). For each: place or room, people in charge (notified when an item is given to them or its time or place changes, then <strong>an hour and 10 minutes before</strong>; “My items”, “Add to my calendar” and “At a glance” show them their items). Each item is either part of the <strong>guest programme</strong> or <strong>prep</strong> (behind the scenes, in grey); “Copy the programme” only takes the guest programme, equipment and tech, notes;
          volunteers from the Schedule on duty at that time are shown too. On the night, the current and next items are highlighted, and
          <strong> “+15 min”</strong> moves everything after it when you run late. “Copy the programme” gives the times and titles to paste
          into the event for guests; “Run sheet” creates a full PDF to print for the team and suppliers.</P>,
      },
      {
        id: 'idees', emoji: '💡', title: 'Ideas', summary: 'Brainstorming in a session, with the app projected on one screen',
        body: <P>To come up with ideas together: project EvLY, one person types, everyone watches and talks. <strong>“Project full screen”</strong>
          shows the themes in columns, in large text, with a <strong>timer</strong>: pick the theme at the bottom, type the idea, Enter. Drag an
          idea to another theme with the mouse. Tap an idea to note <strong>show-of-hands votes</strong> (+1 / −1), mark it ⭐ Kept, ❓ To explore
          or ✖ Dropped, give it a colour, <strong>merge</strong> it with a similar one or, if Tasks are turned on, <strong>turn it into a
          task</strong> (area and people in charge). Double-click to fix the text. After the session the board stays in the event, everyone can
          read it on their phone, and “Copy the summary” gives the kept ideas and those to explore, by theme.</P>,
      },
      {
        id: 'benevoles', emoji: '🙋', title: 'Schedule', summary: 'Shifts with times, everyone signs up',
        body: <P>The event’s creator and the Circle’s organisers create the shifts (time, number of people). Signing up counts
          as “I’m in”. Summary “X people still needed”, “My shifts” filter, warning if two shifts overlap. Reminder by
          notification <strong>one hour before</strong> the shift starts. With <strong>0 people</strong>, the line simply shows in the programme (doors open,
          lunch…), with no sign-up. On site, the people signed up for the shift (and the organisers) can
          <strong> comment</strong> on it (“an extension cable is missing”): the person who created the shift is
          notified. They can also mark it <strong>“Task finished”</strong>, which notifies them too. A shift’s 📅 icon <strong>adds it to your calendar</strong> (phone or calendar account), with its time, the event’s location and a link to the schedule.</P>,
      },
      {
        id: 'assemblee', emoji: '🏛️', title: 'Assembly', summary: 'Agenda, proxies, votes, minutes',
        body: <>
          <P>For an association’s general meeting or a committee. The event’s date is the date of the assembly; the event’s
            creator and the Circle’s organisers run it, with an optional secretary.</P>
          <L items={[
            <><strong>Before</strong>: agenda (information, vote, election) with documents, notice (app, notification,
              email), <strong>proxies</strong> to another member.</>,
            <><strong>Settings</strong>: voting members (untick passive members), quorum, <strong>hybrid</strong> assembly (remote participation).</>,
            <><strong>Check-in</strong>: when the assembly opens, “Show the code full screen” projects the room code and a QR
              code. Everyone checks in by typing the code or scanning the QR code; the organiser ticks those without their phone in the
              attendance list (people not checked in yet first, search). <strong>Without a phone</strong>, someone votes on the
              organiser’s device (“Let someone vote on this device”, the ballot stays secret). A member <strong>without EvLY</strong> can be added by hand in the attendance list.</>,
            <><strong>During</strong>: only people checked in vote, once for themselves and once per proxy. Live quorum,{' '}
              <strong>secret ballot</strong> or show of hands, simple, absolute or two-thirds majority, elections, decisions
              by acclamation.</>,
            <><strong>After</strong>: PDF minutes (attendees, proxies, results, people elected), sent to the event’s creator
              when it closes. Remember to keep them: the event will be deleted on its end date.</>,
          ]} />
          <P>With a secret ballot, nobody can know who voted for what. The association’s statutes prevail.</P>
        </>,
      },
      {
        id: 'cagnotte', emoji: '🐷', title: 'Gift pot', summary: 'A shared gift, ideas and votes',
        body: <P>For whom, goal, suggested amount, how to pay. Everyone states their contribution then “I’ve paid”; the
          organiser ticks “Received”. Each person’s amount is only visible to the organiser. Gift ideas with votes. No money
          goes through EvLY. Remember to hide the event from the person being celebrated (“Hide from…”, “It’s a surprise”).</P>,
      },
      {
        id: 'album', emoji: '📸', title: 'Memory album', summary: 'All the party\'s photos, no account needed',
        body: <P>In an event's Info tab, the event's creator or a Circle organiser taps “Open the memory album”. Everyone then gets the link or scans the QR code on the poster (“Create the poster”: an A4 poster with the party's title and a large QR code, to download, print for the tables and the entrance, or show on screen) and adds their photos without an account or app: the first name is asked once, several photos go up at once. Everyone sees the album, gives hearts, opens photos full size and saves them: <strong>“Save the new photos”</strong> leaves out your own and those already saved on the device (marked with a green tick), the “Everyone · Robert · Me…” buttons show the photos of one or more people (tap to add a person, tap again to remove them), and “Choose photos” lets you tick the ones you want (as a ZIP on a computer). Each person can remove their own photos; the organisers can hide or remove any photo and create a new link. The album stays available for 7 days after the party (even once the event is deleted): participants are notified 3 days before it is erased. During those 7 days, the album also appears at the top of the Circle column and in “All my events” (“Memory albums” section), for those who took part. On the album page, the organisers can <strong>turn off downloading</strong> (guests can only look; a screenshot is still possible) or <strong>delete the album</strong>. <strong>Without an event</strong>: the page www.evly.ch/nouvel-album (also linked from the sign-in page) opens an album with just a name and a date, even without an account — 100 photos, deleted 3 days after the party; with a free account, 600 photos and 7 days, with the same link. <strong>"Make the party film"</strong> (from 3 photos) makes a short vertical clip from the most-liked photos (without the names of the people who took them), with the music of your choice or none, to save or share; it is made on the phone, nothing is sent.</P>,
      },
      {
        id: 'capsule', emoji: '⏳', title: 'Time capsule', summary: 'Memories to reopen in a year',
        body: <P>Turn it on in the event's features (Celebrate and give). The event's creator picks the opening date (in 1 year,
          or another date within the year). During the event and up to 7 days after it ends, everyone drops in a note, a photo or a voice message: nobody
          sees the others'. Everyone is notified when it is created and the day before deposits close; the capsule then seals itself (its creator can
          also "Seal now"). It shows in the Circle's column, under "Time capsules". On the day, the whole group is notified and opens it together, memory by memory,
          from the Circle (the capsule stays even once the event is deleted). It is erased 30 days after opening: save your favourite
          photos. "Shall we meet again?" suggests a new event.</P>,
      },
      {
        id: 'mystere', emoji: '🔍', title: 'Mystery event', summary: 'A secret destination, revealed bit by bit',
        body: <P>"Create › Start from a template › Mystery event". Guests only see the public title ("Saturday, we go out. Full stop."), the time and the
          meeting point; the real title and place stay secret. In the Mystery section, the event’s creator (and only them) prepares clues that reveal themselves at
          their time, with a notification, and picks accomplices who see everything. Guests bet on the destination. At the reveal (at the
          latest when the event starts), the real title and place appear for everyone, along with everyone's bets. "Reveal everything now"
          brings the moment forward, if it rains for example.</P>,
      },
      {
        id: 'pere-noel', emoji: '🎅', title: 'Secret Santa', summary: 'Random draw and anonymous gifts',
        body: <P>The event’s date is the day of the gift exchange. Everyone writes their wishes (or “no particular wish”), the
          organiser runs the draw. You only know the person you’re spoiling; two anonymous chats let you ask questions.
          Reveal from the day of the exchange.</P>,
      },
      {
        id: 'quiz', emoji: '🧠', title: 'Quiz', summary: 'Live questions, speed bonus',
        body: <P>Someone prepares multiple-choice questions (2 to 4 answers, optional photo) and hosts without playing. Once started, each question appears at the same time on every phone: the faster you answer, the more points you score (1,000 at most). When everyone has answered or time is up: the right answer and the leaderboard. The host moves on to the next question. <strong>Room screen</strong> option: a link to open on a TV or projector.</P>,
      },
      {
        id: 'killer', emoji: '🎯', title: 'Killer', summary: 'A target, an object, a place',
        body: <P>Each player secretly gets a target, an object and a place: get your target to hold the object in that place
          without raising suspicion. “I got my target”, the target confirms, and you take over their mission. The last one
          standing wins. Play with respect for everyone and safely.</P>,
      },
      {
        id: 'mot-piege', emoji: '🗣️', title: 'The trap word', summary: 'Get someone to say a secret word',
        body: <P>Everyone has to get their target to say a secret word without being caught. The target confirms, or unmasks
          the trapper. Points mode (live leaderboard, ends at the chosen time) or elimination.</P>,
      },
      {
        id: 'equipes', emoji: '🏆', title: 'Teams and tournament', summary: 'Balanced draw, league or knockout',
        body: <P>Team draw (2 to 8, balanced by level if you like), then a league or knockout. The organiser enters the scores
          and the standings work themselves out. In a league, choose how many times each team plays the others (1, 2 or 3 times: with 2 teams, a best-of-3 series); all matchdays are created at once, the current one shows first and played ones fold away. “Add a matchday” starts a rematch or settles a tie. People playing without the app are added by first name in the draw settings.</P>,
      },
      { id: 'points', emoji: '🎲', title: 'Score counter', summary: 'Board games: rounds, targets, evening standings',
        body: <P>One game per board game: type its name (Skyjo, Uno, Belote or 6 nimmt! set themselves up). Players: the participants, the teams from Teams, or first names added by hand for those without the app. Two ways to count: <strong>game in rounds</strong> (a table, the total adds up by itself) or <strong>quick counter</strong> (+ / −, or tap a score to add a lot of points at once). Highest or lowest score wins, and a target (or a limit) ends the game by itself. <strong>Only the scorekeeper</strong> (whoever creates the game) enters scores; they can hand scoring over. Everyone follows the standings live, also on the <strong>big screen</strong> on the TV. “Play again” restarts the game, and the <strong>evening standings</strong> give 3, 2 and 1 points to the top three of each finished game.</P>,
      },
    ],
  },
  {
    title: 'Staying informed',
    topics: [
      {
        id: 'notifications', emoji: '🔔', title: 'Notifications and the bell', summary: 'App, phone, email: your choice',
        body: <>
          <P>Menu ☰ → <strong>“Notifications”</strong>: notifications on your phone, emails, or both; weekly summary; PDF
            summary before your events are deleted.</P>
          <P>The <strong>bell</strong> 🔔 at the bottom of the Circle list gathers what you haven’t seen yet, invitations and
            requests to join. Automatic reminders: the day before an event, before a date poll ends, one hour before a
            shift.</P>
          <P>In the bell, each event says what happened (“3 new messages from @emma”, new answers…) and an orange button per
            section opens it directly. In the event, whatever changed since your last visit is <strong>outlined in orange</strong>
            with “New” (messages, members, votes, expenses, rides, photos, tasks, shifts); on your next visit, everything is back
            to normal.</P>
        </>,
      },
      {
        id: 'silence', emoji: '🔕', title: 'Mute', summary: 'Mute an event or a whole Circle',
        body: <P>Tap the bell on an event’s card (next to your reply) or at the top of a Circle’s event list: no more
          notifications or emails for that event or Circle. The orange dots stay. Still coming through: mentions, shift
          reminders, a spot freed on the waiting list and the opening of an assembly vote.</P>,
      },
    ],
  },
  {
    title: 'Rules and organisation',
    topics: [
      {
        id: 'roles', emoji: '👑', title: 'Roles and decisions', summary: 'Creator, organisers, majority votes',
        body: <L items={[
          <><strong>Circle creator</strong>: manages the Circle and appoints <strong>organisers</strong> (member list).</>,
          <><strong>Organisers</strong>: manage the Circle with them (settings, requests, reserved events) but don’t edit
            other people’s events or delete the Circle.</>,
          <><strong>Event creator</strong>: edits their event and its settings.</>,
          <>An event’s creator and the organisers can <strong>remove someone from an event</strong> (Members section); the creator
            and organisers can <strong>remove someone from the Circle</strong> (Members window).</>,
          <>By default, the <strong>organisers</strong> admit new members and only the <strong>creator</strong> deletes a Circle or event; a majority vote can be chosen instead.</>,
        ]} />,
      },
      {
        id: 'parametres', emoji: '⚙️', title: 'Advanced settings', summary: 'For associations, clubs, companies',
        body: <L items={[
          <>Circle: admission (vote, organisers, open), creating events and polls (everyone or organisers), deletion (vote or
            creator only).</>,
          <>Event: event features, who changes the dates and place, who changes the important information, deletion.</>,
          <>Visible to everyone (settings icon); a history keeps the Circle’s changes.</>,
        ]} />,
      },
    ],
  },
  {
    title: 'Organisations (associations)',
    topics: [
      {
        id: 'org-creer', emoji: '🏛️', title: 'Create an Organisation', summary: 'Bring together all of an association’s groups',
        body: <><P>For associations with several levels (scouts, clubs, choirs…). An Organisation brings several Circles together, with roles and rights. If you aren’t part of an Organisation, nothing changes for you.</P>
          <P>Creating one requires authorisation: write to info@evly.ch. Then <strong>“+ Create” › “Create an Organisation”</strong>: the name, a template (Youth, Sports club, Choir, Association with a committee or Blank), then roles, units and teams, all editable. EvLY creates all the Circles at once.</P>
          <P>To bring members in, give each one their <strong>team’s code</strong>, shown under the block’s gear icon. Coordinators approve requests, and the person receives the role set for that team.</P></>,
      },
      {
        id: 'org-cercles', emoji: '🧩', title: 'Units, teams and automatic groups', summary: 'How the Circles are organised',
        body: <><L items={[<><strong>Units</strong>: the leadership’s working groups (treasury, equipment…).</>, <><strong>Teams</strong>: the groups of members, with their role on joining (parent, young person, player…).</>, <><strong>Automatic groups</strong>: normal Circles whose list EvLY keeps. Someone appointed coordinator joins automatically, and leaves when they no longer have that role.</>]} />
          <P>In “My Circles”, an Organisation’s Circles are gathered in an <strong>expandable block</strong>. The “Always keep the same order” option (gear icon, Circles tab) keeps them in the chosen order for everyone; administrators change it with the ↑ ↓ arrows.</P></>,
      },
      {
        id: 'org-roles', emoji: '🔑', title: 'Roles and rights', summary: 'Who can create, write, invite',
        body: <><P>Under the gear icon, the <strong>Rights</strong> tab shows what each role can do: create an event or poll, write in an event’s chat, add files, manage the Schedule, invite outside people, see amounts, send an announcement, manage members, join all Circles. Only the Organisation’s administrators see it. New roles are added at the bottom of the Rights tab.</P>
          <P>A role depends on the Circle: you can be a team leader in Blue and a parent in Green. To appoint a team leader or give another role: gear icon, <strong>People</strong> tab, tap the person and choose their role next to the Circle. They must first have joined one of the Organisation’s Circles with its code. You can also choose the role when accepting their request. The same tab is for adding them to a team, removing them and choosing the leadership. Coordinators and the leadership also see members’ last names.</P>
          <P><strong>Leadership</strong>: the “Join” button lets you enter any Circle without a code. You arrive muted, appear as a member and don’t vote in that Circle’s Assemblies.</P>
          <P><strong>Discussion</strong>: in each Circle’s settings, tick the roles that can write. Coordinators and the leadership can always write.</P></>,
      },
      {
        id: 'org-admins', emoji: '🛡️', title: 'Admins, leadership and leaving', summary: 'Who manages, and how to leave',
        body: <><P><strong>Admins</strong> manage roles, rights and the leadership (gear › <strong>People</strong> tab). An admin can appoint another one alone, and the others are notified. <strong>Removing</strong> one takes a majority of the other admins, with at least 2 votes; admins appointed less than 7 days ago don’t vote, and the person concerned is notified. Without a majority, the request expires after 14 days. The history keeps track of every change. If you’re stuck, write to info@evly.ch.</P>
          <P><strong>Leadership</strong>: an admin adds or removes people. The leadership group is an <strong>automatic group</strong>: you can’t leave it directly, you’d be added back right away. To leave it: gear › <strong>My place in the Organisation</strong> › “Leave the leadership”.</P>
          <P><strong>Leaving</strong>: “Leave the Organisation” (⋯ menu of one of its Circles, or My place in the Organisation) takes you out of all its Circles. An admin can also remove someone from the Organisation in the People tab, but never another admin without a vote. The last admin must appoint someone else first.</P></>,
      },
      {
        id: 'org-pourqui', emoji: '🎯', title: '“Who is it for?”', summary: 'An event or poll for several groups',
        body: <><P>When creating an event or date poll, authorised people see the <strong>“Who is it for?”</strong> line: the whole Organisation, or certain teams, units and groups. You can also target roles in the teams, for example “Orange + Team leader”: parents then see nothing. EvLY shows how many people are concerned.</P>
          <P>Someone in several chosen Circles sees the event once and votes once. Someone who arrives later, or changes role, sees what concerns them. With several Circles, the participant list is reserved for the organisation by default (can be changed in Rules).</P>
          <P>The leadership can target all Circles; a coordinator, their own teams.</P></>,
      },
      {
        id: 'org-annonce', emoji: '📣', title: 'Announcements', summary: 'One message in several Discussions',
        body: <><P>The block’s <strong>megaphone</strong> sends the same message to the Discussion of each chosen Circle, even where members can only read. It appears framed, with the Organisation’s name.</P>
          <P>Everyone gets just one notification, and mute settings are respected. Like any Discussion message, the announcement disappears after 3 months: for lasting information, use an event instead. A switched-off Discussion doesn’t receive it, and you see which one. Roles can’t be chosen, because the whole Circle reads the Discussion.</P>
          <P>The same window lists your recent announcements so you can edit or delete them everywhere.</P></>,
      },
      {
        id: 'org-cockpit', emoji: '🧭', title: 'Organisation cockpit', summary: 'Everything at a glance (leadership)',
        body: <><P><strong>“Cockpit”</strong> button in the Organisation block, for the leadership and administration. <strong>To do</strong>: join requests, teams without a coordinator, people without a role, polls ending, upcoming events where half haven’t answered. <strong>Agenda</strong> for the next 14 days: answers, spots, waiting list, shifts to fill, assemblies.</P>
          <P><strong>Teams</strong>: members, upcoming events, answer rate and a dot (green active, orange keep an eye on, red quiet). Then recent announcements, and overdue tasks. Tapping a line opens the event or the Circle.</P>
          <P>Only events you can already see, and figures per team: no individual tracking. A <strong>summary every Monday by email</strong> sums it up; untick it at the bottom of the cockpit.</P></>,
      },
    ],
  },
  {
    title: 'Keeping a record',
    topics: [
      {
        id: 'trace', emoji: '📸', title: 'Story, calendar, summary', summary: 'Memories and documents to keep',
        body: <L items={[
          <><strong>Story</strong>: a keepsake image (title, date, place, who came) with the photo of your choice.</>,
          <><strong>Calendar</strong>: add the event to your calendar (.ics file).</>,
          <><strong>Summary</strong> (Event creator and organisers): a PDF with info, participants, waiting list, schedule, expenses, votes, results of the assembly and of finished games, gift pot (not the chat).</>,
          <><strong>Change history</strong>: event menu.</>,
        ]} />,
      },
      {
        id: 'suppression', emoji: '⏳', title: 'Automatic deletion', summary: 'An event disappears 24 hours after it ends',
        body: <P>On its end date, an event becomes <strong>“Ended”</strong>: it stays visible <strong>for 24 hours, read-only</strong>, then it is
          deleted with all its content (it’s intentional, EvLY stays light). During those 24 hours: download the photos, the summary or the
          minutes; people who answered “I’m in” are notified 4 hours before deletion. Running longer? Push back the end date in “Edit”.
          The time left shows on the event page (⏳).</P>,
      },
    ],
  },
  {
    title: 'Your account',
    topics: [
      {
        id: 'hors-ligne', emoji: '📵', title: 'Without a network', summary: 'Your event stays readable in a chalet or a car park',
        body: <>
          <P>EvLY keeps on your phone the latest version of what you viewed: your Circles, your events, their info, the latest chat messages,
            your tasks, the schedule, the rides. Without a network you still find them, with a “No connection” banner saying how recent
            the info is.</P>
          <P>For your <strong>events in the next 3 days</strong> (“I’m in” or “Maybe”), everything is saved in advance, even if you haven’t
            opened them: address, time, important info (door code…), your ride, your shifts and tasks, the poster.</P>
          <P>Without a network nothing can be changed or sent: do it when the network is back, EvLY updates by itself. These copies are
            deleted when you log out.</P>
        </>,
      },
      {
        id: 'photos', emoji: '🖼️', title: 'Profile and Circle photos', summary: 'Your face, and your group’s',
        body: <>
          <P><strong>Profile photo</strong>: menu ☰ → <strong>My profile</strong> → “Add a photo”. Drag it to frame it, pinch to
            zoom. It replaces your initials everywhere: chat, members, votes… Only people you share a Circle or an event with can see
            it.</P>
          <P><strong>Circle photo</strong>: the Circle’s creator and organizers add it in the Circle settings (⚙︎). It appears as a
            banner at the top of the Circle’s card and above its list of events.</P>
          <P>Tap someone’s avatar to see their photo in large. An offensive photo? <strong>Report photo</strong>{' '}
            (on their card, or in the Circle settings): the EvLY team checks it and can remove it. Photos are stored in
            Switzerland, without their GPS location.</P>
        </>,
      },
      {
        id: 'compte', emoji: '👤', title: 'Account, apps and suggestions', summary: 'Profile, apps, suggest an idea',
        body: <>
          <P>Menu ☰ at the bottom left: <strong>My profile</strong> (first name, last name, email), password,
            notifications, <strong>Suggest an improvement</strong> (and follow the reply), delete your account. Other members
            see your first name and username, never your last name (except in the minutes of an assembly).</P>
          <P><strong>Language</strong>: EvLY is available in French, German, Italian and English. Change it in{' '}
            <strong>My profile</strong>; emails and notifications follow your language.</P>
          <P><strong>Lost your phone?</strong> On another device, open <strong>My profile</strong> →{' '}
            “Sign out of all devices”: all your other sessions close and stop receiving notifications. Changing your password
            (or “Forgot password”) signs them out too. Otherwise a session stays open for 30 days after you last use it.</P>
          <P>EvLY is also available as an <strong>iPhone and Android app</strong>, with notifications on your phone.
            Everything updates live; a banner offers to reload when a new version is online.</P>
        </>,
      },
      {
        id: 'limites', emoji: '📏', title: 'Limits to know', summary: 'Files, duration, Circles, username',
        body: <L items={[
          'Files: 10 MB per file, 200 MB per event.',
          'An event lasts 3 weeks at most.',
          '20 Circles created at most per person.',
          'Username: unaccented letters, numbers and _ (2 to 24 characters), not case-sensitive.',
        ]} />,
      },
    ],
  },
];

const summary: GuideText['summary'] = [
  { emoji: '👥', text: <>A <strong>Circle</strong> for each group, an <strong>event</strong> for each event, a chat per event.</> },
  { emoji: '✋', text: <>Everyone replies <strong>in / maybe / can’t make it</strong>; waiting list when it’s full.</> },
  { emoji: '🗳️', text: <>Decide together: <strong>dates</strong>, polls, <strong>Match</strong>, the <strong>Whose turn?</strong> wheel.</> },
  { emoji: '🚗', text: <>Get organised: <strong>rides</strong>, <strong>who brings what</strong>, <strong>expenses</strong>, <strong>schedule</strong>.</> },
  { emoji: '🏛️', text: <>Associations hold their <strong>assembly</strong>: votes, proxies, minutes.</> },
  { emoji: '🎉', text: <>Have fun: <strong>quiz</strong>, <strong>gift pot</strong>, <strong>Secret Santa</strong>, <strong>Killer</strong>, <strong>trap word</strong>, <strong>tournament</strong>.</> },
  { emoji: '⏳', text: <>An event <strong>disappears 24 hours after it ends</strong> (read-only in between): keep photos, summary or minutes.</> },
];

const en: GuideText = {
  title: 'User guide',
  subtitle: 'The essentials first, then each feature in detail',
  briefTitle: 'EvLY at a glance',
  tocTitle: 'Contents',
  close: 'Close',
  summary,
  groups,
};
export default en;
