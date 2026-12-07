import { ProcessorTable, Section, type Processor, type PrivacyText } from './parts';

// Informativa sulla privacy in italiano (traduzione; fa fede la versione francese)
const processors: Processor[] = [
  { name: 'Infomaniak', role: "hosting del server, della banca dati (account, messaggi, evento), del sito evly.ch, di foto, messaggi vocali e file; invio delle email; copie di sicurezza (Swiss Backup)", where: "Svizzera", safeguard: "nessun trasferimento all’estero" },
  { name: 'Opentransportdata.swiss (OJP)', role: "orari dei trasporti pubblici (sezione Passaggi): dal nostro server vengono inviati solo le fermate o gli indirizzi scelti (coordinate) e l'orario cercato, senza la tua identità", where: "Svizzera (piattaforma ufficiale dei trasporti pubblici, FFS su mandato dell'UFT)", safeguard: "nessun dato personale trasmesso" },
  { name: 'OpenAgenda', role: "agende pubbliche con licenza aperta (sezione Scopri, per esempio l'agenda della Città di Ginevra): il nostro server legge gli eventi senza trasmettere nulla che ti riguardi", where: "Francia", safeguard: "nessun dato personale trasmesso" },
  { name: 'DATAtourisme', role: "feste e manifestazioni di tutta la Francia metropolitana, con Licence Ouverte (sezione Scopri): il nostro server legge gli eventi senza trasmettere nulla che ti riguardi", where: "Francia", safeguard: "nessun dato personale trasmesso" },
  { name: 'OpenStreetMap (Overpass)', role: "idee per uscire (sezione Scopri): il nostro server legge i luoghi pubblici senza trasmettere nulla che ti riguardi", where: "Germania", safeguard: "nessun dato personale trasmesso" },
  { name: 'swisstopo (Ufficio federale di topografia)', role: "sfondo della mappa di Scopri, solo se apri la mappa: il tuo dispositivo scarica le immagini della mappa direttamente da swisstopo, che vede il tuo indirizzo IP e la zona visualizzata (nient'altro, nessun account)", where: "Svizzera", safeguard: "nessun trasferimento all'estero" },
  { name: 'IGN (Institut national de l’information géographique et forestière)', role: "sfondo della mappa di Scopri quando la mappa mostra la Francia, solo se apri la mappa: il tuo dispositivo scarica le immagini direttamente dall’IGN (Géoplateforme), che vede il tuo indirizzo IP e la zona visualizzata (nient'altro, nessun account)", where: "Francia", safeguard: "paese riconosciuto adeguato dalla Svizzera" },
  { name: 'Svizzera Turismo (MySwitzerland.com)', role: "attrazioni e itinerari (sezione Scopri), licenza CC BY-SA: il nostro server legge i luoghi senza trasmettere nulla che ti riguardi", where: "Svizzera", safeguard: "nessun dato personale trasmesso" },
  { name: 'Google', role: 'accesso con un account Google (se lo scegli; sul sito il servizio di Google viene caricato solo quando tocchi «Continua con Google») e consegna delle notifiche delle app (Firebase Cloud Messaging)', where: 'Stati Uniti', safeguard: 'certificato Swiss-U.S. Data Privacy Framework' },
  { name: 'Apple', role: 'accesso con un account Apple nell’app iPhone (se lo scegli) e consegna delle notifiche dell’app iPhone (Apple Push Notification service)', where: 'Stati Uniti', safeguard: 'certificato Swiss-U.S. Data Privacy Framework' },
];

