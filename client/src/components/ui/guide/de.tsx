import { L, P, type Group, type GuideText } from './parts';

// Anleitung auf Deutsch
const groups: Group[] = [
  {
    title: 'Die Grundlagen',
    topics: [
      {
        id: 'discussion', emoji: '💬', title: 'Diskussion des Kreises', summary: 'Zwischen zwei Treffen reden, ohne alles zu vermischen',
        body: <>
          <P>Jeder Kreis kann seine <strong>Diskussion</strong> haben: die Karte «💬 Diskussion» oben in der Liste der Events. Dort redet man über
            alles, was noch kein Treffen ist («Hat jemand am Samstag Zeit?»). Die Nachrichten <strong>verschwinden nach 7 Tagen</strong> (in einer Organisation nach 3 Monaten, Fotos nach 1 Monat):
            was zählt, gehört in ein Event.</P>
          <P><strong>Ein Event machen</strong> unter einer Nachricht öffnet «Event erstellen» mit dieser Nachricht als Titel. Reaktionen,
            Fotos und Erwähnungen @pseudo wie im Chat eines Events.</P>
          <P>Die erstellende Person und die Organisatoren wählen in den Einstellungen des Kreises: <strong>Offen</strong> (alle schreiben),{' '}
            <strong>Ankündigungen</strong> (nur sie schreiben, die anderen reagieren) oder <strong>Ausgeschaltet</strong>. Benachrichtigungen:
            ein orangefarbener Punkt und ein Push bei jeder Nachricht (unter Benachrichtigungen kannst du sie auf Nachrichten beschränken, in
            denen du erwähnt wirst).</P>
        </>,
      },
      {
        id: 'vocabulaire', emoji: '🧭', title: 'Kreis, Event, Chat', summary: 'Die drei Begriffe, die du kennen musst',
        body: <>
          <P>Ein <strong>Kreis</strong> ist deine Gruppe: Freunde, Familie, Arbeitskollegen, Club, Verein. Ein{' '}
            <strong>Event</strong> ist ein bestimmter Anlass in einem Kreis («Pizza am Freitag?», «Jahreslotto»). Jedes Event
            hat seinen eigenen <strong>Chat</strong> und seine Bereiche: Ein Geburtstag und ein Apéro vermischen sich nie.</P>
          <P>Links: <strong>«+ Erstellen»</strong> (ein Event, eine Datumsumfrage, ein Kreis oder einem Kreis beitreten), dann{' '}
            <strong>«Alle meine Events»</strong> (nach Datum, als Liste oder <strong>Kalender</strong>), «Entdecken» und deine Kreise.
            Kreise und die Events eines Kreises sind nach letzter Aktivität sortiert.</P>
        </>,
      },
      {
        id: 'cercle', emoji: '👥', title: 'Einen Kreis erstellen, beitreten, einladen', summary: 'Zugangscode, Link, QR-Code oder Einladung',
        body: <>
          <P><strong>«Kreis erstellen»</strong> unter «Meine Kreise» (Name, Beschreibung, Farbe). <strong>«Einem Kreis
            beitreten»</strong> mit seinem <strong>Zugangscode</strong>, einem Link oder einem QR-Code. Hast du schon ein
            Konto, kann dich ein Mitglied auch per Pseudonym oder E-Mail einladen: Die Einladung erscheint bei der Glocke 🔔.</P>
          <P>Je nach Kreis wird eine Anfrage durch die <strong>Organisatoren</strong> angenommen (Standard), durch eine
            Mehrheitsabstimmung der Mitglieder oder sofort. Im Abstimmungsmodus kann niemand allein ablehnen.</P>
          <P>Die Mitgliederliste öffnest du mit «N Mitglieder» beim Kreis oder dem Button <strong>«Mitglieder»</strong> oben bei seinen Events (die anderen Aktionen des Kreises sind im Menü ⋯): wer
            online ist, Rollen, Schaltfläche «Einladen».</P>
        </>,
      },
      {
        id: 'contacts', emoji: '📇', title: 'Meine Kontakte', summary: 'Alle Personen deiner Kreise an einem Ort',
        body: <>
          <P>Der Knopf <strong>„Kontakte“</strong> (im Menü ☰ unten in der Liste der Kreise) zeigt alle Personen, mit denen du einen
            Kreis teilst, mit euren gemeinsamen Kreisen. Suche nach Vorname oder Pseudo; ein Kreis öffnet sich beim Antippen.</P>
          <P>Eine Person antippen öffnet ihre <strong>Karte</strong>: gemeinsame Kreise und kommende Events, <strong>„Event machen“</strong>{' '}
            in einem gemeinsamen Kreis und <strong>„Einladen“</strong> in einen deiner anderen Kreise. Dieselbe Karte öffnet sich beim
            Antippen eines Avatars (Mitglieder, Chat).</P>
          <P>Unter „Einladen“ eines Kreises schlägt <strong>„Aus meinen Kontakten“</strong> die Mitglieder deiner anderen Kreise vor:
            ankreuzen und alle auf einmal einladen. Du siehst nur Personen, die du schon in deinen Kreisen siehst (Vorname und
            Pseudo); ausgeblendete Personen erscheinen nicht.</P>
        </>,
      },
      {
        id: 'decouvrir', emoji: '🧭', title: 'Entdecken', summary: 'Ausgehen in deiner Nähe – und gemeinsam hingehen',
        body: <>
          <P>Der Button <strong>„Entdecken“</strong> (neben „Alle meine Events“) zeigt die Events der nächsten 14 Tage und
            <strong> Ausflugsideen</strong> (Escape Games, Bowling, Museen, Restaurants nach Küche …) in der ganzen <strong>Schweiz</strong> und in <strong>Frankreich</strong> (in Frankreich kommen die Ausflugsideen einer Gegend, die zum ersten Mal angeschaut wird, nach ein paar Minuten).
            Wähle den Ort (eine Stadt, ein Dorf oder „In meiner Nähe“) und den Umkreis (10, 25 oder 50 km), filtere nach Tag oder Kategorie oder suche ein Wort („Salsa“, „Konzert“ …). Die Schaltfläche <strong>„Karte“</strong> zeigt alles auf der Karte (swisstopo in der Schweiz, IGN in Frankreich); tippe auf eine Stecknadel, um den Ort zu sehen. Auch bei einem Ort schlägt „Mit einem Kreis hingehen“ ein Event vor (das Datum wählst du).</P>
          <P>Bei einem Event öffnet <strong>„Mit einem Kreis hingehen“</strong> einen fertig ausgefülltes Event (Titel, Datum, Ort, Link)
            im Kreis deiner Wahl; <strong>„Mehr Infos“</strong> öffnet die Website der Veranstalter oder der Agenda, aus der die Anzeige stammt.</P>
          <P>Die Anzeigen stammen aus öffentlichen Agenden (zum Beispiel der Stadt Genf) und vom EvLY-Team.
            <strong> Sie können Fehler enthalten</strong>: Prüfe immer auf der Website der Veranstalter und nutze „Fehler melden“,
            wenn etwas nicht stimmt. Entdecken ist auch ohne Konto sichtbar, auf evly.ch/sorties.</P>
          <P><strong>„Öffentliches Event veröffentlichen“</strong> kommt bald für Veranstalter: Hinterlass deine Angaben, um informiert zu werden. Von EvLY bereits freigeschaltete Konten veröffentlichen ein Event im <strong>Ankündigungsmodus</strong> mit <strong>„In Entdecken veröffentlichen“</strong> (Menü ⋮ oder Symbol 🧭 des Events): Die Anzeige folgt dem Event, und alle können sich über den Einladungslink <strong>„Anmelden“</strong>.</P>
        </>,
      },
      {
        id: 'dispo', emoji: '🟢', title: '„Ich hab Zeit“', summary: 'Sagen, dass man frei ist, und daraus ein Event machen',
        body: <>
          <P>In einem Kreis: <strong>„Ich hab Zeit“</strong> (der grüne Button neben „Diskussion“), <strong>jetzt</strong> (für 3 Stunden) oder{' '}
            <strong>heute Abend</strong>, wenn du willst mit einer Aktivität (🍻 Apéro, 🍕 Essen, 🎬 Kino…) und einem kurzen Wort. Du
            kannst es in mehreren Kreisen gleichzeitig sagen. Die Mitglieder werden benachrichtigt, und die Karte des Kreises zeigt
            „🟢 3 haben Zeit“.</P>
          <P>Sobald <strong>genug Personen Zeit haben</strong> (standardmässig 3), schlägt <strong>„Event starten“</strong> einen fertigen
            Event vor („Apéro heute Abend 🍻“, Uhrzeit vorgeschlagen); danach verschwinden die Angaben. Alles verschwindet auch von selbst
            am Ende des gewählten Zeitraums.</P>
          <P>Im Fenster übernimmt <strong>„Event vorschlagen ab“</strong> die Zahl des Kreises; du kannst sie für deine Angabe ändern (zum Beispiel „ab 2“, wenn dir ein Treffen zu zweit reicht).</P>
          <P>Die Funktion ist <strong>standardmässig ausgeschaltet</strong>: Wer den Kreis erstellt hat und die Organisatoren schalten sie ein oder aus und wählen die Anzahl Personen in den
            Einstellungen des Kreises. Keine Mitteilungen mehr: Mitteilungen → „Wer in meinen Kreisen Zeit hat“.</P>
        </>,
      },
      {
        id: 'plan', emoji: '📅', title: 'Ein Event erstellen und bearbeiten', summary: 'Titel, Datum, Ort, Grenze, Funktionen',
        body: <>
          <P>Am schnellsten: <strong>«+ Erstellen» › Einfaches Event</strong>, ganz oben in der Liste der Kreise. Du füllst das Event aus und wählst dann,
            <strong>mit wem</strong>: einen deiner Kreise oder <strong>«Nur ein Link»</strong> (du lädst ein, wen du willst, auch ohne App).
            Ort noch nicht gewählt? Kreuz <strong>«Noch offen»</strong> an und ergänze ihn später. Ist das Event erstellt, tippe oben im Event
            auf <strong>«Einladen»</strong>, um den Link zu senden. Im Event erscheinen «Fahrten», «Abstimmen» und «Ausgaben» nur, wenn sie gebraucht werden: sonst tippe auf
            <strong>«+ Hinzufügen»</strong>.</P>
          <P><strong>«Event erstellen»</strong> unten in der Liste der Events: Titel, Beschreibung, Datum, Ort, maximale
            Teilnehmerzahl, <strong>wichtige Infos</strong> (gut sichtbarer Kasten). Das <strong>Enddatum ist
            Pflicht</strong>: An diesem Tag wird das Event gelöscht (höchstens 3 Wochen nach Beginn). Die Mitglieder des
            Kreises werden informiert.</P>
          <P>Der Ersteller bearbeitet sein Event mit dem Stift; er kann allen erlauben, Daten und Ort oder die wichtigen
            Infos zu ändern. Jede Änderung wird im <strong>Verlauf</strong> festgehalten.</P>
          <P>Unter <strong>«Erweiterte Einstellungen»</strong> ist die Liste <strong>«Funktionen des Events»</strong> nach
            Kategorien geordnet (Austauschen, Organisieren, Feiern und schenken, Spielen): Wähle ab, was du nicht brauchst,
            und wähle die zu aktivierenden Funktionen (Einsatzplan, Versammlung, Geschenkkasse, Spiele…). Später über das
            Einstellungssymbol des Events änderbar.</P>
        </>,
      },
      {
        id: 'types', emoji: '✨', title: 'Einfaches Event oder Vorlage', summary: 'Fertig eingestellte Events: Überraschung, Wichteln, Versammlung…',
        body: <>
          <P>In einem Kreis bietet <strong>„Erstellen“</strong> <strong>Einfaches Event</strong> (das Wichtigste in 30 Sekunden),
            <strong> Mit einer Vorlage starten</strong> und <strong>Termine vorschlagen</strong>. Ein Event aus einer Vorlage ist schon für seinen Zweck eingestellt:</P>
          <P>🎂 <strong>Überraschung</strong> (du wählst, für wen: Das Event wird vor der Person versteckt, Geldsammlung aktiviert) · 🎅 <strong>Wichteln</strong>
            (24. bis 31. Dezember; nach dem Geschenkaustausch beendet die Auflösung das Event am selben Abend) · 🗳️ <strong>Versammlung</strong>
            (Kreis-Ersteller und Organisatoren) · 📋 <strong>Gemeinsam organisieren</strong> (Aufgabenplan) · 📣 <strong>Ankündigung</strong>
            (Ankündigungsmodus) · 🔁 <strong>Kurs</strong> (jede Woche, 1 Std. 30) · 🎲 <strong>Spieleabend</strong> (du wählst die Spiele) ·
            🧳 <strong>Wochenende oder Reise</strong> (über mehrere Tage).</P>
          <P>Alles bleibt änderbar: unter „Weitere Optionen“ vor dem Erstellen, danach unter „Bearbeiten“.</P>
        </>,
      },
      {
        id: 'repondre', emoji: '✋', title: 'Antworten und Warteliste', summary: 'Ich bin dabei · Vielleicht · Abwesend',
        body: <>
          <P>Einem Event beitreten heisst zusagen: <strong>Ich bin dabei</strong>, <strong>Vielleicht</strong> oder{' '}
            <strong>Abwesend</strong>, sichtbar für alle Teilnehmenden. Die anderen werden informiert, wenn jemand dazukommt
            oder absagt.</P>
          <P><strong>Warteliste</strong>: Ein Event mit Grenze ist voll, wenn die «Ich bin dabei» und «Vielleicht» sie
            erreichen. Trag dich auf die Warteliste ein: Sobald ein Platz frei wird, wirst du automatisch der Reihe nach
            eingetragen und benachrichtigt. Deine Position steht auf der Karte («Warteliste Nr. 2»).</P>
          <P><strong>Rubrik Mitglieder</strong>: die Antworten nach Gruppe (Ich bin dabei, Vielleicht, Warteliste, Abwesend) und die
            Mitglieder des Kreises, die <strong>noch nicht geantwortet</strong> haben; tippe auf eine Zahl der Übersicht, um nur diese
            Gruppe zu sehen. Wer das Event erstellt hat und die Organisation können alle ohne Antwort <strong>erinnern</strong>, einmal
            pro Tag.</P>
          <P><strong>Begleitpersonen</strong>: Gib auf deiner Zeile der Rubrik Mitglieder an (im Ankündigungsmodus unter deinen Antworten,
            und auf der Einladungsseite ohne Konto), wie viele ihr seid, dich eingeschlossen (standardmäßig 1). Die Summe steht oben in der
            Rubrik, und die Plätze eines begrenzten Events zählen alle mit. Wer das Event erstellt hat, kann es für jemanden korrigieren, das
            Maximum ändern (standardmäßig 5 Begleitpersonen) oder Begleitpersonen unter «Teilnehmende» ausschalten.</P>
        </>,
      },
      {
        id: 'sondage-dates', emoji: '🗓️', title: 'Terminumfrage', summary: 'Den Termin finden, bevor das Event entsteht',
        body: <>
          <P>In einem Kreis <strong>«Erstellen» › «Termine vorschlagen»</strong>: Alle kreuzen die Termine an, die ihnen passen, oder
            «Kann nicht». Die Umfrage hat einen eigenen Chat. Zeichnet sich ein Termin ab, macht{' '}
            <strong>«Event erstellen»</strong> daraus ein Event (der Chat wird übernommen). Wer sie erstellt hat, kann
            unterwegs <strong>Termine hinzufügen</strong>: Wer schon geantwortet hat, wird benachrichtigt.</P>
          <P>Sie endet am Tag nach dem letzten vorgeschlagenen Termin, höchstens nach 30 Tagen; die Person, die sie erstellt
            hat, erhält am Vortag eine Erinnerung.</P>
        </>,
      },
      {
        id: 'recurrent', emoji: '🔁', title: 'Wiederkehrende Events', summary: 'Jede Woche, alle 2 Wochen, jeden Monat',
        body: <P>Wähle beim Erstellen <strong>«Wiederholen»</strong>: jede Woche, alle 2 Wochen oder jeden Monat, mit
          freiwilligem «Bis». Sobald das Datum vorbei ist, wird das nächste Event mit denselben Infos und Einstellungen
          erstellt, die Antworten werden zurückgesetzt. Umfragen, Matches und Glücksräder werden ohne Stimmen übernommen: Alle stimmen neu ab. Menü des Events: <strong>«Dieses Mal absagen»</strong> oder{' '}
          <strong>«Wiederholung beenden»</strong>.</P>,
      },
      {
        id: 'surprise', emoji: '🤫', title: 'Wer sieht dieses Event (Überraschung, reserviert)', summary: 'Ein Event vor bestimmten Personen verstecken oder nur für einige reservieren',
        body: <P>Unter <strong>Weitere Optionen › Teilnehmende › Wer sieht dieses Event?</strong>: <strong>«Verstecken vor…»</strong>
          (für diese Personen existiert das Event nicht: weder Liste noch Benachrichtigung noch E-Mail) oder <strong>«Nur für…»</strong>
          (nur die gewählten Personen sehen ihn, zum Beispiel der Vorstand eines Vereins; wer später dem Kreis beitritt, sieht ihn
          auch nicht). Für einen Geburtstag kreuze <strong>«Es ist eine Überraschung»</strong> an: Die anderen sehen ein Banner
          «Pssst, nichts verraten!». Dasselbe gilt für Terminumfragen.</P>,
      },
      {
        id: 'plusieurs-cercles', emoji: '🔗', title: 'Event für mehrere Kreise', summary: 'Ein Event für mehrere Gruppen',
        body: <P>Wenn du mehrere Kreise erstellt hast oder organisierst (eine Schule, ein Verein mit mehreren Gruppen), kreuze
          beim Erstellen unter «Teilnehmende» <strong>«Event für mehrere Kreise»</strong> an: Das Event erscheint in jedem gewählten
          Kreis, mit einem einzigen Chat und einer einzigen Teilnehmerliste. Die Kreise lassen sich danach nicht mehr ändern. Vor
          dem Beitreten wird jede Person darauf hingewiesen, dass Personen aus anderen Kreisen ihren Vornamen und ihr
          Pseudonym sehen.</P>,
      },
      {
        id: 'annonce', emoji: '📣', title: 'Ankündigungsmodus', summary: 'Informieren und wissen, wer kommt (Aufführung, Kurs…)',
        body: <P>Kreuze beim Erstellen unter <strong>Funktionen › Organisieren</strong> den <strong>«Ankündigungsmodus»</strong> an: Alle Funktionen sind ausgeschaltet und die
          Teilnehmerliste ist der erstellenden Person und den Organisatoren vorbehalten. Teilnehmende sehen die Infos, das Plakat
          und die Dokumente und antworten; sie sehen nur ihre eigene Antwort (und die freien Plätze, wenn das Event begrenzt ist).
          Die erstellende Person und die Organisatoren fügen das Plakat (Fotos gross oben in den Infos) und die Dokumente hinzu;
          die Teilnehmenden fügen keine hinzu (Regel «Wer Fotos und Dateien hinzufügt» unter Regeln, für jedes Event möglich).</P>,
      },
      {
        id: 'allerAvec', emoji: '🎟️', title: 'Mit einem Kreis hingehen', summary: 'Mit Freunden an ein Event gehen',
        body: <>
          <P>In einem Event im Ankündigungsmodus (Gala, Party…) erstellt der Button <strong>«Mit einem Kreis hingehen»</strong> einen
            Event in einem deiner Kreise, schon mit Titel, Daten und Ort. Deine Freunde organisieren sich dort: wer kommt, Chat,
            Fahrten.</P>
          <P>Das Event der Freunde zeigt eine Karte <strong>«Event»</strong> mit dem Button «Beim Event anmelden»: Alle melden sich
            selbst an, die Plätze der Organisatoren werden respektiert. Eine Antwort im Event der Freunde meldet nicht beim Event
            an. Die Organisatoren können das in den Regeln des Events ausschalten.</P>
        </>,
      },
      {
        id: 'invites', emoji: '🔗', title: 'Jemanden von aussen einladen', summary: 'Ein Link zu einem einzigen Event, mit oder ohne Konto',
        body: <>
          <P>In einem Event: <strong>Einladen</strong> → «Link des Events»: ein Link zum Teilen (WhatsApp, SMS, QR-Code). Die Person sieht{' '}
            <strong>nur dieses Event</strong>, sonst nichts vom Kreis. Die Regel <strong>«Wer externe Personen einlädt»</strong>
            (Regeln des Events) legt fest, wer ihn teilen darf: alle Teilnehmenden, die erstellende Person und die Organisatoren
            oder niemand. In einem Kreis bietet <strong>Einladen</strong> den Code und den Link des Kreises an, je nach Aufnahmeregel.</P>
          <P>Ohne Konto kann sie mit ihrem <strong>Vornamen</strong> antworten (dabei, vielleicht, ich passe). Erstellt sie
            danach ein Konto, folgen ihr ihre Antworten.</P>
          <P>Ausserhalb eines Kreises erstellt <strong>«Einen Ausflug organisieren»</strong> (Anmeldeseite) ein Event in 30
            Sekunden, auch ohne Konto, abgelegt in deinem persönlichen Kreis «Meine Events».</P>
        </>,
      },
    ],
  },
  {
    title: 'In einem Event',
    topics: [
      {
        id: 'fiche', emoji: '📱', title: 'Die Ansicht des Events', summary: 'Karten auf dem Handy, Reiter auf grossem Bildschirm',
        body: <>
          <P>Auf dem Handy zeigt die Ansicht <strong>eine Karte pro Bereich</strong> (Chat, Infos, Fahrten, Mitglieder,
            Abstimmen, Ausgaben und aktivierte Funktionen). Ein oranger Punkt zeigt Neues an. Zurück: Pfeil, Zurück-Taste
            oder vom linken Rand wischen. Unten die <strong>Aktionsleiste</strong>: Einladen, Fotos, Kalender, Story und
            Übersicht.</P>
          <P>Auf Computer und Tablet sind die Bereiche Reiter.</P>
        </>,
      },
      {
        id: 'en-bref', emoji: '✨', title: 'Kurz & bündig', summary: 'Deine Übersicht des Events auf einen Blick',
        body: <>
          <P>Der Knopf <strong>Kurz & bündig</strong> (auf der Karte des Events in der Liste der Events) fasst das Event, ohne es zu öffnen,
            <strong>für dich</strong> zusammen: Datum, Ort, wer kommt, wichtige Informationen, deine Fahrt, was du mitbringst,
            was du schuldest oder was man dir schuldet, deine Sammelkasse, deine Einsätze und was auf deine Antwort
            wartet. Tippe auf eine Zeile, um den Bereich zu öffnen.</P>
          <P><strong>Übersicht kopieren</strong> kopiert einen Text zum Weiterschicken (Datum, Ort, wer kommt, freie Plätze,
            was fehlt) mit einem Link zum Antworten, auch ohne Konto. Nichts Persönliches steht darin. Nur für die Antworten
            «Ich bin dabei» und «Vielleicht».</P>
        </>,
      },
      {
        id: 'chat', emoji: '💬', title: 'Chat', summary: 'Erwähnungen, Reaktionen, Fotos, Sprachnachrichten',
        body: <>
          <L items={[
            <><strong>@pseudo</strong>, um jemanden zu erwähnen (benachrichtigt, auch wenn stummgeschaltet).</>,
            <>Emoji-Reaktionen und <strong>Antworten</strong>: „Antworten“ unter einer Nachricht (auch unter einer Antwort) zitiert sie über deiner Antwort, ein Tipp auf das Zitat springt zur ursprünglichen Nachricht; auf dem Handy eine Nachricht antippen, um zu reagieren.</>,
            <><strong>Fotos</strong> (Kamera oder Galerie) und <strong>Sprachnachrichten</strong> (Mikrofon-Taste, höchstens 2 Minuten).</>,
            <>Deine Nachricht <strong>15 Minuten</strong> lang bearbeiten oder löschen; dein gesendetes Foto kannst du jederzeit löschen.</>,
            <>Eine Nachricht dem EvLY-Team <strong>melden</strong> oder eine Person <strong>ausblenden</strong> (ihre Nachrichten und Benachrichtigungen verschwinden für dich).</>,
          ]} />
        </>,
      },
      {
        id: 'infos', emoji: '📋', title: 'Infos, Fotos und Dateien', summary: 'Wichtige Infos, Galerie, Dokumente',
        body: <P>Der Bereich <strong>Infos</strong> vereint Beschreibung, <strong>wichtige Infos</strong>, Dateien und
          Fotogalerie. <strong>«Alle Fotos herunterladen»</strong> holt alles auf einmal (ZIP): Mach das vor dem Enddatum.
          10 MB pro Datei, 200 MB pro Event. Beschreibung (500 Zeichen) und wichtige Infos (5000 Zeichen) lassen sich mit den
          Schaltflächen über dem Feld formatieren: <strong>fett</strong>, <em>kursiv</em>, <u>unterstrichen</u>, Aufzählungen oder nummerierte Listen.</P>,
      },
      {
        id: 'votes', emoji: '🗳️', title: 'Abstimmen: Umfrage, Match, Wer ist dran?', summary: 'Drei Arten, gemeinsam zu entscheiden',
        body: <>
          <L items={[
            <><strong>Umfrage</strong>: eine Frage, eine Wahl. Anonym oder nicht; wenn nicht, sehen alle, wer was gewählt hat.</>,
            <><strong>Match</strong> ❤️: Alle sagen Ja oder Nein zu jedem Vorschlag (Karten zum Wischen, Foto freiwillig). Die
              Antworten der anderen bleiben verborgen, bis du fertig bist. «Es ist ein Match», wenn alle Ja gesagt haben. Haben
              alle gespielt (oder ist die Frist vorbei), <strong>gewinnt der Vorschlag mit den meisten Ja</strong>, bei Gleichstand ausgelost:
              Niemand kann etwas anderes wählen. Wer das Event erstellt hat, kann das Match beenden, wenn jemand nicht gespielt hat, und den
              Gewinner zu den wichtigen Infos hinzufügen. Das Match eignet sich für jede Abstimmung: ein Ort, ein Menü, der schönste Kürbis…</>,
            <><strong>Wer ist dran?</strong> 🎡: Ein Rad lost eine Person des Events aus («Ich bin dabei» und «Vielleicht»).
              Wähle die Personen ab, die du herausnehmen willst: Ihre Namen erscheinen mit dem Ergebnis. Das Rad dreht sich
              gleichzeitig auf allen Handys, die das Event anschauen. Option «Nicht zweimal dieselbe Person».</>,
          ]} />
        </>,
      },
      {
        id: 'trajets', emoji: '🚗', title: 'Fahrten (Fahrgemeinschaft)', summary: 'Anbieten, mitfahren, einen Platz suchen',
        body: <P>Eine fahrende Person bietet eine Hinfahrt an (Abfahrt, Zeit, Plätze, Notiz für die Rückfahrt). Mitfahrende
          tippen auf <strong>«Ich fahre mit»</strong>; ohne Auto <strong>«Ich suche einen Platz»</strong>. Wer «Abwesend»
          antwortet, wird aus seiner Fahrt genommen. <strong>Zu mehreren</strong> (mit Kindern…): Wähle die Anzahl Plätze mit − / + vor dem Einsteigen oder in deiner Anfrage; sie startet bei der Personenzahl aus «Mitglieder» und lässt sich an Bord ändern.</P>,
      },
      {
        id: 'transports', emoji: '🚌', title: 'Mit dem ÖV', summary: 'Fahrpläne, gemeinsam reisen, letzte Rückfahrt',
        body: <P>Wähle im Bereich Fahrten wo du losgehst und wohin: eine Adresse, einen Ort oder eine Haltestelle
          (Abfahrt auf Wunsch gespeichert). Niemand sonst sieht deine Adresse. EvLY zeigt die Verbindungen, um pünktlich anzukommen (Busse, Trams und Züge in der ganzen Schweiz), und die
          <strong> letzte Rückfahrt</strong> der Nacht. <strong>«Ich schlage diese Verbindung vor»</strong> lädt die anderen ein, mit dir zu
          reisen; Erinnerung 30 Minuten vor der Abfahrt.</P>,
      },
      {
        id: 'depenses', emoji: '💶', title: 'Ausgaben und «Wer bringt was»', summary: 'Mitbringliste, geteilte Kosten, CHF oder €',
        body: <>
          <P><strong>Wer bringt was</strong>: eine Liste (mit Menge), bei der alle «Ich bringe das» antippen.</P>
          <P><strong>Ausgaben</strong>: wer was für wen bezahlt hat; EvLY berechnet die Salden und schlägt die einfachsten
            Überweisungen vor. Franken und Euro werden getrennt gerechnet, ohne Umrechnung. Kein Geld läuft über EvLY. Gibt
            es Ausgaben, wird vor dem Löschen des Events eine Übersicht per E-Mail gesendet.</P>
        </>,
      },
    ],
  },
  {
    title: 'Funktionen zum Aktivieren',
    topics: [
      {
        id: 'taches', emoji: '✅', title: 'Aufgaben', summary: 'Was vor dem Anlass zu tun ist, und was vorher erledigt sein muss',
        body: <P>Um ein Fest oder einen Anlass im Team vorzubereiten. Ordne die Aufgaben nach <strong>Bereich</strong> (Ort, Catering,
          Unterhaltung… oder «Mit typischen Bereichen beginnen»), gib jede einer oder mehreren <strong>verantwortlichen</strong> Personen und lege
          eine <strong>Frist</strong> fest: Sie erhalten zwei Tage vorher eine Erinnerung. Unter «Beginnen nach» gibst du an, welche Aufgaben
          vorher erledigt sein müssen: Solange sie es nicht sind, ist die Aufgabe <strong>blockiert</strong> 🔒, und sobald die letzte erledigt
          ist, erfahren die Verantwortlichen, dass sie loslegen können. Die Ansicht <strong>«Nach Status»</strong> zeigt, was in Arbeit,
          bereit, blockiert oder erledigt ist; «Meine Aufgaben» und «Überfällig» filtern die Liste. Jede Aufgabe hat eine Nummer, damit man sie
          wiederfindet; tippe sie (oder ihren Pfeil) an, um sie aufzuklappen: beginnen, erledigen, kommentieren, übernehmen («Ich kümmere mich darum») oder bearbeiten. Alle fügen Aufgaben
          hinzu und bringen sie voran; löschen können sie die Person, die sie erstellt hat, und das Organisationsteam. Für die Einsätze am Tag
          selbst nimmst du besser den Einsatzplan. Unten sammelt der Bereich <strong>📎 Dokumente</strong> die Dateien des Teams (Offerten, Saalplan,
          Budget… als PDF, Word, Excel, PowerPoint oder Foto, 20 MB pro Dokument), auf Wunsch nach Bereich geordnet; «Alles herunterladen» holt sie
          als ZIP, bevor das Event gelöscht wird.</P>,
      },
      {
        id: 'fournisseurs', emoji: '🤝', title: 'Lieferanten', summary: 'Caterer, Saal, Tontechnik: Offerten, Zahlungen und Kontakte an einem Ort',
        body: <P>Um die Dienstleister eines Anlasses zu verfolgen. «Lieferanten hinzufügen» nimmt ihn aus dem <strong>Adressbuch des Kreises</strong>
          (mit «Schon verwendet für …» der früheren Anlässe) oder erfasst einen neuen, der für das nächste Mal im Adressbuch bleibt.
          Eine Leiste zeigt, wo er steht: <strong>zu kontaktieren → Offerte angefragt → Offerte erhalten → bestätigt → bezahlt</strong>.
          Tippe auf den Schritt, bei dem ihr seid, vorwärts wie rückwärts; «Zurückstellen» graut ihn aus, ohne den Schritt zu verlieren, und der Verlauf hält jede Änderung fest. Wähle eine <strong>verantwortliche Person</strong>, ordne ihn einem Bereich der
          Aufgaben zu, notiere, was für diesen Anlass wichtig ist, und kommentiert gemeinsam; tippe auf die Telefonnummer, um anzurufen. Die
          <strong> Beträge</strong> (Offerte, Anzahlung, Restbetrag, Fristen) und die <strong>Dokumente</strong> (Offerte, Vertrag, Rechnung) sieht
          nur das Organisationsteam (wer das Event erstellt hat, wer den Kreis erstellt hat und dessen Organisatoren); nur es markiert «bezahlt». Es kann sie auch allen Teilnehmenden zeigen («Wer sieht Offerten…» oben in der Rubrik), die sie dann ansehen, aber nicht ändern.
          Erinnerungen: 3 Tage vor einer Anzahlung oder einem Restbetrag, und eine Nachfrage, wenn eine Offerte nach 7 Tagen nicht da ist. Das ganze
          Adressbuch öffnest du über das Menü ⋯ des Kreises (in seinen Einstellungen unter «Werkzeuge des Kreises» anzukreuzen; in einer Organisation schon da).</P>,
      },
      {
        id: 'materiel', emoji: '📦', title: 'Material', summary: 'Tontechnik, Tische, Zelte: reservieren und wissen, wer es hat',
        body: <><P><strong>Inventar</strong>: Menü ⋯ des Kreises → «Materialinventar» (in den Einstellungen des Kreises unter «Werkzeuge des Kreises» anzukreuzen; in einer Organisation schon da und gemeinsam für alle Kreise). Die Organisation erfasst jeden Gegenstand mit Menge, Aufbewahrung und Zustand; alle sehen, <strong>wo er ist</strong>: am Aufbewahrungsort oder bei wem, und die nächsten Reservierungen.</P>
          <P>Aktiviere in einem Event <strong>«Material»</strong> (Im Team vorbereiten): «Material reservieren» fragt zuerst nach den Daten für <strong>Abholung</strong> und <strong>Rückgabe</strong> (oft am Vortag und am Tag danach), dann kreuzt du alles auf einmal an: Die Daten gelten für jeden Gegenstand, für einen einzelnen kannst du sie ändern. EvLY zeigt, was an diesen Daten frei ist, und warnt, wenn etwas fehlt (anderswo schon reserviert). Beim Holen tippe auf <strong>«Ich hole es»</strong>, bei der Rückgabe auf <strong>«Zurückgebracht»</strong> mit dem Zustand (in Ordnung, beschädigt oder es fehlt etwas).</P>
          <P>Am Tag nach dem Ende nicht zurück? Die Person, die es hat, bekommt eine Erinnerung. In einer Organisation zeigt das Cockpit nicht zurückgegebenes Material, Reservierungskonflikte und was in Reparatur ist.</P></>,
      },
      {
        id: 'deroule', emoji: '🎬', title: 'Ablauf', summary: 'Das Programm des Abends, Minute für Minute',
        body: <P>Füge die Programmpunkte der Reihe nach hinzu (Empfang, Ansprache, Essen…) mit ihrer <strong>Dauer</strong>: Jeder beginnt am
          Ende des vorherigen, der erste zu Beginn des Events, und die Zeiten werden automatisch neu berechnet. Ein Programmpunkt kann auch zu
          einer <strong>bestimmten Uhrzeit</strong> beginnen: Er wird automatisch richtig eingeordnet, <strong>nacheinander</strong> (der Rest folgt
          danach) oder <strong>parallel</strong> (gleichzeitig mit anderen Punkten, ohne den Rest zu verschieben). Für jeden: Ort oder Raum, Verantwortliche (benachrichtigt, wenn ihnen ein Punkt übertragen wird oder sich Zeit oder Ort ändern, dann <strong>eine Stunde und 10 Minuten
          vorher</strong>; «Meine Programmpunkte», «Zu meinem Kalender hinzufügen» und «Kurz &amp; bündig» zeigen ihnen ihre Punkte). Jeder Punkt gehört entweder zum <strong>Programm der Gäste</strong> oder zur <strong>Vorbereitung</strong> (hinter den Kulissen, grau); «Programm kopieren» übernimmt nur das Programm der Gäste, Material und Technik, Bemerkungen; die im Einsatzplan eingeteilten Helfenden erscheinen ebenfalls. Am Abend selbst
          werden der laufende und der nächste Punkt hervorgehoben, und <strong>«+15 Min.»</strong> verschiebt alles Folgende, wenn es länger
          dauert. «Programm kopieren» liefert Zeiten und Titel zum Einfügen in das Event für die Gäste; «Ablaufplan» erstellt ein vollständiges
          PDF zum Ausdrucken für das Team und die Dienstleister.</P>,
      },
      {
        id: 'idees', emoji: '💡', title: 'Ideen', summary: 'Brainstorming in der Sitzung, die App auf einen Bildschirm projiziert',
        body: <P>Um gemeinsam Ideen zu sammeln: Projiziere EvLY, eine Person tippt, alle schauen zu und diskutieren. <strong>«Im Vollbild
          projizieren»</strong> zeigt die Themen in Spalten, in grosser Schrift, mit einem <strong>Timer</strong>: Wähle unten das Thema, tippe
          die Idee, Enter. Ziehe eine Idee mit der Maus in ein anderes Thema. Tippe eine Idee an, um die <strong>Stimmen per Handzeichen</strong>
          (+1 / −1) zu notieren, sie als ⭐ Ausgewählt, ❓ Weiter prüfen oder ✖ Verworfen zu markieren, ihr eine Farbe zu geben, sie mit einer
          ähnlichen <strong>zusammenzuführen</strong> oder, wenn die Aufgaben aktiviert sind, <strong>in eine Aufgabe umzuwandeln</strong>
          (Bereich und Verantwortliche). Doppelklick, um den Text zu korrigieren. Nach der Sitzung bleibt die Wand im Event, alle können sie auf
          dem Handy nachlesen, und «Protokoll kopieren» liefert die ausgewählten und weiter zu prüfenden Ideen nach Thema.</P>,
      },
      {
        id: 'benevoles', emoji: '🙋', title: 'Einsatzplan', summary: 'Einsätze mit Zeiten, alle tragen sich ein',
        body: <P>Der Ersteller des Events und die Organisatoren des Kreises erstellen die Einsätze (Zeit, Anzahl Personen).
          Sich eintragen heisst «Ich bin dabei». Übersicht «Es fehlen X Personen», Filter «Meine Einsätze», Warnung bei
          Überschneidungen. Erinnerung per Benachrichtigung <strong>eine Stunde vor</strong> Einsatzbeginn. Mit <strong>0 Personen</strong> erscheint die Zeile einfach im Programm (Türöffnung,
          Essen…), ohne Anmeldung. Vor Ort können die Eingetragenen (und die Organisatoren) den Einsatz
          <strong> kommentieren</strong> («es fehlt ein Verlängerungskabel»): Die Person, die ihn erstellt hat, wird
          benachrichtigt. Sie melden ihn auch als <strong>«Aufgabe erledigt»</strong>, was sie ebenfalls benachrichtigt. Das Symbol 📅 eines Einsatzes <strong>fügt ihn deinem Kalender hinzu</strong> (Handy oder Kalenderkonto), mit Zeit, Ort des Events und Link zum Einsatzplan.</P>,
      },
      {
        id: 'assemblee', emoji: '🏛️', title: 'Versammlung', summary: 'Traktanden, Vollmachten, Abstimmungen, Protokoll',
        body: <>
          <P>Für die Generalversammlung eines Vereins oder eine Vorstandssitzung. Das Datum des Events ist das der
            Versammlung; der Ersteller des Events und die Organisatoren des Kreises organisieren sie, mit freiwilligem
            Aktuar oder freiwilliger Aktuarin.</P>
          <L items={[
            <><strong>Vorher</strong>: Traktanden (Information, Abstimmung, Wahl) mit Dokumenten, Einladung (App,
              Benachrichtigung, E-Mail), <strong>Vollmachten</strong> an ein anderes Mitglied.</>,
            <><strong>Einstellungen</strong>: stimmberechtigte Mitglieder (Passivmitglieder abwählen), Quorum,
              <strong>hybride</strong> Versammlung (Teilnahme online).</>,
            <><strong>Anwesenheit</strong>: Bei der Eröffnung zeigt „Code gross anzeigen“ den Saalcode und einen QR-Code für die
              Leinwand. Alle melden sich mit dem Code oder dem QR-Code an; die Organisation hakt alle ohne Handy in der
              Anwesenheitsliste ab (noch nicht Gemeldete zuerst, Suche). <strong>Ohne Handy</strong> stimmt jemand auf dem Gerät der
              Organisation ab („Jemanden auf diesem Gerät abstimmen lassen“, die Stimme bleibt geheim). Ein Mitglied <strong>ohne EvLY</strong> wird in der Anwesenheitsliste von Hand hinzugefügt.</>,
            <><strong>Während</strong>: Nur als anwesend Eingetragene stimmen ab, einmal für sich und einmal pro Vollmacht.
              Quorum live, <strong>geheime</strong> oder offene Abstimmungen, einfaches, absolutes oder Zweidrittelmehr,
              Wahlen, Beschlüsse per Akklamation.</>,
            <><strong>Danach</strong>: PDF-Protokoll (Anwesende, Vollmachten, Ergebnisse, Gewählte), bei Schluss an den
              Ersteller des Events gesendet. Bewahre es auf: Das Event wird an seinem Enddatum gelöscht.</>,
          ]} />
          <P>Bei geheimer Abstimmung kann niemand wissen, wer wie gestimmt hat. Massgebend sind die Statuten des Vereins.</P>
        </>,
      },
      {
        id: 'cagnotte', emoji: '🐷', title: 'Geschenkkasse', summary: 'Ein gemeinsames Geschenk, Ideen und Abstimmungen',
        body: <P>Für wen, Ziel, vorgeschlagener Betrag, Zahlungsweise. Alle geben ihren Beitrag an und dann «Ich habe
          bezahlt»; der Organisator hakt «Erhalten» ab. Den Betrag jeder Person sieht nur der Organisator. Geschenkideen mit
          Abstimmung. Kein Geld läuft über EvLY. Denk daran, das Event vor der gefeierten Person zu verstecken
          («Verstecken vor…», «Es ist eine Überraschung»).</P>,
      },
      {
        id: 'album', emoji: '📸', title: 'Erinnerungsalbum', summary: 'Alle Fotos vom Abend, ohne Konto',
        body: <P>Im Tab Infos eines Events tippt die Person, die das Event erstellt hat, oder jemand aus dem Organisationsteam des Kreises auf «Erinnerungsalbum öffnen». Danach erhalten alle den Link oder scannen den QR-Code auf dem Plakat («Plakat erstellen»: ein A4-Plakat mit dem Titel des Anlasses und einem grossen QR-Code, zum Herunterladen, Ausdrucken für die Tische und den Eingang oder zum Projizieren) und fügen ihre Fotos ohne Konto und ohne App hinzu: Der Vorname wird einmal gefragt, mehrere Fotos gehen auf einmal. Alle sehen das Album, vergeben Herzen, öffnen die Fotos gross und speichern sie: <strong>«Die neuen Fotos speichern»</strong> lässt die eigenen und die auf dem Gerät schon gespeicherten weg (mit einem grünen Häkchen markiert), die Knöpfe «Alle · Robert · Ich …» zeigen die Fotos einer oder mehrerer Personen (einmal tippen wählt die Person aus, nochmals tippen wieder ab), und mit «Fotos auswählen» kreuzt du die gewünschten an (am Computer als ZIP). Alle können ihre eigenen Fotos entfernen; das Organisationsteam kann jedes Foto ausblenden oder entfernen und einen neuen Link erstellen. Das Album bleibt 7 Tage nach dem Anlass verfügbar (auch wenn das Event gelöscht wird): Die Teilnehmenden werden 3 Tage vor dem Löschen benachrichtigt. Während dieser 7 Tage findest du das Album auch oben in der Spalte des Kreises und unter «Alle meine Events» (Bereich «Erinnerungsalben»), wenn du dabei warst. Auf der Seite des Albums kann die Organisation das <strong>Herunterladen ausschalten</strong> (die Gäste schauen nur; ein Bildschirmfoto bleibt möglich) oder das <strong>Album löschen</strong>. <strong>Ohne Event</strong>: Die Seite www.evly.ch/nouvel-album (auch auf der Anmeldeseite verlinkt) eröffnet ein Album mit nur einem Namen und einem Datum, auch ohne Konto — 100 Fotos, Löschung 3 Tage nach dem Fest; mit einem kostenlosen Konto 600 Fotos und 7 Tage, mit demselben Link. <strong>„Den Film vom Abend erstellen“</strong> (ab 3 Fotos) macht einen kurzen Hochformat-Clip aus den beliebtesten Fotos (ohne die Namen der Personen, die sie aufgenommen haben), mit Musik nach Wahl oder ohne, zum Speichern oder Teilen; er entsteht auf dem Handy, nichts wird übertragen.</P>,
      },
      {
        id: 'capsule', emoji: '⏳', title: 'Zeitkapsel', summary: 'Erinnerungen, die sich in einem Jahr öffnen',
        body: <P>In den Funktionen des Events einschalten (Feiern und schenken). Wer das Event erstellt hat, wählt das Öffnungsdatum (in 1 Jahr
          oder ein anderes Datum im folgenden Jahr). Während des Events und bis 7 Tage nach seinem Ende legt jede Person eine Nachricht, ein
          Foto oder eine Sprachnachricht hinein: Niemand sieht die der anderen. Alle werden bei der Erstellung und am Vortag des Einsendeschlusses benachrichtigt; dann versiegelt sich die Kapsel von selbst
          (wer sie erstellt hat, kann sie auch «Jetzt versiegeln»). Sie erscheint in der Spalte des Kreises unter «Zeitkapseln». Am grossen Tag wird die
          ganze Gruppe benachrichtigt und öffnet sie gemeinsam, Erinnerung für Erinnerung, im Kreis (die Kapsel bleibt, auch wenn das Event
          gelöscht ist). 30 Tage nach dem Öffnen wird sie gelöscht: Speichere deine Lieblingsfotos. «Sehen wir uns wieder?» schlägt ein neues Event vor.</P>,
      },
      {
        id: 'mystere', emoji: '🔍', title: 'Mystery-Event', summary: 'Ein geheimes Ziel, nach und nach enthüllt',
        body: <P>«Erstellen › Mit einer Vorlage starten › Mystery-Event». Die Gäste sehen nur den öffentlichen Titel («Samstag gehen wir aus. Punkt.»), die
          Uhrzeit und den Treffpunkt; der echte Titel und der echte Ort bleiben geheim. In der Rubrik Mystery bereitet die Person, die das Event erstellt hat (nur sie),
          Hinweise vor, die sich zu ihrer Zeit mit einer Benachrichtigung von selbst enthüllen, und wählt Komplizen, die alles sehen. Die
          Gäste wetten auf das Ziel. Zur Enthüllung (spätestens beim Beginn des Events) erscheinen der echte Titel und Ort für alle, mit den
          Wetten aller. «Jetzt alles enthüllen» zieht den Moment vor, zum Beispiel bei Regen.</P>,
      },
      {
        id: 'pere-noel', emoji: '🎅', title: 'Wichteln', summary: 'Auslosung und anonyme Geschenke',
        body: <P>Das Datum des Events ist der Tag des Geschenkaustauschs. Alle notieren ihre Wünsche (oder «kein besonderer
          Wunsch»), der Organisator startet die Auslosung. Du kennst nur die Person, die du beschenkst; zwei anonyme Chats
          erlauben Fragen. Auflösung ab dem Tag des Austauschs.</P>,
      },
      {
        id: 'quiz', emoji: '🧠', title: 'Quiz', summary: 'Live-Fragen, Bonus für Schnelligkeit',
        body: <P>Eine Person bereitet Multiple-Choice-Fragen vor (2 bis 4 Antworten, Foto optional) und leitet das Quiz, ohne mitzuspielen. Nach dem Start erscheint jede Frage gleichzeitig auf allen Handys: Je schneller die Antwort, desto mehr Punkte (höchstens 1000). Wenn alle geantwortet haben oder die Zeit abgelaufen ist: richtige Antwort und Rangliste. Die Spielleitung geht zur nächsten Frage. Option <strong>Saalbildschirm</strong>: ein Link für Fernseher oder Beamer.</P>,
      },
      {
        id: 'killer', emoji: '🎯', title: 'Killer', summary: 'Ein Ziel, ein Gegenstand, ein Ort',
        body: <P>Alle erhalten heimlich ein Ziel, einen Gegenstand und einen Ort: Bring dein Ziel dazu, den Gegenstand an
          diesem Ort in die Hand zu nehmen, ohne Verdacht zu erregen. «Ich habe mein Ziel erwischt», das Ziel bestätigt, und
          du übernimmst seine Mission. Wer zuletzt übrig bleibt, gewinnt. Spielt respektvoll und sicher.</P>,
      },
      {
        id: 'mot-piege', emoji: '🗣️', title: 'Das Fallenwort', summary: 'Jemanden ein geheimes Wort sagen lassen',
        body: <P>Alle müssen ihr Ziel dazu bringen, ein geheimes Wort zu sagen, ohne aufzufliegen. Das Ziel bestätigt oder
          entlarvt die Person. Modus Punkte (Live-Rangliste, Ende zur gewählten Zeit) oder Elimination.</P>,
      },
      {
        id: 'equipes', emoji: '🏆', title: 'Teams und Turnier', summary: 'Ausgeglichene Auslosung, Meisterschaft oder K.-o.',
        body: <P>Auslosung der Teams (2 bis 8, auf Wunsch nach Niveau ausgeglichen), dann Meisterschaft oder K.-o.-System.
          Der Organisator trägt die Resultate ein, die Rangliste berechnet sich von selbst. In der Meisterschaft wählst du, wie oft jedes Team gegen die anderen spielt (1-, 2- oder 3-mal: bei 2 Teams eine Serie über 3 Runden); alle Spieltage werden auf einmal erstellt, der laufende steht oben und gespielte klappen sich ein. «Spieltag hinzufügen» startet eine Revanche oder entscheidet einen Gleichstand. Wer ohne App mitspielt, wird in den Einstellungen der Auslosung mit dem Vornamen hinzugefügt.</P>,
      },
      { id: 'points', emoji: '🎲', title: 'Punktezähler', summary: 'Gesellschaftsspiele: Runden, Ziele, Rangliste des Abends',
        body: <P>Ein Spiel pro Gesellschaftsspiel: Gib seinen Namen ein (Skyjo, Uno, Belote oder 6 nimmt! stellen sich von selbst ein). Die Spieler: die Teilnehmenden, die Teams aus «Teams» oder Vornamen, von Hand hinzugefügt für alle ohne App. Zwei Arten zu zählen: <strong>Spiel in Runden</strong> (eine Tabelle, das Total rechnet sich selbst) oder <strong>schneller Zähler</strong> (+ / −, oder auf einen Punktestand tippen, um viele Punkte auf einmal hinzuzufügen). Die meisten oder die wenigsten Punkte gewinnen, und ein Ziel (oder eine Grenze) beendet das Spiel von selbst. <strong>Nur die zählende Person</strong> (wer das Spiel erstellt) trägt Punkte ein; sie kann das Zählen übergeben. Alle sehen die Rangliste live, auch im <strong>Grossbild</strong> auf dem Fernseher. «Nochmal spielen» startet neu, und die <strong>Rangliste des Abends</strong> gibt den drei Ersten jedes beendeten Spiels 3, 2 und 1 Punkte.</P>,
      },
    ],
  },
  {
    title: 'Auf dem Laufenden bleiben',
    topics: [
      {
        id: 'notifications', emoji: '🔔', title: 'Benachrichtigungen und Glocke', summary: 'App, Handy, E-Mail: du entscheidest',
        body: <>
          <P>Menü ☰ → <strong>«Benachrichtigungen»</strong>: Benachrichtigungen auf dem Handy, E-Mails oder beides;
            Wochenübersicht; PDF-Zusammenfassung vor dem Löschen deiner Events.</P>
          <P>Die <strong>Glocke</strong> 🔔 unten in der Liste der Kreise sammelt, was du noch nicht gesehen hast,
            Einladungen und Beitrittsanfragen. Automatische Erinnerungen: am Vortag eines Events, vor dem Ende einer
            Terminumfrage, eine Stunde vor einem Einsatz.</P>
          <P>In der Glocke zeigt jedes Event, was passiert ist („3 neue Nachrichten von @emma“, neue Antworten …), und ein
            oranger Knopf pro Bereich öffnet ihn direkt. Im Event ist alles, was sich seit deinem letzten Besuch geändert hat,
            <strong>orange umrandet</strong> und mit „Neu“ markiert (Nachrichten, Mitglieder, Abstimmungen, Ausgaben, Fahrten,
            Fotos, Aufgaben, Einsätze); beim nächsten Besuch ist wieder alles normal.</P>
        </>,
      },
      {
        id: 'silence', emoji: '🔕', title: 'Stummschalten', summary: 'Ein Event oder einen ganzen Kreis stummschalten',
        body: <P>Tippe auf die Glocke auf der Karte eines Events (neben deiner Antwort) oder oben in der Liste der Events eines
          Kreises: keine Benachrichtigung und keine E-Mail mehr für dieses Event oder Kreis. Die orangen Punkte bleiben.
          Trotzdem kommen durch: Erwähnungen, Erinnerungen an Einsätze, ein frei gewordener Platz auf der Warteliste und die
          Eröffnung einer Abstimmung an einer Versammlung.</P>,
      },
    ],
  },
  {
    title: 'Regeln und Organisation',
    topics: [
      {
        id: 'roles', emoji: '👑', title: 'Rollen und Entscheidungen', summary: 'Ersteller, Organisatoren, Mehrheitsentscheide',
        body: <L items={[
          <><strong>Ersteller des Kreises</strong>: verwaltet den Kreis und ernennt die <strong>Organisatoren</strong> (Mitgliederliste).</>,
          <><strong>Organisatoren</strong>: verwalten den Kreis mit ihm (Einstellungen, Anfragen, reservierte Events), ändern
            aber keine Events anderer und löschen den Kreis nicht.</>,
          <><strong>Ersteller eines Events</strong>: bearbeitet sein Event und dessen Einstellungen.</>,
          <>Wer ein Event erstellt hat, und die Organisatoren können <strong>jemanden aus einem Event entfernen</strong> (Bereich
            Mitglieder); die erstellende Person und die Organisatoren können <strong>jemanden aus dem Kreis entfernen</strong> (Fenster Mitglieder).</>,
          <>Standardmässig nehmen die <strong>Organisatoren</strong> neue Mitglieder auf, und nur wer den Kreis oder das Event <strong>erstellt</strong> hat, kann ihn löschen; stattdessen kann eine Mehrheitsabstimmung gewählt werden.</>,
        ]} />,
      },
      {
        id: 'parametres', emoji: '⚙️', title: 'Erweiterte Einstellungen', summary: 'Für Vereine, Clubs, Unternehmen',
        body: <L items={[
          <>Kreis: Aufnahme (Abstimmung, Organisatoren, frei), Erstellen von Events und Umfragen (alle oder Organisatoren),
            Löschen (Abstimmung oder nur Ersteller).</>,
          <>Event: Funktionen des Events, wer Daten und Ort ändert, wer die wichtigen Infos ändert, Löschen.</>,
          <>Für alle sichtbar (Einstellungssymbol); ein Verlauf hält die Änderungen am Kreis fest.</>,
        ]} />,
      },
    ],
  },
  {
    title: 'Organisationen (Vereine)',
    topics: [
      {
        id: 'org-creer', emoji: '🏛️', title: 'Organisation erstellen', summary: 'Alle Gruppen eines Vereins zusammenbringen',
        body: <><P>Für Vereine mit mehreren Ebenen (Pfadi, Clubs, Chöre…). Eine Organisation vereint mehrere Kreise mit Rollen und Rechten. Wenn du zu keiner Organisation gehörst, ändert sich für dich nichts.</P>
          <P>Das Erstellen ist nur nach Freischaltung möglich: Schreib an info@evly.ch. Danach <strong>«+ Erstellen» › «Organisation erstellen»</strong>: der Name, eine Vorlage (Jugend, Sportverein, Chor, Verein mit Vorstand oder Leer), dann Rollen, Einheiten und Teams, alles änderbar. EvLY erstellt alle Kreise auf einmal.</P>
          <P>Damit Mitglieder beitreten, gib jedem den <strong>Code seines Teams</strong>, sichtbar über das Zahnrad des Blocks. Die Verantwortlichen bestätigen die Anfragen, und die Person erhält die für dieses Team vorgesehene Rolle.</P></>,
      },
      {
        id: 'org-cercles', emoji: '🧩', title: 'Einheiten, Teams und automatische Gruppen', summary: 'Wie die Kreise geordnet sind',
        body: <><L items={[<><strong>Einheiten</strong>: die Arbeitsgruppen der Leitung (Finanzen, Material…).</>, <><strong>Teams</strong>: die Mitgliedergruppen mit ihrer Rolle beim Eintritt (Elternteil, Jugendliche, Spieler…).</>, <><strong>Automatische Gruppen</strong>: normale Kreise, deren Liste EvLY führt. Wer zur verantwortlichen Person ernannt wird, kommt von selbst hinein und geht wieder, wenn die Rolle endet.</>]} />
          <P>Unter «Meine Kreise» sind die Kreise einer Organisation in einem <strong>aufklappbaren Block</strong> vereint. Die Option «Immer dieselbe Reihenfolge» (Zahnrad, Tab Kreise) behält für alle die gewählte Reihenfolge; Administratoren ändern sie mit den Pfeilen ↑ ↓.</P></>,
      },
      {
        id: 'org-roles', emoji: '🔑', title: 'Rollen und Rechte', summary: 'Wer erstellen, schreiben, einladen darf',
        body: <><P>Im Zahnrad zeigt der Tab <strong>Rechte</strong>, was jede Rolle darf: Event oder Umfrage erstellen, im Chat eines Events schreiben, Dateien hinzufügen, den Einsatzplan verwalten, Externe einladen, Beträge sehen, Ankündigungen senden, Mitglieder verwalten, allen Kreisen beitreten. Nur die Administratoren der Organisation sehen ihn. Neue Rollen fügst du unten im Tab Rechte hinzu.</P>
          <P>Die Rolle hängt vom Kreis ab: Man kann bei den Blauen Gruppenleiter und bei den Grünen Elternteil sein. Um eine Gruppenleitung zu ernennen oder eine andere Rolle zu geben: Zahnrad, Tab <strong>Personen</strong>, Person antippen und beim Kreis die Rolle wählen. Sie muss zuerst mit dem Code einem Kreis der Organisation beigetreten sein. Die Rolle lässt sich auch beim Annehmen der Anfrage wählen. Im selben Tab fügst du sie einem Team hinzu, entfernst sie und stellst die Leitung zusammen. Verantwortliche und Leitung sehen auch den Nachnamen der Mitglieder.</P>
          <P><strong>Leitung</strong>: Mit «Beitreten» kommt man ohne Code in jeden Kreis. Man ist dort stummgeschaltet, erscheint als Mitglied und stimmt an Versammlungen dieses Kreises nicht ab.</P>
          <P><strong>Diskussion</strong>: In den Einstellungen jedes Kreises wählst du die Rollen, die schreiben dürfen. Verantwortliche und Leitung schreiben immer.</P></>,
      },
      {
        id: 'org-admins', emoji: '🛡️', title: 'Admins, Leitung und Austritte', summary: 'Wer verwaltet, und wie man geht',
        body: <><P><strong>Admins</strong>: Sie regeln Rollen, Rechte und die Leitung (Zahnrad › Tab <strong>Personen</strong>). Ein Admin ernennt allein einen anderen, die übrigen werden benachrichtigt. Um einen <strong>abzusetzen</strong>, braucht es die Mehrheit der anderen Admins, mindestens 2 Stimmen; wer seit weniger als 7 Tagen Admin ist, stimmt nicht ab, und die betroffene Person wird benachrichtigt. Ohne Mehrheit verfällt der Antrag nach 14 Tagen. Der Verlauf hält jede Änderung fest. Bei einer Blockade schreib an info@evly.ch.</P>
          <P><strong>Leitung</strong>: Ein Admin fügt Personen hinzu oder entfernt sie. Die Gruppe der Leitung ist eine <strong>automatische Gruppe</strong>: Man kann sie nicht direkt verlassen, man würde sofort wieder hinzugefügt. Zum Austreten: Zahnrad › <strong>Mein Platz in der Organisation</strong> › «Leitung verlassen».</P>
          <P><strong>Gehen</strong>: «Organisation verlassen» (Menü ⋯ eines ihrer Kreise oder Mein Platz in der Organisation) führt aus allen ihren Kreisen. Ein Admin kann auch jemanden im Tab Personen aus der Organisation entfernen, aber nie einen anderen Admin ohne Abstimmung. Der letzte Admin muss zuerst einen anderen ernennen.</P></>,
      },
      {
        id: 'org-pourqui', emoji: '🎯', title: '«Für wen?»', summary: 'Ein Event oder eine Umfrage für mehrere Gruppen',
        body: <><P>Beim Erstellen eines Events oder einer Terminumfrage sehen berechtigte Personen die Zeile <strong>«Für wen?»</strong>: die ganze Organisation oder bestimmte Teams, Einheiten und Gruppen. Man kann auch Rollen in den Teams wählen, zum Beispiel «Orange + Gruppenleiter»: Die Eltern sehen dann nichts. EvLY zeigt, wie viele Personen betroffen sind.</P>
          <P>Wer in mehreren gewählten Kreisen ist, sieht das Event nur einmal und stimmt nur einmal ab. Wer später dazukommt oder die Rolle wechselt, sieht, was ihn betrifft. Bei mehreren Kreisen ist die Teilnehmerliste standardmässig der Organisation vorbehalten (änderbar unter Regeln).</P>
          <P>Die Leitung kann alle Kreise wählen, Verantwortliche ihre Teams.</P></>,
      },
      {
        id: 'org-annonce', emoji: '📣', title: 'Ankündigungen', summary: 'Eine Nachricht in mehreren Diskussionen',
        body: <><P>Das <strong>Megafon</strong> des Blocks sendet dieselbe Nachricht in die Diskussion jedes gewählten Kreises, auch dort, wo Mitglieder nur lesen. Sie erscheint eingerahmt, mit dem Namen der Organisation.</P>
          <P>Alle erhalten nur eine Benachrichtigung, und die Stummschaltung wird respektiert. Wie jede Diskussionsnachricht verschwindet die Ankündigung nach 3 Monaten: Für dauerhafte Infos nimm besser ein Event. Eine deaktivierte Diskussion erhält sie nicht, und du siehst welche. Rollen lassen sich nicht wählen, denn der ganze Kreis liest die Diskussion.</P>
          <P>Im selben Fenster findest du deine letzten Ankündigungen, um sie überall zu bearbeiten oder zu löschen.</P></>,
      },
      {
        id: 'org-cockpit', emoji: '🧭', title: 'Cockpit der Organisation', summary: 'Alles auf einen Blick (Leitung)',
        body: <><P>Schaltfläche <strong>«Cockpit»</strong> im Block der Organisation, für Leitung und Administration. <strong>Zu erledigen</strong>: Beitrittsanfragen, Teams ohne Verantwortliche, Personen ohne Rolle, Umfragen, die enden, nahe Events, bei denen die Hälfte nicht geantwortet hat. <strong>Agenda</strong> der nächsten 14 Tage: Antworten, Plätze, Warteliste, offene Einsätze, Versammlungen.</P>
          <P><strong>Teams</strong>: Mitglieder, kommende Events, Antwortquote und ein Punkt (grün aktiv, orange im Blick behalten, rot ruhig). Dann die letzten Ankündigungen und überfällige Aufgaben. Ein Tipp auf eine Zeile öffnet das Event oder den Kreis.</P>
          <P>Nur Events, die du schon siehst, und Zahlen pro Team: keine Überwachung einzelner Personen. Eine <strong>Zusammenfassung jeden Montag per E-Mail</strong> fasst das Wichtigste zusammen; abwählbar unten im Cockpit.</P></>,
      },
    ],
  },
  {
    title: 'Erinnerungen festhalten',
    topics: [
      {
        id: 'trace', emoji: '📸', title: 'Story, Kalender, Zusammenfassung', summary: 'Erinnerungen und Dokumente zum Behalten',
        body: <L items={[
          <><strong>Story</strong>: ein Erinnerungsbild (Titel, Datum, Ort, Anwesende) mit einem Foto deiner Wahl.</>,
          <><strong>Kalender</strong>: füge das Event deinem Kalender hinzu (.ics-Datei).</>,
          <><strong>Übersicht</strong> (Ersteller des Events und Organisatoren): ein PDF mit Infos, Teilnehmenden, Warteliste, Einsatzplan, Ausgaben, Abstimmungen, Ergebnissen der Versammlung und der beendeten Spiele, Geschenkkasse (nicht der Chat).</>,
          <><strong>Änderungsverlauf</strong>: Menü des Events.</>,
        ]} />,
      },
      {
        id: 'suppression', emoji: '⏳', title: 'Automatisches Löschen', summary: 'Ein Event verschwindet 24 Std. nach seinem Ende',
        body: <P>An seinem Enddatum wird ein Event <strong>«Beendet»</strong>: Er bleibt <strong>24 Stunden nur zum Ansehen</strong> sichtbar und
          wird dann mit seinem ganzen Inhalt gelöscht (das ist gewollt, EvLY bleibt schlank). In diesen 24 Std.: Lade die Fotos, die
          Zusammenfassung oder das Protokoll herunter; wer «Ich bin dabei» geantwortet hat, wird 4 Std. vor dem Löschen benachrichtigt.
          Dauert der Anlass länger? Verschiebe das Enddatum unter «Bearbeiten». Die verbleibende Zeit steht in der Ansicht (⏳).</P>,
      },
    ],
  },
  {
    title: 'Dein Konto',
    topics: [
      {
        id: 'hors-ligne', emoji: '📵', title: 'Ohne Netz', summary: 'Dein Event bleibt lesbar, im Chalet wie in der Tiefgarage',
        body: <>
          <P>EvLY speichert auf deinem Telefon die letzte Fassung dessen, was du angesehen hast: deine Kreise, deine Events, ihre Infos, die
            letzten Chatnachrichten, deine Aufgaben, den Ablauf, die Fahrten. Ohne Netz findest du sie wieder, mit einem Hinweis «Keine
            Verbindung», der sagt, von wann diese Infos sind.</P>
          <P>Für deine <strong>Events der nächsten 3 Tage</strong> («Ich bin dabei» oder «Vielleicht») wird alles im Voraus gespeichert, auch
            wenn du sie nicht geöffnet hast: Adresse, Zeit, wichtige Infos (Türcode…), deine Fahrt, deine Einsätze und Aufgaben, das Plakat.</P>
          <P>Ohne Netz kann nichts geändert oder gesendet werden: Das machst du, wenn das Netz zurück ist, EvLY aktualisiert sich von selbst.
            Diese Kopien werden gelöscht, wenn du dich abmeldest.</P>
        </>,
      },
      {
        id: 'photos', emoji: '🖼️', title: 'Profilfoto und Foto des Kreises', summary: 'Dein Gesicht und das deiner Gruppe',
        body: <>
          <P><strong>Profilfoto</strong>: Menü ☰ → <strong>Mein Profil</strong> → «Foto hinzufügen». Zieh das Foto für den
            Ausschnitt, zoom mit zwei Fingern. Es ersetzt überall deine Initialen: Chat, Mitglieder, Abstimmungen… Nur Personen,
            mit denen du einen Kreis oder ein Event teilst, sehen es.</P>
          <P><strong>Foto des Kreises</strong>: Die Person, die den Kreis erstellt hat, und die Organisatoren fügen es in den
            Einstellungen des Kreises hinzu (⚙︎). Es erscheint als Banner oben auf der Karte des Kreises und über seiner Liste der Events.</P>
          <P>Tipp auf das Avatar einer Person, um ihr Foto gross zu sehen. Ein anstössiges Foto? <strong>Foto melden</strong>{' '}
            (in ihrem Profil oder in den Einstellungen des Kreises): Das Team von EvLY prüft es und kann es entfernen. Die Fotos
            werden in der Schweiz gespeichert, ohne GPS-Standort.</P>
        </>,
      },
      {
        id: 'compte', emoji: '👤', title: 'Konto, Apps und Vorschläge', summary: 'Profil, Apps, eine Idee vorschlagen',
        body: <>
          <P>Menü ☰ unten links: <strong>Mein Profil</strong> (Vorname, Nachname, E-Mail), Passwort, Benachrichtigungen,{' '}
            <strong>Eine Verbesserung vorschlagen</strong> (und die Antwort verfolgen), Löschen des Kontos. Die anderen
            Mitglieder sehen deinen Vornamen und dein Pseudonym, nie deinen Nachnamen (ausser im Protokoll einer
            Versammlung).</P>
          <P><strong>Sprache</strong>: EvLY gibt es auf Französisch, Deutsch, Italienisch und Englisch. Ändere sie unter{' '}
            <strong>Mein Profil</strong>; E-Mails und Benachrichtigungen folgen deiner Sprache.</P>
          <P><strong>Handy verloren?</strong> Öffne auf einem anderen Gerät <strong>Mein Profil</strong> →{' '}
            «Auf allen Geräten abmelden»: Alle anderen Sitzungen werden beendet und erhalten keine Benachrichtigungen mehr.
            Auch eine Passwortänderung (oder «Passwort vergessen») meldet sie ab. Sonst bleibt eine Sitzung 30 Tage nach
            deiner letzten Nutzung offen.</P>
          <P>EvLY gibt es auch als <strong>App für iPhone und Android</strong>, mit Benachrichtigungen auf dem Handy. Alles
            aktualisiert sich live; ein Band schlägt das Neuladen vor, wenn eine neue Version online ist.</P>
        </>,
      },
      {
        id: 'limites', emoji: '📏', title: 'Grenzen', summary: 'Dateien, Dauer, Kreise, Pseudonym',
        body: <L items={[
          'Dateien: 10 MB pro Datei, 200 MB pro Event.',
          'Ein Event dauert höchstens 3 Wochen.',
          'Höchstens 20 erstellte Kreise pro Person.',
          'Pseudonym: Buchstaben ohne Akzente, Ziffern und _ (2 bis 24 Zeichen), Gross- und Kleinschreibung egal.',
        ]} />,
      },
    ],
  },
];

