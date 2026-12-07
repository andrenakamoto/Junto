import { L, P, type Group, type GuideText } from './parts';

// Guida all'uso in italiano
const groups: Group[] = [
  {
    title: 'Le basi',
    topics: [
      {
        id: 'discussion', emoji: '💬', title: 'Discussione del Cerchio', summary: "Parlare tra un'uscita e l'altra, senza mescolare tutto",
        body: <>
          <P>Ogni Cerchio può avere la sua <strong>Discussione</strong>: la scheda «💬 Discussione» in cima all'elenco degli eventi. Lì si parla di
            tutto ciò che non è ancora un'uscita («Qualcuno è libero sabato?»). I messaggi <strong>scompaiono dopo 7 giorni</strong> (in un’Organizzazione dopo 3 mesi, le foto dopo 1 mese):
            ciò che conta va in un evento.</P>
          <P><strong>Fare un evento</strong> sotto un messaggio apre «Crea un evento» con quel messaggio come titolo. Reazioni, foto e menzioni
            @pseudo come nella chat di un evento.</P>
          <P>Chi ha creato il Cerchio e gli organizzatori scelgono nelle impostazioni del Cerchio: <strong>Aperta</strong> (tutti scrivono),{' '}
            <strong>Annunci</strong> (scrivono solo loro, gli altri reagiscono) o <strong>Disattivata</strong>. Notifiche: un punto
            arancione e un push a ogni messaggio (in Notifiche puoi limitarle ai messaggi in cui sei menzionato/a).</P>
        </>,
      },
      {
        id: 'vocabulaire', emoji: '🧭', title: 'Cerchio, evento, Chat', summary: 'Le tre parole da conoscere',
        body: <>
          <P>Un <strong>Cerchio</strong> è il tuo gruppo: amici, famiglia, colleghi, club, associazione. Un{' '}
            <strong>Evento</strong> è un evento preciso in un Cerchio («Pizza venerdì?», «Tombola annuale»). Ogni evento ha la
            sua <strong>Chat</strong> e le sue sezioni: un compleanno e un aperitivo non si mescolano mai.</P>
          <P>A sinistra: <strong>«+ Crea»</strong> (un evento, un sondaggio di date, un Cerchio o unirsi a un Cerchio), poi{' '}
            <strong>«Tutti i miei eventi»</strong> (per data, in elenco o in <strong>calendario</strong>), «Scopri» e i tuoi Cerchi.
            Cerchi ed eventi di un Cerchio sono ordinati per ultima attività.</P>
        </>,
      },
      {
        id: 'cercle', emoji: '👥', title: 'Creare, unirsi, invitare in un Cerchio', summary: 'Codice d’accesso, link, codice QR o invito',
        body: <>
          <P><strong>«Crea un Cerchio»</strong> sotto «I miei Cerchi» (nome, descrizione, colore). <strong>«Unisciti a un
            Cerchio»</strong> con il suo <strong>codice d’accesso</strong>, un link o un codice QR. Se hai già un account,
            un membro può anche invitarti con pseudonimo o email: l’invito arriva nella campanella 🔔.</P>
          <P>A seconda del Cerchio, una richiesta è accettata dagli <strong>organizzatori</strong> (per impostazione
            predefinita), con un voto a maggioranza dei membri o subito. In modalità voto nessuno può rifiutare da solo.</P>
          <P>La lista dei membri si apre toccando «N membri» sul Cerchio o il pulsante <strong>«Membri»</strong> in cima ai suoi eventi (le altre azioni del Cerchio sono nel menu ⋯): chi è online,
            ruoli, pulsante «Invita».</P>
        </>,
      },
      {
        id: 'contacts', emoji: '📇', title: 'I miei contatti', summary: 'Tutte le persone dei tuoi Cerchi, in un solo posto',
        body: <>
          <P>Il pulsante <strong>«Contatti»</strong> (nel menu ☰ in fondo all'elenco dei Cerchi) riunisce tutte le persone con cui
            condividi un Cerchio, con i Cerchi in comune. Cerca per nome o pseudo; toccando un Cerchio lo apri.</P>
          <P>Toccando una persona si apre la sua <strong>scheda</strong>: Cerchi e evento in arrivo in comune, <strong>«Fare un evento»</strong>{' '}
            in un Cerchio in comune e <strong>«Invita»</strong> in uno dei tuoi altri Cerchi. La stessa scheda si apre toccando un avatar
            (membri, chat).</P>
          <P>In «Invita» di un Cerchio, <strong>«Tra i miei contatti»</strong> propone i membri dei tuoi altri Cerchi: selezionali e
            invitali tutti insieme. Vedi solo persone che vedi già nei tuoi Cerchi (nome e pseudo); le persone nascoste non
            compaiono.</P>
        </>,
      },
      {
        id: 'decouvrir', emoji: '🧭', title: 'Scopri', summary: 'Le uscite vicino a te, e andarci insieme',
        body: <>
          <P>Il pulsante <strong>«Scopri»</strong> (accanto a «Tutti i miei eventi») mostra gli eventi dei prossimi 14 giorni e delle
            <strong> idee per uscire</strong> (escape game, bowling, musei, ristoranti per cucina…) in tutta la <strong>Svizzera</strong> e in <strong>Francia</strong> (in Francia, le idee per uscire di una zona guardata per la prima volta arrivano dopo qualche minuto).
            Scegli il luogo (una città, un paese o «Vicino a me») e il raggio (10, 25 o 50 km), filtra per giorno o categoria, oppure cerca una parola («salsa», «concerto»…). Il pulsante <strong>«Mappa»</strong> mostra tutto sulla mappa (swisstopo in Svizzera, IGN in Francia); tocca uno spillo per vedere il luogo. Anche su un luogo, «Andarci con un Cerchio» propone un evento (la data la scegli tu).</P>
          <P>Su un evento, <strong>«Andarci con un Cerchio»</strong> apre un evento già compilato (titolo, data, luogo, link) nel
            Cerchio che preferisci; <strong>«Più info»</strong> apre il sito dell’organizzatore o dell’agenda da cui proviene l’annuncio.</P>
          <P>Gli annunci provengono da agende pubbliche (per esempio quella della Città di Ginevra) e dal team di EvLY.
            <strong> Possono contenere errori</strong>: verifica sempre sul sito dell’organizzatore e usa «Segnala un errore» se
            qualcosa non va. Scopri è visibile anche senza account, su evly.ch/sorties.</P>
          <P><strong>«Pubblica un evento pubblico»</strong> arriva presto per gli organizzatori: lascia i tuoi dati per essere avvisato. Gli account già autorizzati da EvLY pubblicano un evento in <strong>modalità annuncio</strong> con <strong>«Pubblica in Scopri»</strong> (menu ⋮ o icona 🧭 dell’evento): l'annuncio segue l’evento e ognuno può <strong>«Iscriversi»</strong> tramite il link d'invito.</P>
        </>,
      },
      {
        id: 'dispo', emoji: '🟢', title: '«Sono libero/a»', summary: 'Dire che si è liberi, e farne un evento',
        body: <>
          <P>In un Cerchio, <strong>«Sono libero/a»</strong> (il pulsante verde, accanto a «Discussione»): <strong>adesso</strong> (per 3 ore) o{' '}
            <strong>stasera</strong>, se vuoi con un'attività (🍻 Aperitivo, 🍕 Mangiare, 🎬 Cinema…) e una parola. Puoi dirlo in più
            Cerchi alla volta. I membri ricevono una notifica e la scheda del Cerchio mostra «🟢 3 liberi».</P>
          <P>Appena <strong>abbastanza persone sono libere</strong> (3 di default), <strong>«Lancia un evento»</strong> propone un evento
            pronto («Aperitivo stasera 🍻», ora proposta); poi le disponibilità si cancellano. Tutto sparisce anche da solo alla fine
            del momento scelto.</P>
          <P>Nella finestra, <strong>«Evento proposto da»</strong> riprende il numero del Cerchio; puoi cambiarlo per la tua disponibilità (per esempio «da 2» se ti basta un incontro a due).</P>
          <P>La funzione è <strong>disattivata per impostazione predefinita</strong>: chi ha creato il Cerchio e gli organizzatori la attivano o la disattivano e scelgono il numero di persone nelle
            impostazioni del Cerchio. Per non ricevere più notifiche: Notifiche → «Chi è libero nei miei Cerchi».</P>
        </>,
      },
      {
        id: 'plan', emoji: '📅', title: 'Creare e modificare un evento', summary: 'Titolo, data, luogo, limite, funzioni',
        body: <>
          <P>Il modo più veloce: <strong>«+ Crea» › Evento semplice</strong>, in cima all'elenco dei Cerchi. Compili l’evento, poi scegli
            <strong>con chi</strong>: uno dei tuoi Cerchi, o <strong>«Solo un link»</strong> (inviti chi vuoi, anche senza l'app). Luogo
            non ancora scelto? Spunta <strong>«Da definire»</strong> e aggiungilo più tardi. Una volta creato l’evento, tocca
            <strong>«Invita»</strong> in alto nell’evento per inviare il link. Nell’evento, Passaggi, Voti e Spese compaiono solo se servono: altrimenti tocca <strong>«+ Aggiungi»</strong>.</P>
          <P><strong>«Crea un evento»</strong> in fondo alla lista degli eventi: titolo, descrizione, data, luogo, limite di
            partecipanti, <strong>informazioni importanti</strong> (riquadro ben visibile). La <strong>data di fine è
            obbligatoria</strong>: quel giorno l’evento viene eliminato (al massimo 3 settimane dopo l’inizio). I membri del
            Cerchio vengono avvisati.</P>
          <P>Il creatore modifica il suo evento con la matita; può permettere a tutti di cambiare date e luogo, o le
            informazioni importanti. Ogni modifica è conservata nella <strong>cronologia</strong>.</P>
          <P>In <strong>«Impostazioni avanzate»</strong>, la lista <strong>«Funzioni dell’evento»</strong> è ordinata per
            categoria (Comunicare, Organizzare, Festeggiare e regalare, Giocare): togli la spunta a ciò che non ti serve e
            spunta le funzioni da attivare (turni, assemblea, colletta, giochi…). Modificabile in seguito con l’icona
            impostazioni dell’evento.</P>
        </>,
      },
      {
        id: 'types', emoji: '✨', title: 'Evento semplice o modello', summary: 'Modelli già impostati: sorpresa, Babbo Natale segreto, assemblea…',
        body: <>
          <P>In un Cerchio, <strong>«Crea»</strong> propone <strong>Evento semplice</strong> (l’essenziale in 30 secondi),
            <strong> Partire da un modello</strong> e <strong>Proponi delle date</strong>. Un modello è già impostato per il suo uso:</P>
          <P>🎂 <strong>Sorpresa</strong> (scegli per chi: l’evento le è nascosto, colletta attivata) · 🎅 <strong>Babbo Natale segreto</strong>
            (dal 24 al 31 dicembre; dopo lo scambio dei regali, la rivelazione chiude l’evento la sera stessa) · 🗳️ <strong>Assemblea</strong>
            (creatore e organizzatori del Cerchio) · 📋 <strong>Organizzazione in gruppo</strong> (programma dei compiti) · 📣 <strong>Annuncio</strong>
            (modalità annuncio) · 🔁 <strong>Corso</strong> (ogni settimana, 1 h 30) · 🎲 <strong>Serata giochi</strong> (scegli i giochi) ·
            🧳 <strong>Weekend o viaggio</strong> (su più giorni).</P>
          <P>Tutto resta modificabile: in «Altre opzioni» prima di creare, poi in «Modifica».</P>
        </>,
      },
      {
        id: 'repondre', emoji: '✋', title: 'Rispondere e lista d’attesa', summary: 'Ci sono · Forse · Assente',
        body: <>
          <P>Unirsi a un evento significa dare il proprio accordo: <strong>Ci sono</strong>, <strong>Forse</strong> o{' '}
            <strong>Assente</strong>, visibile a tutti i partecipanti. Gli altri sono avvisati quando qualcuno arriva o si
            ritira.</P>
          <P><strong>Lista d’attesa</strong>: un evento con un limite è completo quando i «Ci sono» e i «Forse» lo
            raggiungono. Iscriviti in attesa: appena si libera un posto, vieni iscritto/a automaticamente, in ordine, e
            avvisato/a. La tua posizione appare sulla scheda («In attesa n°2»).</P>
          <P><strong>Rubrica Membri</strong>: le risposte per gruppo (Ci sono, Forse, lista d’attesa, Assente) e i membri del Cerchio
            che <strong>non hanno ancora risposto</strong>; tocca un numero del riepilogo per vedere solo quel gruppo. Chi ha creato il
            Evento e l’organizzazione possono <strong>sollecitare</strong> chi non ha risposto, una volta al giorno.</P>
          <P><strong>Accompagnatori</strong>: sulla tua riga della rubrica Membri (o sotto le tue risposte in modalità annuncio, e nella
            pagina d’invito senza account) indica quanti sarete, te compreso/a (1 per impostazione). Il totale compare in cima alla rubrica,
            e i posti di un evento limitato contano tutti. Chi ha creato l’evento può correggerlo per qualcuno, cambiare il massimo (5
            accompagnatori per impostazione) o disattivare gli accompagnatori in «Partecipanti».</P>
        </>,
      },
      {
        id: 'sondage-dates', emoji: '🗓️', title: 'Sondaggio date', summary: 'Trovare la data prima di creare l’evento',
        body: <>
          <P>In un Cerchio, <strong>«Crea» › «Proponi delle date»</strong>: ognuno spunta tutte le date che gli vanno bene, oppure
            «Non disponibile». Il sondaggio ha la sua chat. Quando emerge una data, <strong>«Crea l’evento»</strong> lo
            trasforma in evento (la conversazione segue). Chi l’ha creato può <strong>aggiungere delle date</strong> strada
            facendo: chi ha già risposto viene avvisato.</P>
          <P>Termina il giorno dopo l’ultima data proposta, al massimo dopo 30 giorni; chi l’ha creato riceve un promemoria
            il giorno prima.</P>
        </>,
      },
      {
        id: 'recurrent', emoji: '🔁', title: 'Evento ricorrenti', summary: 'Ogni settimana, ogni 2 settimane, ogni mese',
        body: <P>Alla creazione, scegli <strong>«Ripeti»</strong>: ogni settimana, ogni 2 settimane o ogni mese, con «Fino
          al» facoltativo. Appena la data è passata, viene creato l’evento successivo con le stesse info e impostazioni, e le
          risposte azzerate. Sondaggi, match e ruote vengono ripresi senza i voti: ognuno vota di nuovo. Menu dell’evento: <strong>«Annulla questa volta»</strong> o <strong>«Interrompi la
          ripetizione»</strong>.</P>,
      },
      {
        id: 'surprise', emoji: '🤫', title: 'Chi vede questo evento (sorpresa, riservato)', summary: 'Nascondere un evento ad alcune persone o riservarlo ad alcune',
        body: <P>In <strong>Altre opzioni › Partecipanti › Chi vede questo evento?</strong>: <strong>«Nascondi a…»</strong> (per
          queste persone l’evento non esiste: né lista, né notifica, né email) oppure <strong>«Riservato a…»</strong> (solo le
          persone scelte lo vedono, per esempio il comitato di un’associazione; chi entra nel Cerchio più tardi non lo vede
          nemmeno). Per un compleanno, spunta <strong>«È una sorpresa»</strong>: gli altri vedono un avviso «Shh, non dire
          niente!». Lo stesso vale per i sondaggi di date.</P>,
      },
      {
        id: 'plusieurs-cercles', emoji: '🔗', title: 'Evento per più Cerchi', summary: 'Un solo evento per più gruppi',
        body: <P>Se sei creatore o organizzatore di più Cerchi (una scuola, un club con più gruppi), spunta
          <strong> «Evento per più Cerchi»</strong> in «Partecipanti» alla creazione: l’evento appare in ogni Cerchio scelto, con una
          sola chat e un solo elenco di partecipanti. I Cerchi non si possono più cambiare dopo. Prima di unirsi, ognuno viene
          avvisato che persone di altri Cerchi vedranno il suo nome e il suo pseudonimo.</P>,
      },
      {
        id: 'annonce', emoji: '📣', title: 'Modalità annuncio', summary: 'Informare e sapere chi viene (spettacolo, corso…)',
        body: <P>Alla creazione, in <strong>Funzioni › Organizzare</strong>, spunta la <strong>«Modalità annuncio»</strong>: tutte le funzioni sono disattivate e l’elenco
          dei partecipanti è riservato al creatore e agli organizzatori. I partecipanti vedono le info, la locandina e i
          documenti e rispondono; vedono solo la propria risposta (e i posti rimasti se l’evento è limitato). Il creatore e gli
          organizzatori aggiungono la locandina (foto in grande in cima alle info) e i documenti; i partecipanti non ne
          aggiungono (regola «Chi aggiunge foto e file» in Regole, valida per ogni evento).</P>,
      },
      {
        id: 'allerAvec', emoji: '🎟️', title: 'Andarci con un Cerchio', summary: 'Andare a un evento con gli amici',
        body: <>
          <P>In un evento in Modalità annuncio (un gala, una serata…), il pulsante <strong>«Andarci con un Cerchio»</strong> crea un
            Evento in uno dei tuoi Cerchi, già compilato con titolo, date e luogo. I tuoi amici si organizzano lì: chi viene, chat,
            tragitti.</P>
          <P>L’evento degli amici mostra una scheda <strong>«Evento»</strong> con il pulsante «Iscriviti all’evento»: ognuno si
            iscrive da sé, i posti dell’organizzatore sono rispettati. Rispondere nell’evento degli amici non iscrive all’evento.
            L’organizzatore può disattivarlo nelle Regole dell’evento.</P>
        </>,
      },
      {
        id: 'invites', emoji: '🔗', title: 'Invitare qualcuno di esterno', summary: 'Un link verso un solo evento, con o senza account',
        body: <>
          <P>In un evento, <strong>Invita</strong> → «Link dell’evento»: un link da condividere (WhatsApp, SMS, codice QR). La persona vede{' '}
            <strong>solo questo evento</strong>, nient’altro del Cerchio. La regola <strong>«Chi invita persone esterne»</strong>
            (Regole dell’evento) indica chi può condividerlo: tutti i partecipanti, il creatore e gli organizzatori, o nessuno. In un
            Cerchio, <strong>Invita</strong> propone il codice e il link del Cerchio, secondo la sua regola di ammissione.</P>
          <P>Senza account può rispondere con il suo <strong>nome</strong> (ci sono, forse, passo). Se poi crea un account,
            le sue risposte la seguono.</P>
          <P>Fuori da un Cerchio, <strong>«Organizza un’uscita»</strong> (pagina di accesso) crea un evento in 30 secondi,
            anche senza account, nel tuo Cerchio personale «I miei eventi».</P>
        </>,
      },
    ],
  },
  {
    title: 'In un evento',
    topics: [
      {
        id: 'fiche', emoji: '📱', title: 'La scheda dell’evento', summary: 'Riquadri sul telefono, schede su schermo grande',
        body: <>
          <P>Sul telefono la scheda mostra <strong>un riquadro per sezione</strong> (Chat, Info, Passaggi, Membri, Voti,
            Spese e funzioni attivate). Un pallino arancione segnala le novità. Indietro: freccia, tasto indietro o
            scorrere dal bordo sinistro. In basso la <strong>barra delle azioni</strong>: Invita, Foto, Agenda, Story e
            Riepilogo.</P>
          <P>Su computer e tablet le sezioni sono schede.</P>
        </>,
      },
      {
        id: 'en-bref', emoji: '✨', title: 'In breve', summary: 'Il riepilogo dell’evento a colpo d’occhio',
        body: <>
          <P>Il pulsante <strong>In breve</strong> (sulla scheda dell’evento, nell’elenco degli eventi) riassume l’evento, senza doverlo aprire,
            <strong>per te</strong>: data, luogo, chi viene, informazioni importanti, il tuo passaggio, cosa porti, quanto
            devi o ti devono, la tua colletta, i tuoi turni e cosa aspetta la tua risposta. Tocca una riga per
            aprire la sezione.</P>
          <P><strong>Copia il riepilogo</strong> copia un testo da inviare a qualcuno (data, luogo, chi viene, posti liberi,
            cosa manca) con un link per rispondere, anche senza account. Non contiene nulla di personale. Solo per chi ha
            risposto «Ci sono» o «Forse».</P>
        </>,
      },
      {
        id: 'chat', emoji: '💬', title: 'Chat', summary: 'Menzioni, reazioni, foto, messaggi vocali',
        body: <>
          <L items={[
            <><strong>@pseudonimo</strong> per menzionare qualcuno (avvisato anche in modalità silenziosa).</>,
            <>Reazioni emoji e <strong>risposte</strong>: «Rispondi» sotto un messaggio (anche sotto una risposta) lo cita sopra la tua risposta, toccando la citazione torni al messaggio originale; sul telefono tocca un messaggio per reagire.</>,
            <><strong>Foto</strong> (fotocamera o galleria) e <strong>messaggi vocali</strong> (tasto microfono, al massimo 2 minuti).</>,
            <>Modificare o eliminare il tuo messaggio per <strong>15 minuti</strong>; la foto che hai inviato si elimina in qualsiasi momento.</>,
            <><strong>Segnalare</strong> un messaggio al team EvLY, o <strong>nascondere</strong> una persona (i suoi messaggi e notifiche spariscono per te).</>,
          ]} />
        </>,
      },
      {
        id: 'infos', emoji: '📋', title: 'Info, foto e file', summary: 'Informazioni importanti, galleria, documenti',
        body: <P>La sezione <strong>Info</strong> raccoglie descrizione, <strong>informazioni importanti</strong>, file e
          galleria fotografica. <strong>«Scarica tutte le foto»</strong> recupera tutto in una volta (ZIP): fallo prima
          della data di fine. 10 MB per file, 200 MB per evento. Descrizione (500 caratteri) e informazioni importanti (5000
          caratteri) si formattano con i pulsanti sopra il campo: <strong>grassetto</strong>, <em>corsivo</em>, <u>sottolineato</u>, elenchi puntati o numerati.</P>,
      },
      {
        id: 'votes', emoji: '🗳️', title: 'Voti: sondaggio, Match, A chi tocca?', summary: 'Tre modi per decidere insieme',
        body: <>
          <L items={[
            <><strong>Sondaggio</strong>: una domanda, una scelta. Anonimo o no; se non lo è, ognuno vede chi ha votato cosa.</>,
            <><strong>Match</strong> ❤️: ognuno dice sì o no a ogni proposta (carte da scorrere, foto facoltativa). Le
              risposte degli altri restano nascoste finché non hai finito. «È un match» quando tutti hanno detto sì. Quando
              tutti hanno giocato (o alla scadenza), <strong>vince la proposta con più sì</strong>, sorteggiata in caso di parità: nessuno
              può scegliere altro. Chi ha creato l’evento può chiudere il match se qualcuno non ha giocato, e aggiungere il vincitore alle
              informazioni importanti. Il match va bene per ogni tipo di voto: un luogo, un menù, la zucca più bella…</>,
            <><strong>A chi tocca?</strong> 🎡: una ruota estrae a sorte una persona dell’evento («Ci sono» e «Forse»). Togli
              la spunta a chi vuoi escludere: i loro nomi appaiono con il risultato. La ruota gira contemporaneamente su
              tutti i telefoni che guardano l’evento. Opzione «Mai due volte la stessa persona».</>,
          ]} />
        </>,
      },
      {
        id: 'trajets', emoji: '🚗', title: 'Passaggi (car pooling)', summary: 'Offrire, salire, cercare un posto',
        body: <P>Un conducente offre un passaggio di andata (partenza, ora, posti, nota per il ritorno). I passeggeri toccano{' '}
          <strong>«Salgo»</strong>; senza auto, <strong>«Cerco un posto»</strong>. Rispondere «Assente» ti toglie dal tuo
          passaggio. <strong>In più persone</strong> (con bambini…): scegli il numero di posti con − / + prima di salire o nella tua richiesta; parte dal numero di persone indicato in Membri e si cambia anche a bordo.</P>,
      },
      {
        id: 'transports', emoji: '🚌', title: 'Con i mezzi pubblici', summary: 'Orari, viaggiare insieme, ultimo ritorno',
        body: <P>Nella sezione Passaggi indica da dove parti e dove vai: un indirizzo, un luogo o una fermata
          (partenza da memorizzare se vuoi). Nessun altro vede il tuo indirizzo. EvLY mostra i collegamenti per arrivare in orario (bus, tram e treni di tutta la Svizzera) e
          l’<strong>ultimo ritorno</strong> della notte. <strong>«Propongo questo collegamento»</strong> invita gli altri a viaggiare con te;
          promemoria 30 minuti prima della partenza.</P>,
      },
      {
        id: 'depenses', emoji: '💶', title: 'Spese e «chi porta cosa»', summary: 'Lista da portare, spese condivise, CHF o €',
        body: <>
          <P><strong>Chi porta cosa</strong>: una lista (con quantità) in cui ognuno tocca «Lo porto io».</P>
          <P><strong>Spese</strong>: chi ha pagato cosa e per chi; EvLY calcola i saldi e propone i bonifici più semplici.
            Franchi ed euro sono contati separatamente, senza conversione. Nessun denaro passa da EvLY. Se ci sono spese, un
            riepilogo viene inviato per email prima dell’eliminazione dell’evento.</P>
        </>,
      },
    ],
  },
  {
    title: 'Funzioni da attivare',
    topics: [
      {
        id: 'taches', emoji: '✅', title: 'Compiti', summary: 'Le cose da fare prima dell’evento, e cosa va fatto prima',
        body: <P>Per preparare una festa o un evento in squadra. Raggruppa i compiti per <strong>area</strong> (Luogo, Catering,
          Animazione… oppure «Inizia con le aree tipiche»), affida ciascuno a uno o più <strong>responsabili</strong> e fissa una
          <strong> scadenza</strong>: ricevono un promemoria due giorni prima. In «Iniziare dopo» indica i compiti da completare prima: finché
          non lo sono, il compito è <strong>bloccato</strong> 🔒, e quando l'ultimo è completato i responsabili vengono avvisati che possono
          iniziare. La vista <strong>«Per stato»</strong> mostra cosa è in corso, pronto, bloccato o completato; «I miei compiti» e «In
          ritardo» filtrano l'elenco. Ogni compito ha un numero per ritrovarlo; toccalo (o la sua freccia) per aprirlo: iniziarlo, completarlo, commentarlo,
          prenderlo («Me ne occupo io») o modificarlo. Tutti aggiungono e portano avanti i compiti; possono eliminarli chi li ha creati e gli organizzatori. Per i turni del
          giorno stesso usa piuttosto i Turni. In fondo, la sezione <strong>📎 Documenti</strong> raccoglie i file del team (preventivi, piantina
          della sala, budget… in PDF, Word, Excel, PowerPoint o foto, 20 MB per documento), divisi per area se vuoi; «Scarica tutto» li recupera
          in uno ZIP prima che l’evento venga cancellato.</P>,
      },
      {
        id: 'fournisseurs', emoji: '🤝', title: 'Fornitori', summary: 'Catering, sala, audio: preventivi, pagamenti e contatti nello stesso posto',
        body: <P>Per seguire i fornitori di un evento. «Aggiungi un fornitore» lo prende dalla <strong>rubrica del Cerchio</strong> (con «Già usato per…»
          degli eventi precedenti) o ne crea uno nuovo, conservato nella rubrica per la prossima volta. Una barra mostra a che punto è:
          <strong>da contattare → preventivo chiesto → preventivo ricevuto → confermato → pagato</strong>. Tocca il passo a cui siete arrivati, avanti o
          indietro; «Metti da parte» lo rende grigio senza perdere il passo, e la cronologia tiene ogni modifica. Scegli un <strong>responsabile</strong>, collegalo a un gruppo dei Compiti, annota ciò che conta per questo evento e commentate
          insieme; tocca il suo telefono per chiamarlo. Gli <strong>importi</strong> (preventivo, acconto, saldo, scadenze) e i <strong>documenti</strong>
          (preventivo, contratto, fattura) sono visibili solo agli organizzatori (chi ha creato l’evento, chi ha creato il Cerchio e i suoi
          organizzatori), che sono gli unici a segnare «pagato»; possono anche mostrarli a tutti i partecipanti («Chi vede preventivi…» in cima alla rubrica), che li consultano senza poterli modificare. Promemoria: 3 giorni prima di un acconto o di un saldo, e un sollecito se un
          preventivo chiesto non è arrivato dopo 7 giorni. La rubrica completa si apre dal menu ⋯ del Cerchio (da spuntare nelle sue impostazioni, «Strumenti del Cerchio»; già presente in un’Organizzazione).</P>,
      },
      {
        id: 'materiel', emoji: '📦', title: 'Materiale', summary: 'Audio, tavoli, tende: prenotare e sapere chi li ha',
        body: <><P><strong>Inventario</strong>: menu ⋯ del Cerchio → «Inventario del materiale» (da spuntare nelle impostazioni del Cerchio, «Strumenti del Cerchio»; già presente in un’Organizzazione, dove è comune a tutti i suoi Cerchi). L’organizzazione vi annota ogni oggetto con quantità, deposito e stato; tutti vedono <strong>dove si trova</strong>: in deposito o da chi, e le prossime prenotazioni.</P>
          <P>In un evento, attiva <strong>«Materiale»</strong> (Preparare in squadra): «Prenota materiale» chiede prima le date di <strong>ritiro</strong> e di <strong>restituzione</strong> (spesso il giorno prima e il giorno dopo), poi spunti tutto quello che ti serve in una volta: le date valgono per ogni oggetto e puoi cambiarle per uno solo. EvLY mostra cosa è libero in quelle date e avvisa se ne manca (già prenotato altrove). Quando lo prendi tocca <strong>«Lo prendo io»</strong>; alla restituzione <strong>«Restituito»</strong> con lo stato (in ordine, danneggiato o ne manca).</P>
          <P>Non restituito il giorno dopo la fine? Parte un promemoria per chi lo ha. In un’Organizzazione, il cockpit elenca il materiale non restituito, i conflitti di prenotazione e ciò che è in riparazione.</P></>,
      },
      {
        id: 'deroule', emoji: '🎬', title: 'Scaletta', summary: 'Il programma della serata, minuto per minuto',
        body: <P>Aggiungi i momenti in ordine (accoglienza, discorso, cena…) con la loro <strong>durata</strong>: ognuno inizia alla fine del
          precedente, il primo all'inizio dell’evento, e gli orari si ricalcolano da soli. Un momento può anche iniziare a un'<strong>ora
          precisa</strong>: si colloca da solo al suo posto, <strong>in sequenza</strong> (il resto viene dopo) o <strong>in parallelo</strong>
          (in contemporanea con altri momenti, senza spostare il resto). Per ciascuno: luogo o sala, responsabili (avvisati quando ricevono il momento o quando cambiano orario o luogo, poi <strong>un’ora e 10 minuti prima</strong>; «I miei momenti», «Aggiungi al mio calendario» e «In breve» mostrano i loro momenti). Ogni momento fa parte del <strong>programma degli ospiti</strong> o della <strong>preparazione</strong> (dietro le quinte, in grigio); «Copia il programma» riprende solo quello degli ospiti, materiale e tecnica,
          osservazioni; compaiono anche i volontari dei Turni previsti in quel momento. La sera stessa il momento in corso e il successivo
          sono evidenziati, e <strong>«+15 min»</strong> sposta tutto il resto quando si è in ritardo. «Copia il programma» dà orari e
          titoli da incollare nell’evento per gli invitati; «Scaletta» crea un PDF completo da stampare per la squadra e i fornitori.</P>,
      },
      {
        id: 'idees', emoji: '💡', title: 'Idee', summary: 'Il brainstorming in riunione, l’app proiettata su uno schermo',
        body: <P>Per cercare idee tutti insieme: proietta EvLY, una persona scrive alla tastiera, tutti guardano e discutono. <strong>«Proietta
          a schermo intero»</strong> mostra i temi in colonne, a caratteri grandi, con un <strong>timer</strong>: scegli il tema in basso, scrivi
          l'idea, Invio. Trascina un'idea da un tema all'altro con il mouse. Tocca un'idea per annotare i <strong>voti per alzata di mano</strong>
          (+1 / −1), segnarla ⭐ Scelta, ❓ Da approfondire o ✖ Scartata, darle un colore, <strong>unirla</strong> a un'idea simile o, se i
          Compiti sono attivati, <strong>trasformarla in compito</strong> (area e responsabili). Doppio clic per correggere il testo. Dopo la
          riunione la bacheca resta nell’evento, ognuno la rilegge sul telefono, e «Copia il resoconto» dà le idee scelte e da approfondire, per tema.</P>,
      },
      {
        id: 'benevoles', emoji: '🙋', title: 'Turni', summary: 'Turni da coprire, ognuno si iscrive',
        body: <P>Il creatore dell’evento e gli organizzatori del Cerchio creano i turni (orario, numero di persone). Iscriversi
          vale «Ci sono». Riepilogo «Mancano X persone», filtro «I miei turni», avviso se due turni si sovrappongono.
          Promemoria con notifica <strong>un’ora prima</strong> dell’inizio del turno. Con <strong>0 persone</strong> la riga compare semplicemente nel programma (apertura
          delle porte, pranzo…), senza iscrizione. Sul posto, gli iscritti al turno (e gli organizzatori) possono
          <strong> commentarlo</strong> («manca una prolunga»): la persona che ha creato il turno viene avvisata. Lo
          segnano anche come <strong>«Compito terminato»</strong>, e anche in questo caso viene avvisata. L'icona 📅 di un turno lo <strong>aggiunge al tuo calendario</strong> (telefono o account calendario), con orario, luogo dell’evento e link ai turni.</P>,
      },
      {
        id: 'assemblee', emoji: '🏛️', title: 'Assemblea', summary: 'Ordine del giorno, deleghe, voti, verbale',
        body: <>
          <P>Per l’assemblea generale di un’associazione o un comitato. La data dell’evento è quella dell’assemblea; il
            creatore dell’evento e gli organizzatori del Cerchio la organizzano, con un segretario o una segretaria
            facoltativi.</P>
          <L items={[
            <><strong>Prima</strong>: ordine del giorno (informazione, votazione, elezione) con documenti, convocazione (app,
              notifica, email), <strong>deleghe</strong> a un altro membro.</>,
            <><strong>Impostazioni</strong>: membri con diritto di voto (togli la spunta ai membri passivi), quorum,
              assemblea <strong>ibrida</strong> (partecipazione a
              distanza).</>,
            <><strong>Presenze</strong>: all’apertura, «Mostra il codice in grande» proietta il codice della sala e un codice
              QR. Ognuno si registra digitando il codice o scansionando il QR; l’organizzazione spunta chi non ha il telefono nella lista
              delle presenze (prima chi non è ancora registrato, ricerca). <strong>Senza telefono</strong>, una persona vota sul dispositivo
              dell’organizzazione («Far votare qualcuno su questo dispositivo», la scheda resta segreta). Un membro <strong>senza EvLY</strong> si aggiunge a mano nella lista delle presenze.</>,
            <><strong>Durante</strong>: votano solo le persone registrate come presenti, una volta per sé e una volta per
              delega. Quorum in diretta, voti a <strong>scrutinio segreto</strong> o per alzata di mano, maggioranza
              semplice, assoluta o dei due terzi, elezioni, decisioni per acclamazione.</>,
            <><strong>Dopo</strong>: verbale PDF (presenti, deleghe, risultati, eletti), inviato al creatore dell’evento alla
              chiusura. Ricordati di conservarlo: l’evento sarà eliminato alla data di fine.</>,
          ]} />
          <P>A scrutinio segreto nessuno può sapere chi ha votato cosa. Fanno fede gli statuti dell’associazione.</P>
        </>,
      },
      {
        id: 'cagnotte', emoji: '🐷', title: 'Colletta regalo', summary: 'Un regalo comune, idee e voti',
        body: <P>Per chi, obiettivo, importo proposto, come pagare. Ognuno indica la sua quota e poi «Ho pagato»;
          l’organizzatore spunta «Ricevuto». L’importo di ciascuno è visibile solo all’organizzatore. Idee regalo con voti.
          Nessun denaro passa da EvLY. Ricordati di nascondere l’evento alla persona festeggiata («Nascondi a…», «È una sorpresa»).</P>,
      },
      {
        id: 'album', emoji: '📸', title: 'Album ricordo', summary: 'Tutte le foto della serata, senza account',
        body: <P>Nella scheda Info di un evento, chi ha creato l’evento o un organizzatore del Cerchio tocca «Apri l’album ricordo». Poi ognuno riceve il link o scansiona il codice QR del manifesto («Crea il manifesto»: un manifesto A4 con il titolo della serata e un grande codice QR, da scaricare, stampare per i tavoli e l’ingresso, o proiettare) e aggiunge le sue foto senza account né app: il nome viene chiesto una volta, più foto partono insieme. Tutti vedono l’album, mettono cuori, aprono le foto in grande e le salvano: <strong>«Salva le nuove foto»</strong> lascia fuori le proprie e quelle già salvate sul dispositivo (segnate con una spunta verde), i pulsanti «Tutti · Robert · Io…» mostrano le foto di una o più persone (un tocco aggiunge la persona, un secondo la toglie), e «Scegli le foto» permette di spuntare quelle che si vogliono (sul computer, in ZIP). Ognuno toglie le proprie foto; l’organizzazione nasconde o toglie qualsiasi foto, e può creare un nuovo link. L’album resta disponibile 7 giorni dopo la serata (anche quando l’evento è eliminato): i partecipanti vengono avvisati 3 giorni prima della cancellazione. Durante questi 7 giorni, l'album si ritrova anche in cima alla colonna del Cerchio e in «Tutti i miei eventi» (sezione «Album ricordo»), per chi ha partecipato. Nella pagina dell'album, l'organizzazione può <strong>disattivare il download</strong> (gli invitati guardano soltanto; uno screenshot resta possibile) o <strong>eliminare l'album</strong>. <strong>Senza evento</strong>: la pagina www.evly.ch/nouvel-album (anche dalla pagina di accesso) apre un album con solo un nome e una data, anche senza account — 100 foto, cancellato 3 giorni dopo la festa; con un account gratuito, 600 foto e 7 giorni, con lo stesso link. <strong>«Crea il film della serata»</strong> (da 3 foto) fa una breve clip verticale con le foto più amate (senza il nome di chi le ha scattate), con la musica scelta o senza, da salvare o condividere; viene creata nel telefono, nulla viene inviato.</P>,
      },
      {
        id: 'capsule', emoji: '⏳', title: 'Capsula del tempo', summary: 'Ricordi da riaprire tra un anno',
        body: <P>Da attivare nelle funzioni dell’evento (Festeggiare e regalare). Chi ha creato l’evento sceglie la data di apertura (tra 1 anno,
          o un'altra data entro l'anno). Durante l’evento e fino a 7 giorni dopo la sua fine, ognuno deposita un messaggio, una foto o un
          messaggio vocale: nessuno vede quelli degli altri. Tutti vengono avvisati alla creazione e il giorno prima della fine dei depositi; poi la capsula si sigilla da sola (chi l'ha
          creata può anche «Sigillare ora»). Compare nella colonna del Cerchio, sotto «Capsule del tempo». Il giorno stabilito tutto il gruppo viene
          avvisato e la apre insieme, ricordo dopo ricordo, dal Cerchio (la capsula resta anche quando l’evento è eliminato). Viene
          cancellata 30 giorni dopo l'apertura: salva le tue foto preferite. «Ci ritroviamo?» propone un nuovo evento.</P>,
      },
      {
        id: 'mystere', emoji: '🔍', title: 'Evento misterioso', summary: 'Una destinazione segreta, svelata a poco a poco',
        body: <P>«Crea › Partire da un modello › Evento misterioso». Gli invitati vedono solo il titolo pubblico («Sabato si esce. Punto.»), l'ora e il
          punto di ritrovo; il vero titolo e il vero luogo restano segreti. Nella sezione Mistero chi ha creato l’evento (solo lui o lei) prepara indizi che si svelano
          da soli alla loro ora, con una notifica, e sceglie dei complici che vedono tutto. Gli invitati scommettono sulla destinazione.
          All'ora della rivelazione (al più tardi all'inizio dell’evento) il vero titolo e il vero luogo appaiono per tutti, con le scommesse di
          ciascuno. «Svela tutto ora» anticipa il momento, per esempio se piove.</P>,
      },
      {
        id: 'pere-noel', emoji: '🎅', title: 'Babbo Natale segreto (Secret Santa)', summary: 'Sorteggio e regali anonimi',
        body: <P>La data dell’evento è quella dello scambio dei regali. Ognuno scrive i suoi desideri (o «nessun desiderio
          particolare»), l’organizzatore lancia il sorteggio. Conosci solo la persona che vizi; due conversazioni anonime
          permettono di fare domande. Rivelazione dal giorno dello scambio.</P>,
      },
      {
        id: 'quiz', emoji: '🧠', title: 'Quiz', summary: 'Domande in diretta, bonus velocità',
        body: <P>Una persona prepara domande a scelta multipla (da 2 a 4 risposte, foto facoltativa) e conduce senza giocare. Al via, ogni domanda appare nello stesso momento su tutti i telefoni: più rispondi in fretta, più punti guadagni (al massimo 1000). Quando tutti hanno risposto o il tempo è scaduto: risposta giusta e classifica. Chi conduce passa alla domanda successiva. Opzione <strong>schermo in sala</strong>: un link da aprire su una TV o un proiettore.</P>,
      },
      {
        id: 'killer', emoji: '🎯', title: 'Killer', summary: 'Un bersaglio, un oggetto, un luogo',
        body: <P>Ogni giocatore riceve in segreto un bersaglio, un oggetto e un luogo: deve fargli tenere l’oggetto in quel
          posto senza destare sospetti. «Ho preso il mio bersaglio», il bersaglio conferma e tu erediti la sua missione.
          L’ultimo in gioco vince. Giocate nel rispetto di tutti e in sicurezza.</P>,
      },
      {
        id: 'mot-piege', emoji: '🗣️', title: 'La parola trappola', summary: 'Far dire una parola segreta',
        body: <P>Ognuno deve far dire una parola segreta al suo bersaglio senza farsi scoprire. Il bersaglio conferma, o
          smaschera chi lo intrappola. Modalità a punti (classifica in diretta, fine all’ora scelta) o eliminazione.</P>,
      },
      {
        id: 'equipes', emoji: '🏆', title: 'Squadre e torneo', summary: 'Sorteggio equilibrato, campionato o eliminazione',
        body: <P>Sorteggio delle squadre (da 2 a 8, equilibrate per livello se vuoi), poi campionato o eliminazione diretta.
          L’organizzatore inserisce i punteggi, la classifica si calcola da sola. Nel campionato scegli quante volte ogni squadra affronta le altre (1, 2 o 3 volte: con 2 squadre, una serie in 3 manche); tutte le giornate sono create subito, quella in corso appare per prima e quelle giocate si chiudono. «Aggiungi una giornata» lancia una rivincita o decide una parità. Chi gioca senza l’app si aggiunge col suo nome nelle impostazioni del sorteggio.</P>,
      },
      { id: 'points', emoji: '🎲', title: 'Segnapunti', summary: 'Giochi da tavolo: manche, obiettivi, classifica della serata',
        body: <P>Una partita per gioco: scrivi il suo nome (Skyjo, Uno, Belote o 6 nimmt! si impostano da soli). I giocatori: i partecipanti, le squadre della rubrica Squadre o nomi aggiunti a mano per chi non ha l’app. Due modi di contare: <strong>partita a manche</strong> (una tabella, il totale si calcola da solo) o <strong>contatore rapido</strong> (+ / −, oppure tocca un punteggio per aggiungere tanti punti in una volta). Vince il punteggio più alto o più basso, e un obiettivo (o un limite) chiude la partita da solo. <strong>Solo chi segna i punti</strong> (chi crea la partita) li inserisce; può affidare il compito a un altro. Tutti seguono la classifica in diretta, anche su <strong>grande schermo</strong> alla tv. «Rigioca» riavvia la partita, e la <strong>classifica della serata</strong> dà 3, 2 e 1 punti ai primi tre di ogni partita finita.</P>,
      },
    ],
  },
  {
    title: 'Restare informati',
    topics: [
      {
        id: 'notifications', emoji: '🔔', title: 'Notifiche e campanella', summary: 'App, telefono, email: scegli tu',
        body: <>
          <P>Menu ☰ → <strong>«Notifiche»</strong>: notifiche sul telefono, email o entrambe; riepilogo settimanale;
            riepilogo PDF prima dell’eliminazione dei tuoi eventi.</P>
          <P>La <strong>campanella</strong> 🔔 in fondo alla lista dei Cerchi raccoglie ciò che non hai ancora visto, gli
            inviti e le richieste di adesione. Promemoria automatici: il giorno prima di un evento, prima della fine di un
            sondaggio date, un’ora prima di un turno.</P>
          <P>Nella campanella ogni evento dice cosa è successo («3 nuovi messaggi da @emma», nuove risposte…) e un bottone
            arancione per sezione la apre direttamente. Nell’evento, ciò che è cambiato dalla tua ultima visita è
            <strong>contornato di arancione</strong> con «Nuovo» (messaggi, membri, voti, spese, viaggi, foto, attività, turni);
            alla visita successiva torna tutto normale.</P>
        </>,
      },
      {
        id: 'silence', emoji: '🔕', title: 'Modalità silenziosa', summary: 'Silenziare un evento o un intero Cerchio',
        body: <P>Tocca la campanella sulla scheda di un evento (accanto alla tua risposta) o in cima alla lista degli eventi di un
          Cerchio: niente più notifiche né email per quell’evento o Cerchio. I pallini arancioni restano. Passano comunque: le
          menzioni, i promemoria dei turni, un posto liberato in lista d’attesa e l’apertura di una votazione in
          assemblea.</P>,
      },
    ],
  },
  {
    title: 'Regole e organizzazione',
    topics: [
      {
        id: 'roles', emoji: '👑', title: 'Ruoli e decisioni', summary: 'Creatore, organizzatori, voti a maggioranza',
        body: <L items={[
          <><strong>Creatore del Cerchio</strong>: gestisce il Cerchio e nomina gli <strong>organizzatori</strong> (lista dei membri).</>,
          <><strong>Organizzatori</strong>: gestiscono il Cerchio con lui (impostazioni, richieste, eventi riservati) ma non
            modificano gli eventi degli altri e non eliminano il Cerchio.</>,
          <><strong>Creatore di un evento</strong>: modifica il suo evento e le sue impostazioni.</>,
          <>Chi ha creato un evento e gli organizzatori possono <strong>rimuovere qualcuno da un evento</strong> (sezione Membri);
            il creatore e gli organizzatori possono <strong>rimuovere qualcuno dal Cerchio</strong> (finestra Membri).</>,
          <>Per impostazione predefinita, gli <strong>organizzatori</strong> ammettono i nuovi membri e solo chi ha <strong>creato</strong> un Cerchio o un evento può eliminarlo; si può scegliere invece un voto a maggioranza.</>,
        ]} />,
      },
      {
        id: 'parametres', emoji: '⚙️', title: 'Impostazioni avanzate', summary: 'Per associazioni, club, aziende',
        body: <L items={[
          <>Cerchio: ammissione (voto, organizzatori, libera), creazione degli eventi e dei sondaggi (tutti o organizzatori),
            eliminazione (voto o solo il creatore).</>,
          <>Evento: funzioni dell’evento, chi modifica date e luogo, chi modifica le informazioni importanti, eliminazione.</>,
          <>Visibili a tutti (icona impostazioni); una cronologia conserva le modifiche del Cerchio.</>,
        ]} />,
      },
    ],
  },
  {
    title: 'Organizzazioni (associazioni)',
    topics: [
      {
        id: 'org-creer', emoji: '🏛️', title: 'Creare un’Organizzazione', summary: 'Riunire tutti i gruppi di un’associazione',
        body: <><P>Per le associazioni a più livelli (scout, società, cori…). Un’Organizzazione riunisce più Cerchi, con ruoli e diritti. Se non fai parte di un’Organizzazione, per te non cambia nulla.</P>
          <P>La creazione è su autorizzazione: scrivi a info@evly.ch. Poi <strong>«+ Crea» › «Crea un’Organizzazione»</strong>: il nome, un modello (Gioventù, Società sportiva, Coro, Associazione con comitato o Vuoto), poi ruoli, unità e squadre, tutti modificabili. EvLY crea tutti i Cerchi in una volta.</P>
          <P>Per far entrare i membri, dai a ciascuno il <strong>codice della sua squadra</strong>, visibile con la rotellina del blocco. I responsabili convalidano le richieste e la persona riceve il ruolo previsto per quella squadra.</P></>,
      },
      {
        id: 'org-cercles', emoji: '🧩', title: 'Unità, squadre e gruppi automatici', summary: 'Come sono ordinati i Cerchi',
        body: <><L items={[<><strong>Unità</strong>: i gruppi di lavoro della direzione (tesoreria, materiale…).</>, <><strong>Squadre</strong>: i gruppi di membri, con il ruolo all’ingresso (genitore, giovane, giocatore…).</>, <><strong>Gruppi automatici</strong>: Cerchi normali di cui EvLY tiene l’elenco. Chi viene nominato responsabile entra da solo ed esce quando non ha più quel ruolo.</>]} />
          <P>In «I miei Cerchi», i Cerchi di un’Organizzazione sono riuniti in un <strong>blocco espandibile</strong>. L’opzione «Mantieni sempre lo stesso ordine» (rotellina, scheda Cerchi) li tiene nell’ordine scelto per tutti; gli amministratori lo cambiano con le frecce ↑ ↓.</P></>,
      },
      {
        id: 'org-roles', emoji: '🔑', title: 'Ruoli e diritti', summary: 'Chi può creare, scrivere, invitare',
        body: <><P>Nella rotellina, la scheda <strong>Diritti</strong> indica che cosa può fare ogni ruolo: creare un evento o un sondaggio, scrivere nella chat di un evento, aggiungere file, gestire i Turni, invitare persone esterne, vedere gli importi, inviare un annuncio, gestire i membri, entrare in tutti i Cerchi. La vedono solo gli amministratori dell’Organizzazione. Nuovi ruoli si aggiungono in fondo alla scheda Diritti.</P>
          <P>Il ruolo dipende dal Cerchio: si può essere Capo nei Blu e Genitore nei Verdi. Per nominare un Capo o dare un altro ruolo: rotellina, scheda <strong>Persone</strong>, tocca la persona e scegli il ruolo accanto al Cerchio. Deve prima essere entrata in un Cerchio dell’Organizzazione con il codice. Il ruolo si può scegliere anche accettando la sua richiesta. La stessa scheda serve ad aggiungerla a una squadra, a toglierla e a comporre la direzione. I responsabili e la direzione vedono anche il cognome dei membri.</P>
          <P><strong>Direzione</strong>: il pulsante «Entra» permette di entrare in qualsiasi Cerchio senza codice. Si arriva in silenzio, si appare come membro e non si vota alle Assemblee di quel Cerchio.</P>
          <P><strong>Discussione</strong>: nelle impostazioni di ogni Cerchio, spunta i ruoli che possono scrivere. I responsabili e la direzione scrivono sempre.</P></>,
      },
      {
        id: 'org-admins', emoji: '🛡️', title: 'Amministratori, direzione e uscite', summary: 'Chi gestisce, e come andarsene',
        body: <><P><strong>Amministratori</strong>: gestiscono ruoli, diritti e direzione (rotella › scheda <strong>Persone</strong>). Un amministratore ne nomina un altro da solo, e gli altri vengono avvisati. Per <strong>rimuoverne</strong> uno serve la maggioranza degli altri amministratori, con almeno 2 voti; chi è stato nominato da meno di 7 giorni non vota, e la persona interessata viene avvisata. Senza maggioranza, la richiesta scade dopo 14 giorni. La cronologia conserva ogni modifica. In caso di blocco, scrivi a info@evly.ch.</P>
          <P><strong>Direzione</strong>: un amministratore vi aggiunge o toglie qualcuno. Il gruppo della direzione è un <strong>gruppo automatico</strong>: non si può lasciare direttamente, si verrebbe subito riaggiunti. Per uscirne: rotella › <strong>Il mio posto nell’Organizzazione</strong> › «Lascia la direzione».</P>
          <P><strong>Andarsene</strong>: «Lascia l’Organizzazione» (menu ⋯ di uno dei suoi Cerchi, o Il mio posto nell’Organizzazione) fa uscire da tutti i suoi Cerchi. Un amministratore può anche togliere qualcuno dall’Organizzazione nella scheda Persone, ma mai un altro amministratore senza voto. L’ultimo amministratore deve prima nominarne un altro.</P></>,
      },
      {
        id: 'org-pourqui', emoji: '🎯', title: '«Per chi?»', summary: 'Un evento o un sondaggio per più gruppi',
        body: <><P>Creando un evento o un sondaggio di date, le persone autorizzate vedono la riga <strong>«Per chi?»</strong>: tutta l’Organizzazione, o alcune squadre, unità e gruppi. Si possono anche scegliere ruoli nelle squadre, per esempio «Arancione + Capo»: i genitori allora non vedono nulla. EvLY indica quante persone saranno coinvolte.</P>
          <P>Chi è in più Cerchi scelti vede l’evento una sola volta e vota una sola volta. Chi arriva più tardi, o cambia ruolo, vede ciò che lo riguarda. Con più Cerchi, l’elenco dei partecipanti è riservato all’organizzazione per impostazione predefinita (modificabile in Regole).</P>
          <P>La direzione può scegliere tutti i Cerchi, un responsabile le sue squadre.</P></>,
      },
      {
        id: 'org-annonce', emoji: '📣', title: 'Annunci', summary: 'Un messaggio in più Discussioni',
        body: <><P>Il <strong>megafono</strong> del blocco invia lo stesso messaggio nella Discussione di ogni Cerchio scelto, anche dove i membri possono solo leggere. Appare incorniciato, con il nome dell’Organizzazione.</P>
          <P>Ognuno riceve una sola notifica e la modalità silenziosa è rispettata. Come ogni messaggio di Discussione, l’annuncio scompare dopo 3 mesi: per un’informazione duratura, meglio un evento. Una Discussione disattivata non lo riceve, e vedi quale. Non si possono scegliere ruoli, perché tutto il Cerchio legge la Discussione.</P>
          <P>La stessa finestra elenca i tuoi annunci recenti, per modificarli o eliminarli ovunque.</P></>,
      },
      {
        id: 'org-cockpit', emoji: '🧭', title: 'Cockpit dell’Organizzazione', summary: 'Tutto a colpo d’occhio (direzione)',
        body: <><P>Pulsante <strong>«Cockpit»</strong> del blocco dell’Organizzazione, per la direzione e l’amministrazione. <strong>Da fare</strong>: richieste di adesione, squadre senza responsabile, persone senza ruolo, sondaggi in chiusura, eventi vicini in cui metà non ha risposto. <strong>Agenda</strong> dei prossimi 14 giorni: risposte, posti, lista d’attesa, turni da coprire, assemblee.</P>
          <P><strong>Squadre</strong>: membri, evento in arrivo, tasso di risposta e un pallino (verde attiva, arancione da tenere d’occhio, rosso tranquilla). Poi gli annunci recenti, e le attività in ritardo. Toccare una riga apre l’evento o il Cerchio.</P>
          <P>Solo gli eventi che vedi già e cifre per squadra: nessun monitoraggio individuale. Un <strong>riepilogo ogni lunedì per email</strong> riprende l’essenziale; toglilo in fondo al cockpit.</P></>,
      },
    ],
  },
  {
    title: 'Conservare i ricordi',
    topics: [
      {
        id: 'trace', emoji: '📸', title: 'Story, agenda, riepilogo', summary: 'Ricordi e documenti da conservare',
        body: <L items={[
          <><strong>Story</strong>: un’immagine ricordo (titolo, data, luogo, presenti) con la foto che preferisci.</>,
          <><strong>Agenda</strong>: aggiungi l’evento al tuo calendario (file .ics).</>,
          <><strong>Riepilogo</strong> (creatore dell’evento e organizzatori): un PDF con info, partecipanti, lista d’attesa, turni, spese, voti, risultati dell’assemblea e dei giochi conclusi, colletta (non la chat).</>,
          <><strong>Cronologia</strong> delle modifiche: menu dell’evento.</>,
        ]} />,
      },
      {
        id: 'suppression', emoji: '⏳', title: 'Eliminazione automatica', summary: 'Un evento sparisce 24 ore dopo la fine',
        body: <P>Alla sua data di fine, un evento diventa <strong>«Terminato»</strong>: resta visibile <strong>24 ore in sola lettura</strong>, poi è
          eliminato con tutto il suo contenuto (è voluto, EvLY resta leggero). In queste 24 ore: scarica le foto, il riepilogo o il verbale;
          chi aveva risposto «Ci sono» riceve un avviso 4 ore prima dell’eliminazione. L’evento dura di più? Sposta la data di fine in
          «Modifica». Il tempo restante appare nella scheda (⏳).</P>,
      },
    ],
  },
  {
    title: 'Il tuo account',
    topics: [
      {
        id: 'hors-ligne', emoji: '📵', title: 'Senza rete', summary: 'Il tuo evento resta leggibile in uno chalet o in un parcheggio',
        body: <>
          <P>EvLY salva nel telefono l’ultima versione di ciò che hai consultato: i tuoi Cerchi, i tuoi eventi, le loro informazioni, gli ultimi
            messaggi delle chat, i tuoi compiti, la scaletta, i tragitti. Senza rete li ritrovi, con un avviso «Nessuna connessione» che dice
            a quando risalgono.</P>
          <P>Per i tuoi <strong>eventi dei prossimi 3 giorni</strong> («Ci sono» o «Forse») tutto è salvato in anticipo, anche se non li hai
            aperti: indirizzo, ora, informazioni importanti (codice della porta…), il tuo tragitto, i tuoi turni e compiti, la locandina.</P>
          <P>Senza rete non si può modificare né inviare nulla: lo farai quando torna la rete, EvLY si aggiorna da solo. Queste copie vengono
            cancellate quando esci.</P>
        </>,
      },
      {
        id: 'photos', emoji: '🖼️', title: 'Foto del profilo e del Cerchio', summary: 'Il tuo volto e quello del tuo gruppo',
        body: <>
          <P><strong>Foto del profilo</strong>: menu ☰ → <strong>Il mio profilo</strong> → «Aggiungi una foto». Trascinala per
            inquadrarla, zooma con due dita. Sostituisce le tue iniziali ovunque: chat, membri, voti… La vedono solo le persone con
            cui condividi un Cerchio o un evento.</P>
          <P><strong>Foto del Cerchio</strong>: chi ha creato il Cerchio e gli organizzatori la aggiungono nelle impostazioni del
            Cerchio (⚙︎). Appare come banner in alto nella scheda del Cerchio e sopra l’elenco dei suoi eventi.</P>
          <P>Tocca l’avatar di qualcuno per vedere la sua foto in grande. Una foto inappropriata? <strong>Segnala la foto</strong>{' '}
            (nella sua scheda o nelle impostazioni del Cerchio): il team di EvLY la verifica e può rimuoverla. Le foto sono
            conservate in Svizzera, senza la posizione GPS.</P>
        </>,
      },
      {
        id: 'compte', emoji: '👤', title: 'Account, app e suggerimenti', summary: 'Profilo, applicazioni, proporre un’idea',
        body: <>
          <P>Menu ☰ in basso a sinistra: <strong>Il mio profilo</strong> (nome, cognome, email), password, notifiche,{' '}
            <strong>Proponi un miglioramento</strong> (e segui la risposta), eliminazione dell’account. Gli altri membri
            vedono il tuo nome e il tuo pseudonimo, mai il tuo cognome (tranne nel verbale di un’assemblea).</P>
          <P><strong>Lingua</strong>: EvLY esiste in francese, tedesco, italiano e inglese. Cambiala in{' '}
            <strong>Il mio profilo</strong>; email e notifiche seguono la tua lingua.</P>
          <P><strong>Telefono perso?</strong> Da un altro dispositivo apri <strong>Il mio profilo</strong> →{' '}
            «Esci da tutti i dispositivi»: tutte le altre sessioni si chiudono e non ricevono più notifiche. Anche cambiare la
            password (o «Password dimenticata») le disconnette. Altrimenti una sessione resta aperta 30 giorni dopo l'ultimo
            utilizzo.</P>
          <P>EvLY esiste anche come <strong>app per iPhone e Android</strong>, con notifiche sul telefono. Tutto si aggiorna
            in diretta; una fascia propone di ricaricare quando è online una nuova versione.</P>
        </>,
      },
      {
        id: 'limites', emoji: '📏', title: 'Limiti da conoscere', summary: 'File, durata, Cerchi, pseudonimo',
        body: <L items={[
          'File: 10 MB per file, 200 MB per evento.',
          'Un evento dura al massimo 3 settimane.',
          'Al massimo 20 Cerchi creati per persona.',
          'Pseudonimo: lettere senza accenti, cifre e _ (da 2 a 24 caratteri), senza distinzione tra maiuscole e minuscole.',
        ]} />,
      },
    ],
  },
];

const summary: GuideText['summary'] = [
  { emoji: '👥', text: <>Un <strong>Cerchio</strong> per ogni gruppo, un <strong>evento</strong> per ogni evento, una chat per evento.</> },
  { emoji: '✋', text: <>Ognuno risponde <strong>ci sono / forse / assente</strong>; lista d’attesa se è completo.</> },
  { emoji: '🗳️', text: <>Si decide insieme: <strong>date</strong>, sondaggi, <strong>Match</strong>, ruota <strong>A chi tocca?</strong></> },
  { emoji: '🚗', text: <>Ci si organizza: <strong>passaggi</strong>, <strong>chi porta cosa</strong>, <strong>spese</strong>, <strong>turni</strong>.</> },
  { emoji: '🏛️', text: <>Le associazioni tengono la loro <strong>assemblea</strong>: voti, deleghe, verbale.</> },
  { emoji: '🎉', text: <>Ci si diverte: <strong>quiz</strong>, <strong>colletta</strong>, <strong>Babbo Natale segreto</strong>, <strong>Killer</strong>, <strong>parola trappola</strong>, <strong>torneo</strong>.</> },
  { emoji: '⏳', text: <>Un evento <strong>sparisce 24 ore dopo la fine</strong> (nel frattempo in sola lettura): conserva foto, riepilogo o verbale.</> },
];

const it: GuideText = {
  title: 'Guida all’uso',
  subtitle: 'Prima l’essenziale, poi ogni funzione nel dettaglio',
  briefTitle: 'EvLY in breve',
  tocTitle: 'Indice',
  close: 'Chiudi',
  summary,
  groups,
};
export default it;
