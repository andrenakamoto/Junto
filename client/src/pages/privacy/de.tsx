import { ProcessorTable, Section, type Processor, type PrivacyText } from './parts';

// Datenschutzerklärung auf Deutsch (Übersetzung; massgebend ist die französische Fassung)
const processors: Processor[] = [
  { name: 'Infomaniak', role: "Hosting des Servers, der Datenbank (Konten, Nachrichten, Events), der Website evly.ch, der Fotos, Sprachnachrichten und Dateien; Versand der E-Mails; Sicherungskopien (Swiss Backup)", where: "Schweiz", safeguard: "keine Übermittlung ins Ausland" },
  { name: 'Opentransportdata.swiss (OJP)', role: "Fahrpläne des öffentlichen Verkehrs (Bereich Fahrten): Es werden nur die gewählten Haltestellen oder Adressen (Koordinaten) und die gesuchte Zeit von unserem Server gesendet, ohne deine Identität", where: "Schweiz (offizielle Plattform des öffentlichen Verkehrs, SBB im Auftrag des BAV)", safeguard: "keine Personendaten übermittelt" },
  { name: 'OpenAgenda', role: "öffentliche Agenden unter offener Lizenz (Bereich Entdecken, zum Beispiel die Agenda der Stadt Genf): Unser Server liest die Events, ohne etwas über dich zu übermitteln", where: "Frankreich", safeguard: "keine Personendaten übermittelt" },
  { name: 'DATAtourisme', role: "Feste und Veranstaltungen in ganz Frankreich (Festland), unter Licence Ouverte (Bereich Entdecken): Unser Server liest die Events, ohne etwas über dich zu übermitteln", where: "Frankreich", safeguard: "keine Personendaten übermittelt" },
  { name: 'OpenStreetMap (Overpass)', role: "Ausflugsideen (Bereich Entdecken): Unser Server liest öffentliche Orte, ohne etwas über dich zu übermitteln", where: "Deutschland", safeguard: "keine Personendaten übermittelt" },
  { name: 'swisstopo (Bundesamt für Landestopografie)', role: "Hintergrund der Karte in Entdecken, nur wenn du die Karte öffnest: Dein Gerät lädt die Kartenbilder direkt bei swisstopo, das deine IP-Adresse und den angezeigten Ausschnitt sieht (sonst nichts, kein Konto)", where: "Schweiz", safeguard: "keine Übermittlung ins Ausland" },
  { name: 'IGN (Institut national de l’information géographique et forestière)', role: "Hintergrund der Karte in Entdecken, wenn die Karte Frankreich zeigt, nur wenn du die Karte öffnest: Dein Gerät lädt die Kartenbilder direkt beim IGN (Géoplateforme), das deine IP-Adresse und den angezeigten Ausschnitt sieht (sonst nichts, kein Konto)", where: "Frankreich", safeguard: "von der Schweiz als angemessen anerkanntes Land" },
  { name: 'Schweiz Tourismus (MySwitzerland.com)', role: "Sehenswürdigkeiten und Routen (Bereich Entdecken), Lizenz CC BY-SA: Unser Server liest die Orte, ohne etwas über dich zu übermitteln", where: "Schweiz", safeguard: "keine Personendaten übermittelt" },
  { name: 'Google', role: 'Anmeldung mit einem Google-Konto (wenn du sie wählst; auf der Website wird der Dienst von Google erst geladen, wenn du auf «Weiter mit Google» tippst) und Zustellung der Benachrichtigungen der Apps (Firebase Cloud Messaging)', where: 'USA', safeguard: 'zertifiziert nach Swiss-U.S. Data Privacy Framework' },
  { name: 'Apple', role: 'Anmeldung mit einem Apple-Konto in der iPhone-App (wenn du sie wählst) und Zustellung der Benachrichtigungen der iPhone-App (Apple Push Notification Service)', where: 'USA', safeguard: 'zertifiziert nach Swiss-U.S. Data Privacy Framework' },
];

