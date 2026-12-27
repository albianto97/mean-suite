# ALBI · Otto app

## Confronto di albianto97/mean-suite

I tre archivi pubblici sono stati verificati tramite gli identificativi dei commit.

| Ramo | Commit | Rispetto a master | Scelta |
| --- | --- | --- | --- |
| master | fc2d741b0a4311a0e515aef0166bed04fb4462e5 | Base | Mantenute le novità di ALBI Famiglia e ripristinata la disattivazione delle statistiche Angular |
| chatty | 3450b5d7e71db2932f0a5265a34de1fe51e21aef | 0 avanti, 4 indietro | Già compreso in master |
| TOMBOLA | 26021f5aefa143ba51049acaa09ddf3c52253a06 | 3 avanti, 9 indietro | Integrati modulo, API e accessi senza sostituire i file condivisi con versioni precedenti |

La patch albi-famiglia.patch nella cartella ALBI è cumulativa e parte da master fc2d741. È destinata a un ramo nuovo del repository della suite, ad esempio albi/famiglia-tombola. Se la copia di lavoro contiene già modifiche di ALBI Famiglia evita di applicarla direttamente. Confronta i file prima del merge. Il gioco Nomi Cose Città rimane separato.

## Tombola

In locale avvia come indicato in LEGGIMI.txt. Seleziona Giochi, poi Tombola. Per una configurazione esistente aggiungi tombola a PROJECT_KEYS se impostata, riavvia e assegna l’accesso agli utenti dal pannello amministrativo. Per aggiungere la scheda a una home personalizzata usa Personalizza schede.

La sala è comune agli utenti abilitati, distinta dallo spazio Famiglia. Usa una sola istanza del server. Un editor può generare il primo mazzo, stampare il PDF di 500 pagine e creare una partita. Stampa solo le pagine necessarie. Il gestore e gli amministratori possono estrarre, segnare un numero, annullare e concludere. Chi assiste può richiamare una cartella tramite il suo codice e controllare le combinazioni. Se perdi la connessione premi Aggiorna.

La partita resta salvata fino alla conclusione. Concludi elimina la partita dopo conferma. Solo l’amministratore può rigenerare un mazzo esistente, a partita ferma. In quel caso non riutilizzare i fogli precedenti perché ai codici corrisponderanno cartelle nuove.
