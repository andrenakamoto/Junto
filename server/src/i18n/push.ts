// Textes fixes des notifications push (lib/push.ts pushContent), par langue.
// {from} = @pseudo de l'auteur, {plan} = titre, {circle} = nom du Cercle, {old} = ancien nom.
type PushTexts = {
  someone: string; newMessage: string; mention: string; newPlanTitle: string; newPlan: string;
  planNews: string; santa: string; santaNews: string; killerNews: string; assembly: string; assemblyNews: string;
  wheel: string; matchNews: string; waitlist: string; volunteers: string; shiftSoon: string; words: string; wordsNews: string;
  teams: string; teamsNews: string; pot: string; potNews: string; membersNews: string; planReminder: string;
  poll: string; pollReminder: string; rides: string; ridesNews: string; newPollTitle: string; newPoll: string; pollDates: string;
  quiz: string; quizNews: string; joinRequest: string; renamed: string; invite: string; joinAccepted: string; suggestionDone: string; suggestionPlanned: string;
  availableNow: string; availableTonight: string;
};

export const PUSH_TEXTS: Record<'fr' | 'de' | 'it' | 'en', PushTexts> = {
  fr: {
    pollDates: '{from} a ajouté des dates au sondage : {plan}', quiz: 'Quiz', quizNews: 'Du nouveau dans le quiz',
    someone: 'Quelqu’un', newMessage: 'Nouveau message de {from}', mention: '{from} t’a mentionné(e)',
    newPlanTitle: 'Nouvel événement', newPlan: '{from} propose un nouvel événement : {plan}', planNews: 'Du nouveau dans l’événement',
    santa: 'Père Noël secret', santaNews: 'Du nouveau pour le Père Noël secret', killerNews: 'Du nouveau dans la partie de Killer',
    assembly: 'Assemblée', assemblyNews: 'Du nouveau pour l’assemblée', wheel: 'La roue a parlé !', matchNews: 'Du nouveau dans un match',
    waitlist: 'Une place s’est libérée, tu es dedans !', volunteers: 'Planning', shiftSoon: 'Ton poste commence bientôt',
    words: 'Le mot piège', wordsNews: 'Du nouveau dans le mot piège', teams: 'Équipes', teamsNews: 'Du nouveau pour les équipes',
    pot: 'Cagnotte', potNews: 'Du nouveau dans la cagnotte', membersNews: 'Du changement chez les participants',
    planReminder: 'C’est demain ! Pense à vérifier les détails de l’événement', poll: 'Sondage',
    pollReminder: 'Ton sondage se termine demain : crée l’événement tant qu’il est temps', rides: 'Covoiturage',
    ridesNews: 'Du nouveau dans le covoiturage', newPollTitle: 'Nouveau sondage', newPoll: '{from} lance un sondage : {plan}',
    joinRequest: '{from} demande à rejoindre le Cercle', renamed: '{from} a renommé le Cercle « {old} » en « {circle} »',
    invite: '{from} t’invite à rejoindre le Cercle', joinAccepted: 'Ta demande est acceptée : bienvenue dans le Cercle !',
    suggestionDone: 'Ta suggestion a été réalisée 🎉 Merci !', suggestionPlanned: 'Ta suggestion est prévue 🙌 Merci !', availableNow: '{from} est dispo maintenant 🟢', availableTonight: '{from} est dispo ce soir 🟢',
  },
  de: {
    pollDates: '{from} hat der Umfrage Termine hinzugefügt: {plan}', quiz: 'Quiz', quizNews: 'Neues im Quiz',
    someone: 'Jemand', newMessage: 'Neue Nachricht von {from}', mention: '{from} hat dich erwähnt',
    newPlanTitle: 'Neues Event', newPlan: '{from} schlägt ein neues Event vor: {plan}', planNews: 'Neues im Event',
    santa: 'Wichteln', santaNews: 'Neues beim Wichteln', killerNews: 'Neues im Killer-Spiel',
    assembly: 'Versammlung', assemblyNews: 'Neues zur Versammlung', wheel: 'Das Rad hat entschieden!', matchNews: 'Neues in einem Match',
    waitlist: 'Ein Platz ist frei geworden, du bist dabei!', volunteers: 'Einsatzplan', shiftSoon: 'Dein Einsatz beginnt bald',
    words: 'Das Fallenwort', wordsNews: 'Neues beim Fallenwort', teams: 'Teams', teamsNews: 'Neues bei den Teams',
    pot: 'Geschenkkasse', potNews: 'Neues in der Geschenkkasse', membersNews: 'Änderung bei den Teilnehmenden',
    planReminder: 'Morgen ist es so weit! Schau dir die Details des Events an', poll: 'Umfrage',
    pollReminder: 'Deine Umfrage endet morgen: Erstelle das Event, solange es geht', rides: 'Fahrgemeinschaft',
    ridesNews: 'Neues bei der Fahrgemeinschaft', newPollTitle: 'Neue Umfrage', newPoll: '{from} startet eine Umfrage: {plan}',
    joinRequest: '{from} möchte dem Kreis beitreten', renamed: '{from} hat den Kreis «{old}» in «{circle}» umbenannt',
    invite: '{from} lädt dich in den Kreis ein', joinAccepted: 'Deine Anfrage ist angenommen: Willkommen im Kreis!',
    suggestionDone: 'Dein Vorschlag wurde umgesetzt 🎉 Danke!', suggestionPlanned: 'Dein Vorschlag ist geplant 🙌 Danke!', availableNow: '{from} hat jetzt Zeit 🟢', availableTonight: '{from} hat heute Abend Zeit 🟢',
  },
  it: {
    pollDates: '{from} ha aggiunto delle date al sondaggio: {plan}', quiz: 'Quiz', quizNews: 'Novità nel quiz',
    someone: 'Qualcuno', newMessage: 'Nuovo messaggio di {from}', mention: '{from} ti ha menzionato/a',
    newPlanTitle: 'Nuovo evento', newPlan: '{from} propone un nuovo evento: {plan}', planNews: 'Novità nell’evento',
    santa: 'Babbo Natale segreto', santaNews: 'Novità per il Babbo Natale segreto', killerNews: 'Novità nella partita di Killer',
    assembly: 'Assemblea', assemblyNews: 'Novità per l’assemblea', wheel: 'La ruota ha parlato!', matchNews: 'Novità in un match',
    waitlist: 'Si è liberato un posto, ci sei!', volunteers: 'Turni', shiftSoon: 'Il tuo turno inizia presto',
    words: 'La parola trappola', wordsNews: 'Novità nella parola trappola', teams: 'Squadre', teamsNews: 'Novità per le squadre',
    pot: 'Colletta', potNews: 'Novità nella colletta', membersNews: 'Cambiamenti tra i partecipanti',
    planReminder: 'È domani! Ricordati di controllare i dettagli dell’evento', poll: 'Sondaggio',
    pollReminder: 'Il tuo sondaggio termina domani: crea l’evento finché sei in tempo', rides: 'Car pooling',
    ridesNews: 'Novità nel car pooling', newPollTitle: 'Nuovo sondaggio', newPoll: '{from} lancia un sondaggio: {plan}',
    joinRequest: '{from} chiede di unirsi al Cerchio', renamed: '{from} ha rinominato il Cerchio «{old}» in «{circle}»',
    invite: '{from} ti invita a unirti al Cerchio', joinAccepted: 'La tua richiesta è stata accettata: benvenuto/a nel Cerchio!',
    suggestionDone: 'Il tuo suggerimento è stato realizzato 🎉 Grazie!', suggestionPlanned: 'Il tuo suggerimento è previsto 🙌 Grazie!', availableNow: '{from} è libero/a adesso 🟢', availableTonight: '{from} è libero/a stasera 🟢',
  },
  en: {
    pollDates: '{from} added dates to the poll: {plan}', quiz: 'Quiz', quizNews: 'Something new in the quiz',
    someone: 'Someone', newMessage: 'New message from {from}', mention: '{from} mentioned you',
    newPlanTitle: 'New event', newPlan: '{from} suggests a new event: {plan}', planNews: 'Something new in the event',
    santa: 'Secret Santa', santaNews: 'Something new in the Secret Santa', killerNews: 'Something new in the Killer game',
    assembly: 'Assembly', assemblyNews: 'Something new for the assembly', wheel: 'The wheel has spoken!', matchNews: 'Something new in a match',
    waitlist: 'A spot opened up, you’re in!', volunteers: 'Schedule', shiftSoon: 'Your shift starts soon',
    words: 'The trap word', wordsNews: 'Something new in the trap word', teams: 'Teams', teamsNews: 'Something new for the teams',
    pot: 'Gift pot', potNews: 'Something new in the gift pot', membersNews: 'Changes among the participants',
    planReminder: 'It’s tomorrow! Remember to check the event’s details', poll: 'Poll',
    pollReminder: 'Your poll ends tomorrow: create the event while there’s still time', rides: 'Car sharing',
    ridesNews: 'Something new in car sharing', newPollTitle: 'New poll', newPoll: '{from} started a poll: {plan}',
    joinRequest: '{from} wants to join the Circle', renamed: '{from} renamed the Circle “{old}” to “{circle}”',
    invite: '{from} invites you to join the Circle', joinAccepted: 'Your request was accepted: welcome to the Circle!',
    suggestionDone: 'Your suggestion has been done 🎉 Thank you!', suggestionPlanned: 'Your suggestion is planned 🙌 Thank you!', availableNow: '{from} is free now 🟢', availableTonight: '{from} is free tonight 🟢',
  },
};