const de: PrivacyText = {
  title: 'Datenschutzerklärung',
  version: 'Fassung vom 7. Dezember 2026',
  translationNote: 'Übersetzung zur Information: Massgebend ist die französische Fassung.',
  body: <>
    <p className="mt-3">
      Diese Seite erklärt, welche Daten EvLY bearbeitet, warum, mit wem sie geteilt werden und welche Rechte du
      hast, gemäss dem Bundesgesetz über den Datenschutz (DSG).
    </p>

    <Section title="1. Wer für deine Daten verantwortlich ist">
      <p>André Martins, Herausgeber von EvLY, Genf (Schweiz) (siehe <a href="/mentions-legales" className="underline">Impressum</a>). Für alle Fragen oder Anliegen zu deinen Daten: <strong>info@evly.ch</strong>.</p>
    </Section>

    <Section title="2. Bearbeitete Daten">
      <ul className="list-disc pl-5 space-y-1.5">
        <li><strong>Dein Konto</strong>: Pseudonym, Vorname, Nachname (freiwillig), E-Mail-Adresse, gewählte Sprache
          der App, Passwort (nur verschlüsselt gespeichert, nie lesbar), deine Google-Kennung, wenn du dich mit Google
          anmeldest, und während einer Adressänderung die neue, noch zu bestätigende Adresse (höchstens 24 Stunden).</li>
        <li><strong>Antwort auf eine Einladung ohne Konto</strong>: dein Vorname und deine Antwort (ich komme /
          vielleicht / ich passe) sowie eine Kennung, die in deinem Browser gespeichert wird, um deine Antwort
          wiederzufinden. Gelöscht am Ende des Events oder sofort mit «Meine Antwort zurückziehen». Erstellst du danach
          ein Konto oder meldest dich an, wird deine Antwort damit verknüpft.</li>
        <li><strong>Ohne Konto organisierter Ausflug</strong> («Einen Ausflug organisieren»): dein Vorname, dein Ausflug
          (Titel, Datum, Ort) und eine im Browser gespeicherte Kennung, um die Antworten zu verfolgen. Gelöscht mit dem
          Ausflug, am Tag nach seinem Datum. Erstellst du danach ein Konto oder meldest dich an, werden deine Ausflüge
          damit verknüpft.</li>
        <li><strong>Einladungen in einen Kreis</strong>: Lädt dich ein Mitglied mit deinem Pseudonym oder deiner
          E-Mail ein, wird die Einladung (wer dich einlädt, in welchen Kreis) aufbewahrt, bis du sie annimmst oder
          ablehnst.</li>
        <li><strong>Meldungen und ausgeblendete Personen</strong>: Meldest du eine Nachricht, werden eine verschlüsselte
          Kopie der Nachricht, dein allfälliger Grund und dein Pseudonym an den Administrator von EvLY übermittelt; die
          Kopie wird gelöscht, sobald die Meldung bearbeitet ist. Die gemeldete Person erfährt nicht, wer sie gemeldet
          hat. Die Liste der Personen, die du ausblendest, ist nur für dich sichtbar.</li>
        <li><strong>Vorschläge</strong> («Eine Verbesserung vorschlagen»): deine Nachricht, ihre Art (Idee, Problem,
          anderes), das verwendete Gerät und die App-Version sowie die allfällige Antwort des Teams. Nur vom
          Administrator von EvLY gelesen, der sie auch per E-Mail erhält; gelöscht mit deinem Konto.</li>
        <li><strong>Profilfoto und Foto eines Kreises</strong> (freiwillig): das Foto, das du deinem Profil oder einem von dir
          verwalteten Kreis hinzufügst. EvLY schneidet es zu und entfernt vor dem Speichern alle Metadaten (darunter den
          GPS-Standort). Ein ersetztes oder entferntes Foto wird gelöscht; dein Profilfoto auch mit deinem Konto, das Foto eines
          Kreises mit dem Kreis. Meldet jemand ein Foto, sieht die Administration von EvLY es mit dem allfälligen Grund und kann
          es entfernen.</li>
        <li><strong>Diskussion der Kreise</strong> (falls der Kreis sie eingeschaltet hat): deine Nachrichten, Fotos und Reaktionen,
          sichtbar für die Mitglieder des Kreises. Sie werden in der Datenbank verschlüsselt wie die der Events und <strong>nach 7 Tagen
          automatisch gelöscht</strong>, Fotos inbegriffen. In den Kreisen einer <strong>Organisation</strong> bleiben Nachrichten <strong>3 Monate</strong> und Fotos <strong>1 Monat</strong> gespeichert.</li>
        <li><strong>Organisationen</strong> (Vereine mit mehreren Ebenen): die Kreise, denen du in der Organisation angehörst, und deine Rolle in jedem davon. Administration und Leitung der Organisation sehen die Mitglieder und ihre Rollen, und eine Person der Leitung kann jedem Kreis beitreten; sie erscheint dann unter den Mitgliedern und kann die Diskussion lesen. Die Rolle bestimmt, was du tun kannst und was du erhältst. Leitung und Administration haben zudem ein <strong>Cockpit</strong>: die Events, die sie schon sehen, die Beitrittsanfragen und <strong>Zahlen pro Team</strong> (Mitglieder, Antworten, Aktivität), ohne Überwachung einzelner Personen; sie können jeden Montag eine Zusammenfassung per E-Mail erhalten. Diese Angaben werden gelöscht, wenn du den Kreis verlässt, oder mit deinem Konto. Ernennungen und Absetzungen von Admins sowie Austritte und Entfernungen aus der Organisation werden in einem <strong>Verlauf</strong> festgehalten, den die Admins sehen (wer, wann), solange die Organisation besteht.</li>
        <li><strong>„Ich hab Zeit“</strong> (wenn der Kreis es eingeschaltet hat): der gewählte Zeitpunkt (jetzt oder heute Abend), die
          Aktivitäts-Etiketten und das freiwillige kurze Wort, sichtbar für die Mitglieder der Kreise, in denen du sagst, dass du Zeit
          hast. Kein Standort wird gespeichert. Diese Angaben werden am Ende des gewählten Zeitraums <strong>automatisch gelöscht</strong>
          (3 Stunden, oder 4 Uhr morgens für „heute Abend“).</li>
        <li><strong>Entdecken</strong>: Das Ansehen von Events und Ausflugsideen erzeugt keine Daten über dich (kein Konto nötig,
          keine Nachverfolgung); der gewählte Ort (Stadt oder Dorf) und der Umkreis bleiben auf deinem Gerät. Wählst du „<strong>In meiner Nähe</strong>“, wird dein ungefährer Standort (auf etwa 1 km gerundet) nur an unseren Server gesendet, um Events in der Nähe zu finden: Er wird weder gespeichert noch auf deinem Gerät aufbewahrt. Die Schaltfläche „Mich orten“ auf der Karte nutzt deinen genauen Standort nur, um den blauen Punkt auf deinem Bildschirm zu zeigen: Er wird nie gesendet. Die Ortschaften stammen aus dem amtlichen Verzeichnis von swisstopo und, für Frankreich, aus der amtlichen Gemeindeliste (geo.api.gouv.fr); beide liegen auf unserem Server. Die Anzeigen stammen aus öffentlichen Agenden, aus
          OpenStreetMap oder vom EvLY-Team; unser Server ruft sie ab, ohne etwas über dich zu übermitteln. Wenn du einen
          <strong> Fehler meldest</strong>, wird deine Nachricht per E-Mail an die Administration von EvLY gesendet. Wenn du für
          <strong> „Öffentliches Event veröffentlichen“</strong> informiert werden möchtest, werden dein Name, deine E-Mail-Adresse und die
          freiwilligen Angaben (Betrieb, Ort, Nachricht) gespeichert, um dich beim Start zu kontaktieren, und spätestens zwei Jahre
          danach oder mit deinem Konto gelöscht.</li>
        <li><strong>Was du veröffentlichst</strong>: Nachrichten und Reaktionen, Antworten auf Events (ja / vielleicht /
          nein), Stimmen, Infos zu Events, Fotos, Sprachnachrichten und Dateien, Fahrten der Fahrgemeinschaft,
          Teilnahme an Spielen (Wichteln, Killer, Fallenwort, Teams und Resultate, Antworten und Punkte im Quiz) und an einer Geschenkkasse (Betrag,
          gemeldete Zahlung), Ausgaben und Rückzahlungen.</li>
        <li><strong>Versammlungen</strong> (in einem Event zu aktivierende Funktion): deine Anwesenheit (vor Ort oder
          online), die Vollmacht, die du gibst oder erhältst, und deine Stimmen. Bei <strong>geheimer Abstimmung</strong>{' '}
          speichert EvLY getrennt, dass du abgestimmt hast, und den Stimmzettel selbst, ohne Verbindung zwischen beiden:
          Niemand, weder der Organisator noch der Administrator von EvLY, kann herausfinden, wie du abgestimmt hast. Bei
          offener Abstimmung erscheint deine Stimme in den Ergebnissen und im Protokoll. Das <strong>Protokoll</strong>{' '}
          (PDF) nennt <strong>Vor- und Nachnamen</strong> der Anwesenden, der vertretenen Personen und der
          Kandidierenden; es wird vom Organisator oder vom Aktuar / von der Aktuarin heruntergeladen und bei Schluss der
          Versammlung per E-Mail an den Ersteller des Events gesendet.</li>
        <li><strong>Material</strong> (Inventar eines Kreises oder einer Organisation, Funktion, die in einem Event aktiviert wird): die Gegenstände und ihr Aufbewahrungsort; bei jeder Reservierung, wer das Material geholt hat und wann, und sein Zustand bei der Rückgabe (mit einer Bemerkung). Mit dem Inventar aufbewahrt, auch nach dem Ende des Events, um zu wissen, wer es noch hat; dein Name wird entfernt, wenn du dein Konto löschst.</li>
        <li><strong>Lieferanten</strong> (Funktion, die in einem Event aktiviert wird): Die Kontaktdaten der vom Team erfassten Lieferanten (Name, Kontaktperson, Telefon, E-Mail, Website, Adresse, Notizen) bleiben im Adressbuch des Kreises, solange der Kreis besteht oder bis das Organisationsteam sie daraus löscht. Die Angaben zu einem Event (Stand, Beträge, Notizen, verschlüsselte Kommentare, Dokumente wie Offerten und Verträge) werden mit dem Event gelöscht; im Adressbuch bleibt nur eine Verlaufszeile (Name des Anlasses, Datum, letzter Stand und Total). Beträge und Dokumente sieht nur das Organisationsteam, ausser es entscheidet, sie allen Teilnehmenden des Events zu zeigen.</li>
        <li><strong>Technische Daten</strong>: dein Online-Status in deinen Kreisen, deine Anmeldesitzung (im Browser oder in der App gespeichert, gültig 30 Tage nach deiner letzten Nutzung; «Auf allen Geräten abmelden» unter Mein Profil beendet alle anderen), das Datum deiner letzten Nutzung von EvLY (auf die Stunde genau, um aktive Mitglieder zu zählen),
          das Datum, an dem du jeden Bereich eines Events angesehen hast (um Neues zu markieren, gelöscht mit dem Event),
          und die IP-Adresse, die aus Sicherheitsgründen in den Serverprotokollen gespeichert wird.</li>
        <li><strong>Benachrichtigungen der Android- und iPhone-Apps</strong>: Wenn du sie erlaubst, die
          Benachrichtigungskennung deines Telefons, gelöscht bei der Abmeldung. Eine Benachrichtigung zeigt nur, wer
          geschrieben hat und in welchem Event, Kreis oder welcher Umfrage — nie den Inhalt einer Nachricht. Du kannst
          sie jederzeit in den Einstellungen deines Telefons abschalten.</li>
        <li><strong>Ansehen ohne Netz</strong>: Damit du deine Kreise und Events ohne Verbindung sehen kannst, werden die letzte Fassung dessen, was du angesehen hast (Listen, Planseiten, letzte Chatnachrichten, Aufgaben, Ablauf, Fahrten…), und das Plakat deiner Events der nächsten Tage auf deinem Gerät gespeichert, im privaten Bereich der App oder des Browsers. Nichts wird anderswohin gesendet. Diese Kopien werden gelöscht, wenn du dich abmeldest, wenn du dein Konto löschst, und spätestens nach 21 Tagen.</li>
      </ul>
      <p>Wir erheben weder Geburtsdatum noch Standort noch Adressbuch.</p>
    </Section>

    <Section title="3. Wozu wir sie verwenden">
      <p>
        Ausschliesslich für den Betrieb von EvLY: damit du mit deinen Kreisen Anlässe organisieren kannst, um dir die
        nützlichen E-Mails zu senden (Kontobestätigung, neue Events, Erinnerungen, Erwähnungen, abschaltbare
        Wochenübersicht) und um den Dienst vor Missbrauch zu schützen.
        <strong> Keine Werbung, kein Datenverkauf, kein Profiling.</strong>
      </p>
    </Section>

    <Section title="4. Wer was sieht">
      <ul className="list-disc pl-5 space-y-1.5">
        <li>Die anderen Mitglieder sehen dein <strong>Pseudonym</strong> und deinen <strong>Vornamen</strong>. Deinen <strong>Nachnamen</strong> sehen du und der Administrator von EvLY (für den Support); die Mitglieder deiner Kreise sehen ihn auch, wenn du das unter «Mein Profil» gewählt hast, und in einer <strong>Organisation</strong> sehen ihn deren Verantwortliche und Leitung, um die Mitglieder zu verwalten. Externen Gästen und in Entdecken wird er nie gezeigt.</li>
        <li>Die Mitglieder eines Kreises sehen dessen Events und Mitglieder; der Inhalt eines Events (Chat, Fotos,
          Ausgaben…) ist den Personen vorbehalten, die ihm beigetreten sind.</li>
        <li>Eine Person, die zu einem einzigen Event eingeladen ist, sieht nur dieses Event, nichts vom Kreis.</li>
        <li>Wer den <strong>Einladungslink</strong> eines Events hat, sieht dessen Titel, Datum, Ort, Beschreibung und
          die Zahl der Teilnehmenden; die Vornamen der Teilnehmenden erst nach der eigenen Antwort. Die Vorschau des
          Links in Messengern (WhatsApp…) zeigt nur Titel, Datum, Zahl der Teilnehmenden und den Vornamen der
          organisierenden Person. Der Ersteller des Events kann den Link jederzeit erneuern; der alte funktioniert dann
          nicht mehr.</li>
        <li>Ein Überraschungsplan ist für die Personen, vor denen er verborgen ist, unsichtbar.</li>
        <li>Fotos, Sprachnachrichten und Dateien sind nur über EvLY zugänglich, mit befristeten, den Mitgliedern
          vorbehaltenen Links.</li>
        <li>Dein <strong>Profilfoto</strong> sehen die Personen, mit denen du einen Kreis oder ein Event teilst, das Foto eines
          Kreises seine Mitglieder. Damit sie schnell angezeigt werden, haben diese beiden Fotos eine feste, lange und nicht
          zu erratende Adresse, die nur diesen Personen mitgeteilt wird.</li>
        <li>Die Nachrichten (Chat der Events und Umfragen) sind <strong>in der Datenbank verschlüsselt</strong>, mit einem
          getrennt aufbewahrten Schlüssel: Eine Kopie der Datenbank erlaubt es nicht, sie zu lesen. E-Mails zu
          Erwähnungen nennen nur, wer dich erwähnt hat und in welchem Event, ohne den Inhalt der Nachricht.</li>
        <li>Sie sind hingegen <strong>nicht Ende-zu-Ende-verschlüsselt</strong>: Der technische Administrator von EvLY
          kann darauf zugreifen, nur wenn dies für den Betrieb oder die Sicherheit des Dienstes nötig ist.</li>
      </ul>
    </Section>

    <Section title="5. Unsere Dienstleister und die Übermittlung ins Ausland">
      <p>EvLY stützt sich auf folgende Dienstleister, die in unserem Auftrag Daten bearbeiten:</p>
      <ProcessorTable rows={processors} head={['Dienstleister', 'Aufgabe', 'Land', 'Garantie']} />
      <p>
        Deine Daten (Konto, Nachrichten, Events, Fotos, Dateien) werden in der Schweiz bei Infomaniak gespeichert und verlassen die Schweiz für die Speicherung nicht. Nur die aufgeführten Dienste in den USA sind noch beteiligt: Google und Apple für die Zustellung der Benachrichtigungen an die Telefone (ohne Inhalt der Nachrichten) sowie Google und Apple für die Anmeldung mit ihrem Konto (wenn du sie wählst). Die Schriften werden von unseren eigenen Servern geladen: Beim Öffnen der Website wird deine IP-Adresse nicht an Google übermittelt. Die USA bieten im Allgemeinen kein der Schweiz gleichwertiges Schutzniveau: Diese Übermittlungen sind entweder durch die Zertifizierung des Dienstleisters nach dem Swiss-U.S. Data Privacy Framework, das der Bundesrat seit dem 15. September 2024 anerkennt, oder durch die an das Schweizer Recht angepassten Standardvertragsklauseln seines Auftragsverarbeitungsvertrags abgesichert.
      </p>
    </Section>

    <Section title="6. Wie lange wir sie aufbewahren">
      <ul className="list-disc pl-5 space-y-1.5">
        <li><strong>Events</strong>: automatisch 24 Std. nach ihrem Enddatum gelöscht (höchstens 3 Wochen nach ihrem Beginn), mit
          ihrem ganzen Inhalt — Nachrichten, Sprachnachrichten, Fotos, Dateien, Fahrten, Ausgaben. Wurden Ausgaben
          erfasst, erhalten die Mitglieder kurz vorher eine Übersicht per E-Mail. Der Ersteller des Events und die
          Organisatoren des Kreises können eine <strong>PDF-Zusammenfassung</strong> behalten (Infos, Teilnehmende mit
          Vorname und Pseudonym, Warteliste, Einsatzplan, Ausgaben und Rückzahlungen, Abstimmungen, Ergebnisse der
          Versammlung und der beendeten Spiele, Wichteln nach der Auflösung, Geschenkkasse mit dem Beitrag jeder Person; nie
          der Chat): indem sie sie herunterladen oder per E-Mail kurz vor
          der Löschung, wenn sie diese Option aktiviert haben. Das Protokoll einer Versammlung wird bei ihrem Schluss
          per E-Mail an den Ersteller des Events gesendet: Danach ist es Sache des Vereins, es aufzubewahren.</li>
        <li><strong>Terminumfragen</strong>: gelöscht, sobald daraus ein Event wird (ihr Chat wird in das Event
          übernommen), sonst automatisch am Tag nach dem letzten vorgeschlagenen Termin und spätestens 30 Tage nach ihrer
          Erstellung, mit ihren Stimmen und ihrem Chat.</li>
        <li><strong>Erinnerungsalben</strong>: Wer den Link oder QR-Code eines Albums hat, kann ohne Konto die Fotos ansehen, eigene hinzufügen und sie herunterladen. Zu jedem Foto speichern wir den angegebenen Vornamen, eine zufällige Kennung des Geräts (im Browser gespeichert, damit man seine eigenen Fotos entfernen kann und Herzen gezählt werden) und, falls die Person angemeldet war, ihr Konto. Die Fotos werden vom Server ohne Metadaten (GPS-Position inbegriffen) neu erstellt. Das Album wird 7 Tage nach dem Anlass automatisch gelöscht, auch wenn das Event vorher gelöscht wird. Wer ein Foto hinzugefügt hat, kann es jederzeit entfernen; das Organisationsteam (wer das Event erstellt hat, Organisationsteam des Kreises) kann jedes Foto ausblenden oder entfernen. Wer auf einem Foto zu sehen ist und das nicht möchte, kann beim Organisationsteam oder bei info@evly.ch die Entfernung verlangen.</li>
        <li><strong>Album ohne Event</strong> (www.evly.ch/nouvel-album): Um ein Album ohne Konto zu eröffnen, speichern wir den Namen des Albums, das Datum des Fests, deinen Vornamen und, wenn du sie angibst, deine E-Mail-Adresse. Die E-Mail dient nur dazu, dir den Link zum Album und eine Erinnerung am Tag vor der Löschung zu schicken; sie wird mit dem Album gelöscht. Ein solches Album ohne Konto ist auf 100 Fotos begrenzt und wird 3 Tage nach dem Fest gelöscht; erstellst du danach ein Konto, geht es auf dein Konto über (600 Fotos, Löschung 7 Tage nach dem Fest). Gegen Missbrauch kann ein Gerät nur ein Album ohne Konto gleichzeitig haben, und über dieselbe Internetverbindung lassen sich höchstens 3 pro Tag erstellen (Zähler im Arbeitsspeicher, Adresse nicht gespeichert).</li>
        <li><strong>Film des Abends</strong>: Der kurze Film aus den Fotos eines Albums (Musik inbegriffen) wird vollständig auf deinem Handy oder in deinem Browser erstellt. Er wird von EvLY weder übertragen noch gespeichert; du entscheidest, ob du ihn speicherst oder teilst.</li>
        <li><strong>Zeitkapseln</strong> (in einem Event einschaltbare Funktion): Die hineingelegten Nachrichten, Fotos und Sprachnachrichten werden bis zum Öffnungsdatum aufbewahrt, das die Person wählt, die das Event erstellt hat (höchstens ein Jahr nach dem Event), auch nach dem Löschen des Events, und 30 Tage nach dem Öffnen automatisch gelöscht. Texte werden verschlüsselt, Fotos ohne ihre Metadaten (GPS-Position inbegriffen) neu erstellt. Vor dem Öffnen sieht jede Person nur ihre eigenen Beiträge und kann sie bis zur Versiegelung zurückziehen; wer sein Konto löscht, löscht auch seine Beiträge.</li>
        <li><strong>Lieferanten</strong>: Adressbuch des Kreises, solange der Kreis besteht (oder bis zur Löschung aus dem Adressbuch); Angaben, Beträge und Dokumente eines Events werden mit dem Event gelöscht.</li>
        <li><strong>Konto</strong>: aufbewahrt, bis du es löschst.</li>
        <li><strong>Serverprotokolle</strong>: 7 Tage, danach automatisch gelöscht.</li>
        <li><strong>Sicherungskopien</strong>: Jede Nacht wird eine Kopie der Datenbank erstellt und 14 Tage auf dem Server sowie 30 Tage bei Swiss Backup (Infomaniak, Schweiz) aufbewahrt, zusammen mit einer Kopie der Fotos und Dateien. Sie dienen nur dazu, EvLY nach einem Ausfall wiederherzustellen; ein gelöschtes Event kann darin bis zu 30 Tage erhalten bleiben.</li>
        <li><strong>Besuche der Vorstellungsseite und der Broschüre, Anzahl gesendeter Nachrichten</strong>: nur
          Tagestotale, die keine Personendaten enthalten.</li>
      </ul>
    </Section>

    <Section title="7. Deine Rechte">
      <ul className="list-disc pl-5 space-y-1.5">
        <li><strong>Auskunft</strong>: eine Kopie deiner Daten erhalten, indem du an info@evly.ch schreibst — Antwort
          innert 30 Tagen.</li>
        <li><strong>Berichtigung</strong>: Vor- und Nachnamen unter «Mein Profil» ändern.</li>
        <li><strong>Löschung</strong>: dein Konto jederzeit über «Mein Profil» löschen («Mein Konto löschen»). Deine
          Personendaten werden dann gelöscht; die Kreise und Events, die du erstellt hast, gehen an andere Mitglieder, und
          die Fotos, die du dort geteilt hast, bleiben für sie bis zum Ende des Events sichtbar.</li>
        <li><strong>Benachrichtigungen</strong>: unter «Benachrichtigungen» wählen, ob du sie per Push, per E-Mail oder
          beides erhältst, und die Wochenübersicht abschalten.</li>
        <li><strong>Beschwerde</strong>: Du kannst dich an den Eidgenössischen Datenschutz- und
          Öffentlichkeitsbeauftragten wenden (EDÖB, edoeb.admin.ch).</li>
      </ul>
    </Section>

    <Section title="8. Sicherheit">
      <p>
        Verschlüsselte Verbindung (HTTPS), verschlüsselte Passwörter, Zugang zu Fotos nur für Mitglieder, Begrenzung der
        Anmeldeversuche. Bei einem Datenleck mit hohem Risiko für dich informieren wir den EDÖB und die betroffenen
        Personen.
      </p>
    </Section>

    <Section title="9. Cookies und Speicherung im Browser">
      <p>
        EvLY verwendet weder Werbe- noch Analyse-Cookies. Dein Browser speichert nur deine Anmeldesitzung und einige
        Einstellungen (zum Beispiel die Sprache). Wenn du dich mit Google anmeldest, kann Google eigene Cookies setzen.
      </p>
      <p className="mt-2">
        Die Vorstellungsseite (evly.ch/decouvrir.html) und die PDF-Broschüren (evly.ch/brochure und evly.ch/brochure-pro) zählen ihre Besuche
        anonym: Gespeichert wird nur ein Tagestotal, ohne Cookie, ohne IP-Adresse und ohne jede Kennung. Auf der
        Vorstellungsseite werden bereits bei EvLY angemeldete Personen nicht gezählt. Ebenso werden einige Schritte der
        Registrierung (Klick auf «Konto erstellen» oder «Einen Ausflug organisieren», erstellter oder geteilter Ausflug,
        Registrierung, Bestätigung der E-Mail, erstes Event) als Tagestotale gezählt, ohne zu wissen, wer sie gemacht hat.
        Kommst du über einen Kampagnen-Link (zum Beispiel evly.ch/pere-noel?src=instagram), wird der Name der Quelle (Instagram,
        Plakat …) 30 Tage nur auf deinem Gerät gespeichert; erstellst du ein Konto, zählt eine Registrierung zum Total dieser Quelle,
        ebenfalls ohne zu wissen, wer du bist.
      </p>
    </Section>

    <Section title="10. Mindestalter">
      <p>EvLY ist Personen ab 16 Jahren vorbehalten.</p>
    </Section>

    <Section title="11. Änderungen">
      <p>
        Diese Erklärung kann sich ändern; das Datum der Fassung oben zeigt die letzte Aktualisierung. Bei einer
        wichtigen Änderung wirst du in der App informiert.
      </p>
    </Section>
  </>,
};
export default de;
