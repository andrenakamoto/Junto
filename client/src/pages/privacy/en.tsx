import { ProcessorTable, Section, type Processor, type PrivacyText } from './parts';

// Privacy policy in English (translation; the French version prevails)
const processors: Processor[] = [
  { name: 'Infomaniak', role: "hosting of the server, the database (accounts, messages, events), the evly.ch website, photos, voice messages and files; sending emails; backups (Swiss Backup)", where: "Switzerland", safeguard: "no transfer abroad" },
  { name: 'Opentransportdata.swiss (OJP)', role: "public transport timetables (Rides section): only the chosen stops or addresses (coordinates) and the requested time are sent, from our server, without your identity", where: "Switzerland (official public transport platform, SBB on behalf of the FOT)", safeguard: "no personal data transmitted" },
  { name: 'OpenAgenda', role: "public agendas under an open licence (Discover section, for example the City of Geneva’s agenda): our server reads the events without sending anything about you", where: "France", safeguard: "no personal data transmitted" },
  { name: 'DATAtourisme', role: "festivals and events across mainland France, under the Licence Ouverte (Discover section): our server reads the events without sending anything about you", where: "France", safeguard: "no personal data transmitted" },
  { name: 'OpenStreetMap (Overpass)', role: "outing ideas (Discover section): our server reads public places without sending anything about you", where: "Germany", safeguard: "no personal data transmitted" },
  { name: 'swisstopo (Federal Office of Topography)', role: "background of the Discover map, only if you open the map: your device downloads the map images directly from swisstopo, which sees your IP address and the area shown (nothing else, no account)", where: "Switzerland", safeguard: "no transfer abroad" },
  { name: 'IGN (French national mapping agency)', role: "background of the Discover map when the map shows France, only if you open the map: your device downloads the map images directly from IGN (Géoplateforme), which sees your IP address and the area shown (nothing else, no account)", where: "France", safeguard: "country recognised as adequate by Switzerland" },
  { name: 'Switzerland Tourism (MySwitzerland.com)', role: "attractions and routes (Discover section), CC BY-SA licence: our server reads the places without sending anything about you", where: "Switzerland", safeguard: "no personal data transmitted" },
  { name: 'Google', role: 'sign-in with a Google account (if you choose it; on the website, Google’s service is only loaded when you tap “Continue with Google”) and delivery of app notifications (Firebase Cloud Messaging)', where: 'United States', safeguard: 'certified under the Swiss-U.S. Data Privacy Framework' },
  { name: 'Apple', role: 'sign-in with an Apple account in the iPhone app (if you choose it) and delivery of iPhone app notifications (Apple Push Notification service)', where: 'United States', safeguard: 'certified under the Swiss-U.S. Data Privacy Framework' },
];