const summary: GuideText['summary'] = [
  { emoji: '👥', text: <>Ein <strong>Kreis</strong> für jede Gruppe, ein <strong>Event</strong> für jeden Anlass, ein Chat pro Event.</> },
  { emoji: '✋', text: <>Alle antworten <strong>dabei / vielleicht / abwesend</strong>; Warteliste, wenn es voll ist.</> },
  { emoji: '🗳️', text: <>Gemeinsam entscheiden: <strong>Termine</strong>, Umfragen, <strong>Match</strong>, Rad <strong>Wer ist dran?</strong></> },
  { emoji: '🚗', text: <>Sich organisieren: <strong>Fahrten</strong>, <strong>wer bringt was</strong>, <strong>Ausgaben</strong>, <strong>Einsatzplan</strong>.</> },
  { emoji: '🏛️', text: <>Vereine halten ihre <strong>Versammlung</strong> ab: Abstimmungen, Vollmachten, Protokoll.</> },
  { emoji: '🎉', text: <>Spass haben: <strong>Quiz</strong>, <strong>Geschenkkasse</strong>, <strong>Wichteln</strong>, <strong>Killer</strong>, <strong>Fallenwort</strong>, <strong>Turnier</strong>.</> },
  { emoji: '⏳', text: <>Ein Event <strong>verschwindet 24 Std. nach seinem Ende</strong> (dazwischen nur zum Ansehen): Sichere Fotos, Übersicht oder Protokoll.</> },
];

const de: GuideText = {
  title: 'Anleitung',
  subtitle: 'Zuerst das Wichtigste, dann jede Funktion im Detail',
  briefTitle: 'EvLY in Kürze',
  tocTitle: 'Inhalt',
  close: 'Schliessen',
  summary,
  groups,
};
export default de;
