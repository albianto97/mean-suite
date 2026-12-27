# ALBI · Famiglia e collaudo

Destinazione della suite indicata dal proprietario • https://github.com/albianto97/mean-suite.git

## Prova in locale

Dal pacchetto completo estrai ALBI, apri Avvia.bat oppure usa Node 24 con `node avvia.mjs`. Accedi come ada@albi.test e apri Famiglia. Crea un nucleo, espandi Componenti e inviti e indica leo@albi.test. Seleziona Agenda e le app desiderate, genera l’invito e copia il link. Aprilo in una finestra privata sullo stesso computer, accedi come Leo e accetta. In rete pubblica il link, il QR e WhatsApp useranno PUBLIC_URL. In locale il link funziona soltanto sul PC della demo.

Ogni account appartiene a un nucleo alla volta. Un invito è destinato a un account registrato, scade dopo 48 ore e funziona una volta sola. Il gestore può revocarlo o rimuovere un membro. Un nuovo invito può estendere i permessi di un membro. Per ridurli rimuovi il membro e invitalo di nuovo. Le abilitazioni ALBI continuano a valere. Gli utenti vedono il nome prima della chiocciola dei componenti e le sezioni assegnate. Aggiorna per vedere le modifiche.

Le sezioni Famiglia hanno registri separati dalle app personali. Le nuove voci restano nel nucleo anche se l’autore esce. Rimuovi prima le voci che non vuoi lasciare. La chiusura del nucleo elimina il registro, senza toccare le app personali.

- Agenda e voci con data compaiono nel Calendario, con gli stessi permessi. Le attività completate e le leghe concluse non compaiono.
- Spese usa movimenti con segno e obiettivi sul saldo comune. Frigo contiene scorte e acquisti da spuntare. Valigia è una checklist condivisa, con nome del viaggio nel titolo.
- Regali consente di escludere un destinatario dalla sorpresa anche nel calendario. Appunti comprende solo testi inseriti nello spazio comune.
- Ping Pong calcola Elo separati sui risultati già registrati tra componenti attuali, singolo e doppio. Sanremo permette una lega con voto segreto sul vincitore fino alla conferma del creatore.

## Pubblicazione da completare

1. Con accesso in scrittura a GitHub controlla il ramo principale e i cambiamenti recenti. Crea albi/famiglia da quel ramo. Riporta il contenuto della cartella suite alla radice del repository. Il file patch nel pacchetto completo è generato rispetto al ramo master pubblico fc2d741. Verifica prima con `git apply --check percorso/albi-famiglia.patch`. Se il controllo fallisce confronta le modifiche con la versione remota. Non applicare sia la copia sia la patch. Escludi dati locali, .env e dipendenze.
2. Per il collaudo usa MongoDB Atlas su un database separato e un account dedicato. Predisponi le variabili del backend indicate in .env.example e nella guida Sicurezza. Prima di aprire le registrazioni, crea l’amministratore su database vuoto con `npm run seed` da backend, impostando SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD e SEED_ADMIN_PROJECTS. Rimuovi poi le variabili temporanee. Il comando non promuove account esistenti.
3. Il Dockerfile compila Angular e serve frontend e API sulla stessa origine. render.yaml mantiene il piano gratuito preesistente. Per l’uso continuativo di notifiche e riepiloghi scegli un servizio sempre attivo solo dopo verifica dei costi. Imposta PUBLIC_URL e CORS_ORIGIN sull’origine HTTPS della suite, MFA_KEY di 64 cifre esadecimali e MONGO_URI nel pannello privato. Verifica /health, login e autorizzazioni. Configura archivio persistente dei backup, email, push e Google prima dei test reali.
4. Per il portale separato usa la cartella home su Vercel con ALBI_URL impostato alla suite. Verifica il dominio del gioco prima di assegnare un alias pubblico. Non sostituire il repository del gioco con quello della suite.
5. Con Android e iPhone prova installazione, apertura QR, accesso, accettazione, revoca, passkey, notifica con app chiusa e checklist offline. Verifica email e ripristino su database separato. Mantieni il ramo precedente per il rollback. Nessun servizio cloud o dispositivo fisico è stato collaudato durante la prova locale.
