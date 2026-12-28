# ALBI Suite · Vercel, Render e Atlas

Il progetto usa un unico repository GitHub. La home Angular e le otto app vengono pubblicate su Vercel. Render gestisce API, accesso, chat e promemoria. Nomi Cose Città usa gli stessi servizi. Per WebStorm resta valido `node avvia.mjs` dalla radice.

## 1. GitHub e Atlas

1. Unisci la modifica in master e verifica che siano presenti `suite/Dockerfile.api` e `suite/apps/hub-frontend/vercel.json`. Se usi lo ZIP su una copia precedente, elimina il vecchio `suite/apps/hub-frontend/vercel.mjs`. Mantieni .git e .locale.
2. In MongoDB Atlas apri il progetto ALBI e il cluster albi. In Database Access verifica se esiste albi_render. Se manca crealo con password generata e ruolo readWrite sul solo database albi, limitato al cluster albi. Conserva la password nel gestore di password.
3. In Connect → Drivers copia la stringa per Node.js. Usa albi_render e la relativa password codificata per URL. Inserisci /albi prima del punto interrogativo, mantenendo i parametri del driver. Questa stringa va solo in MONGO_URI su Render.

## 2. Render

1. Apri il Blueprint ALBI Suite e aggiorna il piano sull'ultimo master. Usa il file render.yaml alla radice. Scarta il piano precedente se indica ancora ./Dockerfile. Verifica Root Directory suite, Dockerfile ./Dockerfile.api, contesto ., Francoforte, piano Free, aggiornamenti automatici disattivati e controllo /health. Procedi solo se il piano riguarda il servizio della suite. Se esiste già, aggiorna quello.
2. Inserisci MONGO_URI, SEED_ADMIN_EMAIL e SEED_ADMIN_PASSWORD (temporanea e univoca di almeno 16 caratteri). Il Blueprint genera le chiavi JWT alla creazione. Per MFA_KEY genera 64 caratteri esadecimali nel terminale di WebStorm e conservali al sicuro. Se hai già una chiave mantienila.

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

3. Avvia il servizio. In Connect → Outbound copia gli intervalli di uscita nella IP Access List del progetto Atlas. Evita l'accesso da qualunque IP. Se la prima connessione è fallita ripeti il deploy.
4. Copia l'indirizzo HTTPS effettivo del servizio e apri /health. Attendi la risposta {"ok":true}. Alla radice non c'è una pagina web. Finché manca PUBLIC_URL il server usa il proprio indirizzo per il primo avvio. Dopo la conferma nei log della creazione admin rimuovi entrambe le variabili SEED_ADMIN.

## 3. Vercel

1. Crea un progetto da GitHub → albianto97/mean-suite, ramo di produzione master, Root Directory `suite/apps/hub-frontend`. Seleziona Other e Node.js 24. Lascia installazione, build e output alla configurazione vercel.json.
2. Non occorrono variabili su Vercel. Il file vercel.json contiene le destinazioni pubbliche per API e controllo dello stato. La build ricava da queste regole anche il dominio di Socket.IO. Rimuovi ALBI_API_URL se già presente. Conserva le credenziali solo su Render.
3. Pubblica e copia il dominio stabile di produzione di Vercel. Su Render aggiungi PUBLIC_URL con quel dominio completo di https:// senza percorso né slash finale. Salva e ridistribuisci il backend. Dockerfile.api ricava automaticamente CORS_ORIGIN da PUBLIC_URL. Usa sempre quel dominio per login, passkey e inviti. Se abiliti Google configura il reindirizzamento sul dominio Vercel seguito da /login.

## 4. Collaudo

1. Pubblica prima il backend aggiornato. Controlla /health per il processo e /api/status per la connessione al database. Il secondo deve restituire HTTP 200 con server e database entrambi true. Se il backend è ancora alla vecchia versione, la nuova pagina di avvio non può completare il controllo.
2. Apri /api/status anche sul dominio Vercel. Su /version.json verifica che compaiano versione e identificativo della build. Accedi e apri Sicurezza e dispositivi. Controlla che il servizio in tempo reale si colleghi.
3. Dopo un successivo aggiornamento del frontend, torna a una scheda aperta. Salva eventuali modifiche e premi Aggiorna.

### Backup

Il collaudo automatico utilizza dati temporanei e un secondo database vuoto. Il Blueprint gratuito non configura un archivio persistente. Non usare il filesystem temporaneo del servizio come unica copia di sicurezza. Prima di inserire dati reali, prepara una destinazione persistente, conserva separatamente BACKUP_KEY e MFA_KEY e verifica un ripristino isolato.