const it: PrivacyText = {
  title: 'Informativa sulla privacy',
  version: 'Versione del 7 dicembre 2026',
  translationNote: 'Traduzione a titolo informativo: fa fede la versione francese.',
  body: <>
    <p className="mt-3">
      Questa pagina spiega quali dati tratta EvLY, perché, con chi sono condivisi e quali sono i tuoi diritti,
      conformemente alla legge federale svizzera sulla protezione dei dati (LPD).
    </p>

    <Section title="1. Chi è responsabile dei tuoi dati">
      <p>André Martins, editore di EvLY, Ginevra (Svizzera) (vedi le <a href="/mentions-legales" className="underline">note legali</a>). Per qualsiasi domanda o richiesta sui tuoi dati: <strong>info@evly.ch</strong>.</p>
    </Section>

    <Section title="2. I dati trattati">
      <ul className="list-disc pl-5 space-y-1.5">
        <li><strong>Il tuo account</strong>: pseudonimo, nome, cognome (facoltativo), indirizzo email, lingua scelta per
          l’app, password (conservata solo in forma cifrata, mai leggibile), il tuo identificativo Google se accedi con
          Google e, durante un cambio d’indirizzo, il nuovo indirizzo in attesa di conferma (al massimo 24 ore).</li>
        <li><strong>Risposta a un invito senza account</strong>: il tuo nome e la tua risposta (vengo / forse / passo),
          oltre a un identificativo conservato nel tuo browser per ritrovare la tua risposta. Cancellati alla fine del
          Evento, o subito con «Ritira la mia risposta». Se poi crei un account o accedi, la tua risposta vi viene
          collegata.</li>
        <li><strong>Uscita organizzata senza account</strong> («Organizza un’uscita»): il tuo nome, la tua uscita (titolo,
          data, luogo) e un identificativo conservato nel browser per seguire le risposte. Cancellati con l’uscita, il
          giorno dopo la sua data. Se poi crei un account o accedi, le tue uscite vi vengono collegate.</li>
        <li><strong>Inviti in un Cerchio</strong>: se un membro ti invita con il tuo pseudonimo o la tua email, l’invito
          (chi ti invita, in quale Cerchio) è conservato finché non lo accetti o lo rifiuti.</li>
        <li><strong>Segnalazioni e persone nascoste</strong>: se segnali un messaggio, una copia cifrata del messaggio, il
          tuo eventuale motivo e il tuo pseudonimo sono trasmessi all’amministratore di EvLY; la copia è cancellata appena
          la segnalazione è trattata. La persona segnalata non sa chi l’ha segnalata. La lista delle persone che nascondi
          è visibile solo a te.</li>
        <li><strong>Suggerimenti</strong> («Proponi un miglioramento»): il tuo messaggio, il suo tipo (idea, problema,
          altro), il dispositivo e la versione dell’app usati e l’eventuale risposta del team. Letti solo
          dall’amministratore di EvLY, che li riceve anche per email; eliminati con il tuo account.</li>
        <li><strong>Foto del profilo e foto del Cerchio</strong> (facoltative): la foto che aggiungi al tuo profilo, o a un
          Cerchio che gestisci. EvLY la ritaglia e ne rimuove tutti i metadati (compresa la posizione GPS) prima di salvarla.
          Una foto sostituita o rimossa viene cancellata; la tua foto del profilo anche con il tuo account, quella di un Cerchio
          con il Cerchio. Se qualcuno segnala una foto, l'amministrazione di EvLY la vede con l'eventuale motivo e può
          rimuoverla.</li>
        <li><strong>Discussione dei Cerchi</strong> (se il Cerchio l'ha attivata): i tuoi messaggi, foto e reazioni, visibili ai membri
          del Cerchio. Sono cifrati nella banca dati come quelli degli eventi e <strong>cancellati automaticamente dopo 7 giorni</strong>,
          foto comprese. Nei Cerchi di un’<strong>Organizzazione</strong>, i messaggi sono conservati <strong>3 mesi</strong> e le foto <strong>1 mese</strong>.</li>
        <li><strong>Organizzazioni</strong> (associazioni a più livelli): i Cerchi di cui fai parte nell’Organizzazione e il tuo ruolo in ciascuno. L’amministrazione e la direzione dell’Organizzazione vedono i membri e i loro ruoli, e una persona della direzione può entrare in qualsiasi Cerchio; appare allora tra i membri e può leggerne la Discussione. Il ruolo serve a stabilire che cosa puoi fare e che cosa ricevi. La direzione e l’amministrazione hanno anche un <strong>cockpit</strong>: gli eventi che vedono già, le richieste di adesione e <strong>cifre per squadra</strong> (membri, risposte, attività), senza monitoraggio individuale; possono riceverne un riepilogo per email ogni lunedì. Queste informazioni vengono cancellate quando lasci il Cerchio, o con il tuo account. Le nomine e rimozioni di amministratori, così come le uscite e le rimozioni dall’Organizzazione, sono registrate in una <strong>cronologia</strong> visibile agli amministratori (chi, quando), conservata finché l’Organizzazione esiste.</li>
        <li><strong>«Sono libero/a»</strong> (se il Cerchio l'ha attivato): il momento scelto (adesso o stasera), le etichette di attività
          e la parola facoltativa, visibili ai membri dei Cerchi in cui ti dichiari libero/a. Nessuna posizione viene registrata. Queste
          informazioni sono <strong>cancellate automaticamente</strong> alla fine del momento scelto (3 ore, oppure le 4 del mattino per
          «stasera»).</li>
        <li><strong>Scopri</strong>: consultare eventi e idee per uscire non crea alcun dato su di te (nessun account richiesto, nessun
          tracciamento); il luogo scelto (città o paese) e il raggio restano sul tuo dispositivo. Se scegli «<strong>Vicino a me</strong>», la tua posizione approssimativa (arrotondata a circa 1 km) viene inviata al nostro server solo per trovare le uscite vicine: non viene né salvata né conservata sul tuo dispositivo. Il pulsante «Localizzami» della mappa usa la tua posizione esatta solo per mostrare il punto blu sul tuo schermo: non viene mai inviata. Le località provengono dall'elenco ufficiale di swisstopo e, per la Francia, dall'elenco ufficiale dei comuni (geo.api.gouv.fr), conservati sul nostro server. Gli annunci provengono da agende pubbliche, da OpenStreetMap o dal
          team di EvLY; il nostro server li recupera senza trasmettere nulla che ti riguardi. Se <strong>segnali un errore</strong>, il tuo
          messaggio viene inviato per email all'amministratore di EvLY. Se chiedi di essere avvisato per <strong>«Pubblica un evento
          pubblico»</strong>, il tuo nome, la tua email e le informazioni facoltative (locale, città, messaggio) sono conservati per
          ricontattarti all'apertura, poi cancellati al più tardi due anni dopo o insieme al tuo account.</li>
        <li><strong>Ciò che pubblichi</strong>: messaggi e reazioni, risposte agli eventi (sì / forse / no), voti, informazioni
          degli eventi, foto, messaggi vocali e file, passaggi in car pooling, partecipazioni ai giochi (Babbo Natale segreto,
          Killer, parola trappola, squadre e punteggi, risposte e punti del quiz) e a una colletta (importo, pagamento segnalato), spese e
          rimborsi.</li>
        <li><strong>Assemblee</strong> (funzione da attivare in un evento): la tua presenza (sul posto o a distanza), la
          delega che dai o ricevi e i tuoi voti. A <strong>scrutinio segreto</strong>, EvLY registra separatamente che hai
          votato e la scheda stessa, senza legame tra i due: nessuno, né l’organizzatore né l’amministratore di EvLY, può
          risalire a come hai votato. Per alzata di mano, il tuo voto figura nei risultati e nel verbale. Il{' '}
          <strong>verbale</strong> (PDF) indica <strong>nome e cognome</strong> dei presenti, delle persone rappresentate e
          dei candidati; è scaricato dall’organizzatore o dal segretario o dalla segretaria e inviato per email al
          creatore dell’evento alla chiusura dell’assemblea.</li>
        <li><strong>Materiale</strong> (inventario di un Cerchio o di un’Organizzazione, funzione da attivare in un evento): gli oggetti e dove sono riposti; per ogni prenotazione, chi ha preso il materiale e quando, e il suo stato alla restituzione (con una nota). Conservato con l’inventario, anche dopo la fine dell’evento, per sapere chi lo ha ancora; il tuo nome viene tolto se elimini il tuo account.</li>
        <li><strong>Fornitori</strong> (funzione da attivare in un evento): i contatti dei fornitori aggiunti dalla squadra (nome, persona di contatto, telefono, email, sito, indirizzo, note) restano nella rubrica del Cerchio finché il Cerchio esiste, o finché un organizzatore non li elimina dalla rubrica. Il seguito proprio di un evento (stato, importi, note, commenti cifrati, documenti come preventivi e contratti) viene cancellato con l’evento; nella rubrica resta solo una riga di cronologia (nome dell'evento, data, stato finale e totale). Importi e documenti sono visibili solo agli organizzatori, a meno che un organizzatore scelga di mostrarli a tutti i partecipanti dell’evento.</li>
        <li><strong>Dati tecnici</strong>: il tuo stato online nei tuoi Cerchi, la tua sessione di accesso (conservata nel browser o nell’app, valida 30 giorni dopo l’ultimo utilizzo; «Esci da tutti i dispositivi», in Il mio profilo, chiude tutte le altre), la data del tuo ultimo utilizzo di EvLY (all’ora, per contare i membri attivi), la data in cui hai
          consultato ogni scheda di un evento (per segnalare le novità, cancellata con l’evento) e l’indirizzo IP registrato
          nei log del server per la sicurezza.</li>
        <li><strong>Notifiche delle app Android e iPhone</strong>: se le autorizzi, l’identificativo di notifica del tuo
          telefono, cancellato quando esci. Una notifica indica solo chi ha scritto e in quale evento, Cerchio o sondaggio —
          mai il contenuto di un messaggio. Puoi disattivarle in qualsiasi momento nelle impostazioni del telefono.</li>
        <li><strong>Consultazione senza rete</strong>: perché tu possa vedere i tuoi Cerchi e i tuoi eventi senza connessione, l’ultima versione di ciò che hai consultato (elenchi, schede degli eventi, ultimi messaggi delle chat, compiti, scaletta, tragitti…) e la locandina dei tuoi eventi dei prossimi giorni sono salvate sul tuo dispositivo, nello spazio privato dell’app o del browser. Nulla viene inviato altrove. Queste copie vengono cancellate quando esci, quando elimini il tuo account e al più tardi dopo 21 giorni.</li>
      </ul>
      <p>Non raccogliamo né data di nascita, né posizione, né rubrica.</p>
    </Section>

    <Section title="3. Perché li usiamo">
      <p>
        Unicamente per far funzionare EvLY: permetterti di organizzare eventi con i tuoi Cerchi, inviarti le email utili
        (conferma dell’account, nuovi eventi, promemoria, menzioni, riepilogo settimanale disattivabile) e proteggere il
        servizio dagli abusi.
        <strong> Niente pubblicità, niente vendita di dati, niente profilazione.</strong>
      </p>
    </Section>

    <Section title="4. Chi vede cosa">
      <ul className="list-disc pl-5 space-y-1.5">
        <li>Gli altri membri vedono il tuo <strong>pseudonimo</strong> e il tuo <strong>nome</strong>. Il tuo <strong>cognome</strong> è visibile a te e all’amministratore di EvLY (per l’assistenza); i membri dei tuoi Cerchi lo vedono anche se l’hai scelto in «Il mio profilo» e, in un’<strong>Organizzazione</strong>, lo vedono i suoi responsabili e la sua direzione per gestire i membri. Non è mai mostrato agli invitati esterni né in Scopri.</li>
        <li>I membri di un Cerchio vedono i suoi eventi e i suoi membri; il contenuto di un evento (chat, foto, spese…) è
          riservato alle persone che vi si sono unite.</li>
        <li>Una persona invitata a un solo evento vede solo quell’evento, niente del Cerchio.</li>
        <li>Chiunque abbia il <strong>link d’invito</strong> di un evento ne vede titolo, data, luogo, descrizione e numero
          di partecipanti; i nomi dei partecipanti solo dopo aver risposto. L’anteprima del link nelle app di messaggistica
          (WhatsApp…) mostra solo titolo, data, numero di partecipanti e nome di chi organizza. Il creatore dell’evento può
          rinnovare il link in qualsiasi momento; quello vecchio smette allora di funzionare.</li>
        <li>Un evento a sorpresa è invisibile alle persone a cui è nascosto.</li>
        <li>Foto, messaggi vocali e file sono accessibili solo da EvLY, tramite link temporanei riservati ai membri.</li>
        <li>La tua <strong>foto del profilo</strong> è visibile alle persone con cui condividi un Cerchio o un evento, e la foto
          di un Cerchio ai suoi membri. Per essere mostrate rapidamente, queste due foto hanno un indirizzo fisso, lungo e
          impossibile da indovinare, comunicato solo a queste persone.</li>
        <li>I messaggi (chat degli eventi e dei sondaggi) sono <strong>cifrati nella banca dati</strong>, con una chiave
          conservata separatamente: una copia della banca dati non permette di leggerli. Le email di menzione indicano
          solo chi ti ha menzionato e in quale evento, senza il contenuto del messaggio.</li>
        <li>Non sono invece <strong>cifrati end-to-end</strong>: l’amministratore tecnico di EvLY può accedervi, solo
          quando è necessario al funzionamento o alla sicurezza del servizio.</li>
      </ul>
    </Section>

    <Section title="5. I nostri fornitori e il trasferimento all’estero">
      <p>EvLY si appoggia ai seguenti fornitori, che trattano dati per nostro conto:</p>
      <ProcessorTable rows={processors} head={['Fornitore', 'Ruolo', 'Paese', 'Garanzia']} />
      <p>
        I tuoi dati (account, messaggi, evento, foto, file) sono ospitati in Svizzera presso Infomaniak e non lasciano la Svizzera per l’archiviazione. Intervengono ancora solo i servizi elencati negli Stati Uniti: Google e Apple per consegnare le notifiche ai telefoni (senza il contenuto dei messaggi) e Google e Apple per l’accesso con il loro account (se lo scegli). I caratteri sono serviti dai nostri server: aprendo il sito, il tuo indirizzo IP non viene trasmesso a Google. Gli Stati Uniti non offrono in generale un livello di protezione equivalente a quello svizzero: questi trasferimenti sono regolati dalla certificazione del fornitore secondo lo Swiss-U.S. Data Privacy Framework, riconosciuto dal Consiglio federale dal 15 settembre 2024, oppure dalle clausole contrattuali tipo, adattate al diritto svizzero, del suo contratto di trattamento dei dati.
      </p>
    </Section>

    <Section title="6. Per quanto tempo li conserviamo">
      <ul className="list-disc pl-5 space-y-1.5">
        <li><strong>Evento</strong>: eliminati automaticamente 24 ore dopo la loro data di fine (al massimo 3 settimane dopo l’inizio),
          con tutto il loro contenuto — messaggi, messaggi vocali, foto, file, passaggi, spese. Se erano state registrate
          spese, poco prima i membri ricevono un riepilogo per email. Il creatore dell’evento e gli organizzatori del Cerchio
          possono conservarne un <strong>riepilogo PDF</strong> (info, partecipanti con nome e pseudonimo, lista d’attesa,
          turni, spese e rimborsi, voti, risultati dell’assemblea e dei giochi conclusi, Babbo Natale segreto dopo la
          rivelazione, colletta con il contributo di ciascuno; mai la chat): scaricandolo, o per email poco prima dell’eliminazione se hanno attivato questa opzione. Il
          verbale di un’assemblea è inviato per email al creatore dell’evento alla sua chiusura: spetta poi all’associazione
          conservarlo.</li>
        <li><strong>Sondaggi sulle date</strong>: eliminati appena diventano un evento (la loro conversazione è ripresa nel
          Evento), altrimenti automaticamente il giorno dopo l’ultima data proposta, e al più tardi 30 giorni dopo la loro
          creazione, con i loro voti e la loro chat.</li>
        <li><strong>Album ricordo</strong>: chiunque abbia il link o il codice QR di un album può vederne le foto, aggiungerne e scaricarle, senza account. Per ogni foto conserviamo il nome indicato, un identificativo casuale del dispositivo (salvato nel browser, per poter togliere le proprie foto e contare i cuori) e, se la persona era connessa, il suo account. Le foto vengono rifatte dal server senza i loro metadati (posizione GPS compresa). L’album viene cancellato automaticamente 7 giorni dopo la serata, anche se l’evento lo è prima. Chi ha aggiunto una foto può toglierla in qualsiasi momento; l’organizzazione (chi ha creato l’evento, organizzatori del Cerchio) può nascondere o togliere qualsiasi foto. Chi compare in una foto e non lo desidera può chiederne la rimozione all’organizzazione o a info@evly.ch.</li>
        <li><strong>Album senza evento</strong> (www.evly.ch/nouvel-album): per aprire un album senza account registriamo il nome dell'album, la data della festa, il tuo nome e, se lo indichi, il tuo indirizzo email. L'email serve solo a inviarti il link dell'album e un promemoria il giorno prima della cancellazione; viene cancellata con l'album. Un album senza account è limitato a 100 foto e viene cancellato 3 giorni dopo la festa; se poi crei un account, passa al tuo account (600 foto, cancellato 7 giorni dopo la festa). Per evitare abusi, un dispositivo può avere un solo album senza account in corso e una stessa connessione internet può crearne al massimo 3 al giorno (contatore in memoria, indirizzo non registrato).</li>
        <li><strong>Film della serata</strong>: il breve film creato con le foto di un album (musica compresa) viene realizzato interamente nel tuo telefono o nel tuo browser. Non viene né inviato né conservato da EvLY; sei tu a decidere se salvarlo o condividerlo.</li>
        <li><strong>Capsule del tempo</strong> (funzione da attivare in un evento): i messaggi, le foto e i messaggi vocali depositati sono conservati fino alla data di apertura scelta da chi ha creato l’evento (al massimo un anno dopo l’evento), anche dopo l’eliminazione dell’evento, poi cancellati automaticamente 30 giorni dopo l’apertura. I testi sono cifrati, le foto rifatte senza i loro metadati (posizione GPS compresa). Prima dell’apertura ognuno vede solo i propri contributi e può ritirarli fino alla sigillatura; eliminare il proprio account cancella i propri contributi.</li>
        <li><strong>Fornitori</strong>: rubrica del Cerchio conservata finché il Cerchio esiste (o fino all'eliminazione dalla rubrica); seguito, importi e documenti di un evento cancellati con l’evento.</li>
        <li><strong>Account</strong>: conservato finché non lo elimini.</li>
        <li><strong>Log del server</strong>: 7 giorni, poi cancellati automaticamente.</li>
        <li><strong>Copie di sicurezza</strong>: ogni notte viene fatta una copia della banca dati, conservata 14 giorni sul server e 30 giorni su Swiss Backup (Infomaniak, Svizzera), insieme a una copia di foto e file. Servono solo a ripristinare EvLY in caso di guasto; un evento eliminato può restarvi fino a 30 giorni.</li>
        <li><strong>Visite della pagina di presentazione e dell’opuscolo, numero di messaggi inviati</strong>: solo totali
          giornalieri, che non contengono alcun dato personale.</li>
      </ul>
    </Section>

    <Section title="7. I tuoi diritti">
      <ul className="list-disc pl-5 space-y-1.5">
        <li><strong>Accesso</strong>: ottenere una copia dei tuoi dati scrivendo a info@evly.ch — risposta entro 30
          giorni.</li>
        <li><strong>Rettifica</strong>: modificare nome e cognome in «Il mio profilo».</li>
        <li><strong>Cancellazione</strong>: eliminare il tuo account in qualsiasi momento da «Il mio profilo» («Elimina il mio
          account»). I tuoi dati personali sono allora cancellati; i Cerchi e gli eventi che hai creato passano ad altri
          membri, e le foto che vi hai condiviso restano loro visibili fino alla fine dell’evento.</li>
        <li><strong>Notifiche</strong>: scegliere in «Notifiche» se riceverle via push, per email o entrambi, e
          disattivare il riepilogo settimanale.</li>
        <li><strong>Reclamo</strong>: puoi rivolgerti all’Incaricato federale della protezione dei dati e della
          trasparenza (IFPDT, edoeb.admin.ch).</li>
      </ul>
    </Section>

    <Section title="8. Sicurezza">
      <p>
        Connessione cifrata (HTTPS), password cifrate, accesso alle foto riservato ai membri, limitazione dei tentativi
        di accesso. In caso di fuga di dati che presenti un rischio elevato per te, informeremo l’IFPDT e le persone
        interessate.
      </p>
    </Section>

    <Section title="9. Cookie e archiviazione nel browser">
      <p>
        EvLY non usa alcun cookie pubblicitario né di misurazione dell’audience. Il tuo browser conserva solo la tua
        sessione di accesso e alcune preferenze (per esempio la lingua). Se accedi con Google, Google può depositare i
        propri cookie.
      </p>
      <p className="mt-2">
        La pagina di presentazione (evly.ch/decouvrir.html) e gli opuscoli PDF (evly.ch/brochure ed evly.ch/brochure-pro) contano le visite in modo
        anonimo: viene registrato solo un totale giornaliero, senza cookie, senza indirizzo IP e senza alcun
        identificativo. Sulla pagina di presentazione, le persone già connesse a EvLY non sono contate. Allo stesso modo,
        alcune tappe dell’iscrizione (clic su «Crea il mio account» o «Organizza un’uscita», uscita creata o condivisa,
        iscrizione, conferma dell’email, primo evento) sono contate in totali giornalieri, senza sapere chi le ha fatte.
        Se arrivi da un link di una campagna (per esempio evly.ch/pere-noel?src=instagram), il nome della fonte (Instagram,
        manifesto…) è conservato per 30 giorni solo sul tuo dispositivo e, se crei il tuo account, un’iscrizione è aggiunta al
        totale di quella fonte, sempre senza sapere chi sei.
      </p>
    </Section>

    <Section title="10. Età minima">
      <p>EvLY è riservato alle persone dai 16 anni in su.</p>
    </Section>

    <Section title="11. Modifiche">
      <p>
        Questa informativa può cambiare; la data della versione qui sopra indica l’ultimo aggiornamento. In caso di
        cambiamento importante, ne sarai informato/a nell’app.
      </p>
    </Section>
  </>,
};
export default it;
