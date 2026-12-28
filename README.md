# ALBI Suite 1.1

Otto app personali e condivise, accessibili dal telefono e dal computer. [Nomi Cose Città](https://albisuite97.vercel.app/nomi-cose-citta) usa lo stesso frontend, backend e database. Chi riceve un invito può entrare senza account. Chi ha già effettuato l’accesso può salvare un soprannome sul profilo ALBI. In partita il soprannome è libero e non certifica l’identità.

## Stato e aggiornamenti

La suite mostra il logo ALBI durante l’avvio e controlla che il server e il database siano raggiungibili. Se la connessione si interrompe durante un salvataggio, verifica i dati prima di ripetere l’operazione.

- In **Sicurezza e dispositivi** e nelle impostazioni dei moduli trovi versione, stato del server, database e connessione in tempo reale. **Verifica** ripete il controllo.
- La suite controlla gli aggiornamenti all’apertura, quando torni sulla pagina e ogni cinque minuti mentre è visibile. **Più tardi** rimanda l’avviso per la versione corrente fino alla prossima apertura. Salva il lavoro prima di premere **Aggiorna**.
- Il controllo della versione è disponibile nelle build di produzione. Per generare il file version.json usa `npm run build -- --configuration production` nella cartella del frontend.

## Funzioni disponibili

- **Installazione** · Apri il dominio HTTPS della suite nel browser del telefono. Trovi **Installa ALBI** sulla home pubblica, al login e, dopo l’accesso, in **Riepilogo** e **Notifiche**.
- **Android** · Apri ALBI in Chrome e conferma l’installazione. Se manca la richiesta automatica, apri il menu ⋮ e scegli **Aggiungi a schermata Home** o **Installa app**.
- **iPhone** · In Safari scegli **Condividi → Aggiungi alla schermata Home**. Attiva **Apri come app web** se presente e premi **Aggiungi**.
- **Senza rete** · Puoi consultare la lista Valigia salvata sul dispositivo. I dati delle altre app richiedono una connessione.
- **Email** · Gli invii sono sospesi e compare «a breve disponibile». L’indirizzo continua a identificare l’account. **Password dimenticata?** inoltra una richiesta all’amministratore. Le notifiche interne e la condivisione WhatsApp restano indipendenti.
- **Google** · Accesso rinviato. Restano disponibili le credenziali ALBI e, dove configurate, le passkey.

## Ping Pong · Come leggere le classifiche

Apri **Ping Pong → Ponderata, media punti e stagioni** e scegli singolo o coppie. Puoi usare tutto lo storico o selezionare un anno.

- **Ponderata** · Stima la forza di ogni partecipante tenendo conto dei risultati degli avversari. Il valore 50 indica un livello di riferimento intermedio. Un indice di 70 non significa che hai vinto il 70% delle partite.
- **Media punti** · Ogni vittoria vale 3 punti e ogni sconfitta 0. Dividi i punti per le partite giocate. Due vittorie su tre danno 2,00 punti di media.
- **Elo** · Segue l’evoluzione partita dopo partita, con record di vittorie consecutive e picco raggiunto.

Nelle prime due viste la posizione viene assegnata dopo 5 partite contro almeno 3 avversari distinti. Nel doppio ogni coppia è un partecipante. I gruppi senza una catena di sfide in comune restano separati. A parità di valore si condivide la posizione.

La ponderata usa Bradley–Terry con regolarizzazione quadratica. Per ogni confronto diretto usa la frazione di vittorie su tutte le partite e un peso pari al minore tra 3 e il numero di partite. Il punteggio è 100 volte la probabilità stimata di battere un avversario di forza zero nel modello. I dati scarsi vengono avvicinati al centro. La stima viene ricalcolata sui risultati del periodo e non modifica i punti Elo.

## Avvio e pubblicazione

In WebStorm apri la radice del progetto con Node.js 24 ed esegui `node avvia.mjs`. Il primo avvio prepara le dipendenze e compila il frontend se necessario. Apri [ALBI in locale](http://localhost:8080/). Per provare [il gioco](http://localhost:8080/nomi-cose-citta) apri una finestra normale e una privata sullo stesso computer.

Per pubblicare segui [RENDER.md](RENDER.md). Usa il dominio stabile di Vercel sul telefono. Le credenziali del backend rimangono su Render. Conserva la cartella locale privata e le chiavi fuori da Git.

## Idee e priorità future

Le priorità sono proposte da rivedere insieme. Spuntare una voce dopo averla verificata in un ambiente reale e annotare data ed esito nella cronologia.

### Prima di usare dati reali

- [ ] Limitare l’utente Atlas al database albi e controllare gli indirizzi in uscita autorizzati.
- [ ] Collaudare accesso, cambio password, logout e isolamento dei dati tra due famiglie.
- [ ] Configurare backup automatici cifrati, conservazione e prova di ripristino in un database separato.
- [ ] Verificare installazione, aggiornamento e riapertura su Android e iPhone reali.
- [ ] Controllare dipendenze, aggiornamenti di sicurezza e monitoraggio degli errori prima di ogni rilascio.

### Prossimi servizi

- [ ] **Accesso Google** · Configurare OAuth sul dominio definitivo, collegare un account ALBI esistente e provare accesso, secondo fattore e scollegamento.
- [ ] **Invio email** · Verificare il mittente Brevo, provare la consegna e gestire gli errori. Valutare SMTP come alternativa.
- [ ] **Recupero password via email** · Provare link monouso, scadenza e gestione delle richieste amministrative.
- [ ] **Riepilogo settimanale** · Rendere facoltativo l’invio e scegliere giorno, ora e contenuti. Ricontrollare le preferenze salvate prima di riattivare il servizio.
- [ ] **Promemoria e notifiche push** · Configurare VAPID, provare la ricezione ad app chiusa e valutare un backend sempre attivo.
- [ ] **Dominio personalizzato** · Aggiornare indirizzi pubblici, inviti, passkey e reindirizzamenti Google.

### Miglioramenti comuni

- [ ] Ricerca per data, persona e app. Tenere i filtri avanzati nel menu per lasciare libera la home.
- [ ] Calendario condiviso con esportazione delle scadenze e promemoria personalizzati.
- [ ] Collegamenti di invito revocabili con durata e permessi selezionabili.
- [ ] Centro privacy per esportare o eliminare i dati personali.
- [ ] Sincronizzazione offline con gestione dei conflitti e blocco locale sui dispositivi condivisi.
- [ ] Test automatici sulle modifiche GitHub e ambiente di prova separato dalla produzione.

### Idee per le otto app

| App | Prossimi miglioramenti da valutare |
| --- | --- |
| Spese | Budget per categoria, regole per le spese ricorrenti, importazione CSV con controllo duplicati, conguagli dei conti cointestati e storico degli investimenti |
| Ping pong | Statistiche degli scontri diretti, andamento della forza nel tempo e proposte di sfide fra gruppi separati |
| Appunti | Scadenze ricorrenti, rinvio rapido, etichette e allegati privati |
| Frigo | Suggerimenti dagli alimenti in scadenza, lista della spesa condivisa e storico degli sprechi |
| Valigia | Modelli per destinazione, assegnazione degli oggetti e sincronizzazione delle modifiche offline |
| Regali | Budget per occasione, quote da saldare e modalità sorpresa per nascondere le idee al destinatario |
| Sanremo | Leghe tra amici, pronostici per serata e confronto fra edizioni |
| Tombola | Ripresa della partita interrotta, premi personalizzati e modalità schermo condiviso |

### Nomi Cose Città

- [x] Integrare la pagina pubblica, gli inviti WhatsApp e QR, il ritorno alla suite e il soprannome facoltativo.
- [ ] Aggiungere storico personale e classifica tra account verificati, con partecipazione facoltativa.
- [ ] Valutare la sincronizzazione delle stanze fra più istanze del server.

## Cronologia

- **28 dicembre 2026 · 1.1.0** · Gioco multiplayer integrato. Per la migrazione leggi [RENDER.md](RENDER.md).
- **28 dicembre 2026 · 1.0.0** · Avvio guidato, stato dei servizi, avviso di aggiornamento e recupero dopo errori di rete. Verifiche locali di isolamento, ruoli e ripristino su database separato. Restano da collaudare i domini pubblici, i dispositivi fisici e il backup persistente.

- **28 dicembre 2026** · Preparata l’installazione dal browser. Invii email e accesso Google sospesi. Da completare il collaudo sui dispositivi reali.