const en: PrivacyText = {
  title: 'Privacy policy',
  version: 'Version of 7 December 2026',
  translationNote: 'Translation provided for information: the French version prevails.',
  body: <>
    <p className="mt-3">
      This page explains what data EvLY processes, why, who it is shared with and what your rights are, in line with
      the Swiss Federal Act on Data Protection (FADP).
    </p>

    <Section title="1. Who is responsible for your data">
      <p>André Martins, publisher of EvLY, Geneva (Switzerland) (see the <a href="/mentions-legales" className="underline">legal notice</a>). For any question or request about your data: <strong>info@evly.ch</strong>.</p>
    </Section>

    <Section title="2. The data processed">
      <ul className="list-disc pl-5 space-y-1.5">
        <li><strong>Your account</strong>: username, first name, last name (optional), email address, language chosen for
          the app, password (stored only in encrypted form, never readable), your Google ID if you sign in with Google
          and, during a change of address, the new address awaiting confirmation (24 hours at most).</li>
        <li><strong>Replying to an invitation without an account</strong>: your first name and your reply (coming /
          maybe / not coming), plus an identifier kept in your browser to find your reply again. Erased at the end of the
          Event, or immediately with “Withdraw my reply”. If you later create an account or log in, your reply is linked
          to it.</li>
        <li><strong>Outing organised without an account</strong> (“Organise an outing”): your first name, your outing
          (title, date, place) and an identifier kept in your browser to follow the replies. Erased with the outing, the
          day after its date. If you later create an account or log in, your outings are linked to it.</li>
        <li><strong>Invitations to a Circle</strong>: if a member invites you with your username or email, the invitation
          (who invites you, to which Circle) is kept until you accept or decline it.</li>
        <li><strong>Reports and hidden people</strong>: if you report a message, an encrypted copy of the message, your
          reason if any and your username are sent to the EvLY administrator; the copy is erased as soon as the report is
          handled. The person reported does not know who reported them. The list of people you hide is only visible to
          you.</li>
        <li><strong>Suggestions</strong> (“Suggest an improvement”): your message, its type (idea, problem, other), the
          device and app version used, and any reply from the team. Read only by the EvLY administrator, who also
          receives them by email; deleted with your account.</li>
        <li><strong>Profile photo and Circle photo</strong> (optional): the photo you add to your profile, or to a Circle you
          manage. EvLY crops it and removes all its metadata (including the GPS location) before storing it. A replaced or
          removed photo is deleted; your profile photo is also deleted with your account, a Circle's photo with the Circle. If
          someone reports a photo, the EvLY administrator sees it with the reason given, if any, and can remove it.</li>
        <li><strong>Circle discussions</strong> (if the Circle has turned them on): your messages, photos and reactions, visible to the
          Circle's members. They are encrypted in the database like event messages and <strong>automatically deleted after 7 days</strong>,
          photos included. In an <strong>Organisation</strong>’s Circles, messages are kept for <strong>3 months</strong> and photos for <strong>1 month</strong>.</li>
        <li><strong>Organisations</strong> (associations with several levels): the Circles you belong to in the Organisation and your role in each. The Organisation’s administrators and leadership see members and their roles, and someone in the leadership can join any Circle; they then appear among its members and can read its Discussion. Your role determines what you can do and what you receive. The leadership and administration also have a <strong>cockpit</strong>: the events they can already see, join requests and <strong>figures per team</strong> (members, answers, activity), with no individual tracking; they can receive a summary of it by email every Monday. This information is deleted when you leave the Circle, or with your account. Admin appointments and removals, as well as departures and removals from the Organisation, are recorded in a <strong>history</strong> visible to the admins (who, when), kept as long as the Organisation exists.</li>
        <li><strong>“I’m free”</strong> (if the Circle has turned it on): the time you choose (now or tonight), the activity tags and the
          optional short note, visible to members of the Circles where you say you’re free. No location is stored. This information is
          <strong>automatically deleted</strong> at the end of the chosen time (3 hours, or 4 am for “tonight”).</li>
        <li><strong>Discover</strong>: browsing events and outing ideas creates no data about you (no account needed, no tracking); the
          place you choose (town or village) and the radius are kept on your device. If you choose “<strong>Near me</strong>”, your approximate location (rounded to about 1 km) is sent to our server only to find outings nearby: it is neither stored nor kept on your device. The map's “Show my location” button uses your exact location only to place the blue dot on your screen: it is never sent. Localities come from the official swisstopo directory and, for France, from the official list of communes (geo.api.gouv.fr), both kept on our server. Listings come from public agendas, OpenStreetMap or the EvLY team; our server fetches
          them without sending anything about you. If you <strong>report a mistake</strong>, your message is emailed to the EvLY
          administrator. If you ask to be notified about <strong>“Post a public event”</strong>, your name, email and optional details
          (venue, town, message) are kept to contact you when it opens, then deleted at the latest two years later, or with your account.</li>
        <li><strong>What you publish</strong>: messages and reactions, replies to events (yes / maybe / no), votes, event
          information, photos, voice messages and files, car-sharing rides, participation in games (Secret Santa,
          Killer, trap word, teams and scores, quiz answers and points) and in a gift pot (amount, payment reported), expenses and
          repayments.</li>
        <li><strong>Assemblies</strong> (a feature to turn on in an event): your attendance (in person or remote), the proxy
          you give or receive, and your votes. With a <strong>secret ballot</strong>, EvLY records separately that you
          voted and the ballot itself, with no link between them: nobody, neither the organiser nor the EvLY
          administrator, can find out how you voted. With a show of hands, your vote appears in the results and the
          minutes. The <strong>minutes</strong> (PDF) show the <strong>first and last names</strong> of those present,
          people represented and candidates; they are downloaded by the organiser or the secretary and emailed to the
          Event’s creator when the assembly closes.</li>
        <li><strong>Equipment</strong> (a Circle’s or an Organisation’s inventory, a feature turned on in an event): the items and where they are stored; for each booking, who took the equipment and when, and its condition on return (with a note). Kept with the inventory, even after the event ends, to know who still has it; your name is removed if you delete your account.</li>
        <li><strong>Suppliers</strong> (a feature turned on in an event): the contact details of suppliers added by the team (name, contact person, phone, email, website, address, notes) are kept in the Circle's supplier book for as long as the Circle exists, or until an organiser deletes them from the book. What belongs to a single event (status, amounts, notes, encrypted comments, documents such as quotes and contracts) is deleted with the event; only a history line (event name, date, final status and total) stays in the book. Amounts and documents are only visible to the organisers, unless an organiser chooses to show them to all of the event’s participants.</li>
        <li><strong>Technical data</strong>: your online status in your Circles, your login session (kept in your browser or app, valid for 30 days after you last use it; “Sign out of all devices”, in My profile, closes all the others), the date you last used EvLY (to the hour, to count active members), the date you viewed each tab of a
          Event (to flag what’s new, erased with the event) and the IP address recorded in the server logs for
          security.</li>
        <li><strong>Android and iPhone app notifications</strong>: if you allow them, your phone’s notification
          identifier, erased when you log out. A notification only says who wrote and in which event, Circle or poll —
          never the content of a message. You can turn them off at any time in your phone’s settings.</li>
        <li><strong>Viewing without a network</strong>: so that you can see your Circles and events without a connection, the latest version of what you viewed (lists, event pages, latest chat messages, tasks, schedule, rides…) and the poster of your events in the next few days are kept on your device, in the app’s or browser’s private storage. Nothing is sent anywhere else. These copies are deleted when you log out, when you delete your account, and after 21 days at the latest.</li>
      </ul>
      <p>We do not collect date of birth, location or address book.</p>
    </Section>

    <Section title="3. Why we use it">
      <p>
        Only to make EvLY work: letting you organise events with your Circles, sending you useful emails (account
        confirmation, new events, reminders, mentions, a weekly summary you can turn off), and protecting the service
        against abuse.
        <strong> No advertising, no selling of data, no profiling.</strong>
      </p>
    </Section>

    <Section title="4. Who sees what">
      <ul className="list-disc pl-5 space-y-1.5">
        <li>Other members see your <strong>username</strong> and <strong>first name</strong>. Your <strong>last name</strong> is visible to you and to the EvLY administrator (for support); members of your Circles also see it if you chose this in “My profile”, and in an <strong>Organisation</strong> its coordinators and leadership see it to manage members. It is never shown to outside guests or in Discover.</li>
        <li>Members of a Circle see its events and members; the content of an event (chat, photos, expenses…) is reserved
          for the people who have joined it.</li>
        <li>Someone invited to a single event only sees that event, nothing of the Circle.</li>
        <li>Anyone with an event’s <strong>invitation link</strong> sees its title, date, place, description and number of
          participants; participants’ first names only after replying. The link preview in messaging apps (WhatsApp…)
          only shows the title, date, number of participants and the organiser’s first name. The event’s creator can renew
          the link at any time; the old one then stops working.</li>
        <li>A Surprise event is invisible to the people it is hidden from.</li>
        <li>Photos, voice messages and files are only accessible from EvLY, through temporary links reserved for
          members.</li>
        <li>Your <strong>profile photo</strong> is visible to the people you share a Circle or an event with, and a Circle's
          photo to its members. To load quickly, these two photos have a fixed, long address that cannot be guessed and is
          only given to those people.</li>
        <li>Messages (Event and poll chats) are <strong>encrypted in the database</strong>, with a key kept separately: a
          copy of the database does not make them readable. Mention emails only say who mentioned you and in which event,
          without the content of the message.</li>
        <li>They are, however, <strong>not end-to-end encrypted</strong>: EvLY’s technical administrator can access them,
          only when necessary for the service to work or stay secure.</li>
      </ul>
    </Section>

    <Section title="5. Our providers and transfers abroad">
      <p>EvLY relies on the following providers, who process data on our behalf:</p>
      <ProcessorTable rows={processors} head={['Provider', 'Role', 'Country', 'Safeguard']} />
      <p>
        Your data (account, messages, events, photos, files) is hosted in Switzerland by Infomaniak and does not leave Switzerland for storage. Only the services listed in the United States are still involved: Google and Apple to deliver notifications to phones (without the content of messages) and Google and Apple for sign-in with their account (if you choose it). Fonts are served from our own servers: opening the website does not send your IP address to Google. The United States does not generally offer a level of protection equivalent to Switzerland: these transfers are safeguarded either by the provider’s certification under the Swiss-U.S. Data Privacy Framework, recognised by the Federal Council since 15 September 2024, or by the standard contractual clauses, adapted to Swiss law, of its data processing agreement.
      </p>
    </Section>

    <Section title="6. How long we keep it">
      <ul className="list-disc pl-5 space-y-1.5">
        <li><strong>Events</strong>: deleted automatically 24 hours after their end date (3 weeks at most after they start), with all
          their content — messages, voice messages, photos, files, rides, expenses. If expenses were recorded, members
          receive a summary by email just before. The event’s creator and the Circle’s organisers can keep a{' '}
          <strong>PDF summary</strong> (info, participants with first name and username, waiting list, schedule, expenses and
          repayments, votes, results of the assembly and of finished games, Secret Santa after the reveal, gift pot with
          each person’s contribution; never the chat): by
          downloading it, or by email just before deletion if they turned on that option. The minutes of an assembly are
          emailed to the event’s creator when it closes: it is then up to the association to keep them.</li>
        <li><strong>Date polls</strong>: deleted as soon as they become an event (their chat carries over to the event),
          otherwise automatically the day after the last suggested date, and at the latest 30 days after they were
          created, with their votes and chat.</li>
        <li><strong>Memory albums</strong>: anyone with an album's link or QR code can view its photos, add some and download them, without an account. For each photo we keep the first name given, a random device identifier (stored in the browser, so people can remove their own photos and hearts can be counted) and, if the person was logged in, their account. Photos are remade by the server without their metadata (GPS position included). The album is deleted automatically 7 days after the party, even if the event is deleted earlier. Whoever added a photo can remove it at any time; the organisers (the event's creator, the Circle's organisers) can hide or remove any photo. Someone who appears in a photo and doesn't want to can ask the organisers or info@evly.ch to remove it.</li>
        <li><strong>Album without an event</strong> (www.evly.ch/nouvel-album): to open an album without an account, we store the album's name, the date of the party, your first name and, if you give it, your email address. The email is only used to send you the album link and a reminder the day before it is deleted; it is deleted with the album. Such an album without an account is limited to 100 photos and deleted 3 days after the party; if you then create an account, it moves to your account (600 photos, deleted 7 days after the party). To prevent abuse, a device can only have one album without an account at a time, and a single internet connection can create at most 3 per day (in-memory counter, address not stored).</li>
        <li><strong>Party film</strong>: the short film made from an album's photos (music included) is created entirely on your phone or in your browser. It is neither sent to nor kept by EvLY; you choose whether to save or share it.</li>
        <li><strong>Time capsules</strong> (a feature to turn on in an event): the notes, photos and voice messages dropped in are kept until the opening date chosen by the event's creator (at most one year after the event), even after the event is deleted, then erased automatically 30 days after opening. Texts are encrypted, photos are remade without their metadata (GPS position included). Before opening, everyone sees only their own items and can remove them until the capsule is sealed; deleting your account erases your items.</li>
        <li><strong>Suppliers</strong>: the Circle's supplier book is kept while the Circle exists (or until deleted from the book); an event's tracking, amounts and documents are deleted with the event.</li>
        <li><strong>Account</strong>: kept until you delete it.</li>
        <li><strong>Server logs</strong>: 7 days, then erased automatically.</li>
        <li><strong>Backups</strong>: a copy of the database is made every night and kept 14 days on the server and 30 days on Swiss Backup (Infomaniak, Switzerland), together with a copy of photos and files. They are used only to restore EvLY after an outage; a deleted event may remain in them for up to 30 days.</li>
        <li><strong>Visits to the presentation page and the brochure, number of messages sent</strong>: daily totals only,
          containing no personal data.</li>
      </ul>
    </Section>

    <Section title="7. Your rights">
      <ul className="list-disc pl-5 space-y-1.5">
        <li><strong>Access</strong>: get a copy of your data by writing to info@evly.ch — reply within 30 days.</li>
        <li><strong>Correction</strong>: change your first and last name in “My profile”.</li>
        <li><strong>Deletion</strong>: delete your account at any time from “My profile” (“Delete my account”). Your personal
          data is then erased; the Circles and events you created are handed over to other members, and the photos you
          shared there remain visible to them until the end of the event.</li>
        <li><strong>Notifications</strong>: choose in “Notifications” whether to receive them by push, email or both, and
          turn off the weekly summary.</li>
        <li><strong>Complaint</strong>: you can contact the Federal Data Protection and Information Commissioner (FDPIC,
          edoeb.admin.ch).</li>
      </ul>
    </Section>

    <Section title="8. Security">
      <p>
        Encrypted connection (HTTPS), encrypted passwords, access to photos reserved for members, limits on login
        attempts. If a data breach poses a high risk to you, we will inform the FDPIC and the people concerned.
      </p>
    </Section>

    <Section title="9. Cookies and browser storage">
      <p>
        EvLY uses no advertising or audience-measurement cookies. Your browser only keeps your login session and a few
        preferences (for example the language). If you sign in with Google, Google may set its own cookies.
      </p>
      <p className="mt-2">
        The presentation page (evly.ch/decouvrir.html) and the PDF brochures (evly.ch/brochure and evly.ch/brochure-pro) count their visits
        anonymously: only a daily total is recorded, with no cookie, no IP address and no identifier. On the presentation
        page, people already logged in to EvLY are not counted. Likewise, a few sign-up steps (clicking “Create my
        account” or “Organise an outing”, outing created or shared, registration, email confirmation, first event) are
        counted as daily totals, without knowing who took them.
        If you arrive through a campaign link (for example evly.ch/pere-noel?src=instagram), the name of the source (Instagram,
        poster…) is kept for 30 days on your device only, and if you create an account, one sign-up is added to that source’s
        total, still without knowing who you are.
      </p>
    </Section>

    <Section title="10. Minimum age">
      <p>EvLY is for people aged 16 and over.</p>
    </Section>

    <Section title="11. Changes">
      <p>
        This policy may change; the version date above shows the latest update. If there is an important change, you
        will be informed in the app.
      </p>
    </Section>
  </>,
};
export default en;