Per ripristinare una copia .enc imposta RESTORE_URI su un database di prova vuoto e BACKUP_KEY nel tuo ambiente privato. Dalla cartella suite/backend esegui `node scripts/restore.mjs percorso/copia.enc`. Verifica il contenuto e gli indici. Le sessioni, i token di reset e le sottoscrizioni push sono esclusi. Non usare il database di produzione come destinazione di prova.

### Controlli funzionali

- Apri /health e /api/projects sul dominio Vercel. Devono restituire JSON. Apri /login e ricarica la pagina direttamente.
- Accedi, cambia la password iniziale e verifica che la sessione sopravviva al ricaricamento. Verifica il logout. Le API usano il dominio della pagina e il cookie HttpOnly. Socket.IO usa direttamente Render con il token di accesso.
- Prova chat e notifiche su due dispositivi, un invito e un appunto con scadenza. La sospensione del piano gratuito può ritardare i promemoria. Verifica il recupero tramite amministratore e i backup con ripristino prima di usare dati reali.
- Se cambia il dominio Render aggiorna entrambe le destinazioni HTTPS in vercel.json e il test associato, poi ricostruisci Vercel. Se cambia il dominio Vercel aggiorna PUBLIC_URL e verifica nuovamente le passkey.

## 5. Installazione sul telefono

Apri il dominio HTTPS di produzione nel browser di sistema. Trovi Installa ALBI sulla home pubblica, al login, in Riepilogo e in Notifiche. Su Android conferma la richiesta di Chrome o usa il menu di installazione. Su iPhone usa Safari → Condividi → Aggiungi alla schermata Home → Apri come app web → Aggiungi. Apri l’icona e accedi. La suite richiede la connessione per i dati online. Le notifiche push richiedono anche la configurazione VAPID e il consenso sul dispositivo.

## 6. Servizi rinviati

Lascia assenti ALBI_EMAIL_ENABLED e ALBI_GOOGLE_ENABLED. Gli invii e il login Google rimangono spenti anche con credenziali già presenti. La richiesta di recupero viene gestita dall’amministratore. La lista delle attività future è in [README.md](README.md).

### Solo per un futuro collaudo separato

- Per Brevo verifica il mittente, poi imposta BREVO_API_KEY, MAIL_FROM e PUBLIC_URL. Prima di abilitare ALBI_EMAIL_ENABLED=true ricontrolla le preferenze settimanali. La stessa opzione abilita anche SMTP se configurato. Prova la consegna dalla pagina Sicurezza e dispositivi come amministratore.
- Per Google crea un client OAuth web con il dominio Vercel seguito da /login come URI autorizzato. Imposta GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET e ALBI_GOOGLE_ENABLED=true su Render. Collega l’indirizzo verificato da Sicurezza e dispositivi prima di tentare il login.

## 7. Statistiche della suite e gioco

- Nel progetto Vercel **albi_suite97** abilita Web Analytics prima del deploy. Il frontend usa @vercel/analytics con Angular solo nella versione preparata per Vercel. Il filtro conserva solo la sezione principale degli URL conosciuti, escludendo parametri, frammenti e identificativi. Dopo la pubblicazione verifica che /_vercel/insights/script.js restituisca JavaScript e che le visite appaiano nel pannello.
- Il gioco usa la stessa integrazione Analytics. Il filtro invia il percorso /nomi-cose-citta senza parametri di invito.

## 8. Passaggio alla versione 1.1

1. Unisci la PR in master. Su Render apri albi-suite-omcr e avvia Manual Deploy → Deploy latest commit. Attendi Live e verifica /api/status. PUBLIC_URL deve essere https://albisuite97.vercel.app. Non aggiungere un altro database.
2. Verifica che il progetto Vercel della suite abbia pubblicato lo stesso commit. Se la build termina prima di Render, attendi il nuovo backend prima di provare il gioco.
3. Apri https://albisuite97.vercel.app/nomi-cose-citta. Crea una stanza e usa un altro telefono per aprire il QR o il link WhatsApp senza login. Gioca una manche, ricarica e verifica il rientro. Torna alla suite e controlla i moduli privati.
4. Mantieni attivi i vecchi servizi durante la verifica. Le vecchie stanze e i vecchi link restano sul servizio originale. Per passare ad ALBI crea una nuova stanza e invia il nuovo link. In caso di problemi usa ancora il gioco precedente.

I sorgenti attivi sono in suite/apps/hub-frontend/src/assets/ncc e suite/backend/src/game. La cartella gioco è una copia storica esclusa dall'avvio. Il namespace pubblico /ncc non richiede login. Il namespace principale richiede ancora l'autenticazione. Le stanze vengono salvate in ncc_rooms, escluse dai backup applicativi e soggette a scadenza dopo circa 24 ore di inattività. Mantieni una sola istanza Render perché la gestione in tempo reale è in memoria.
