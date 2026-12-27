# ALBI Suite · Vercel, Render e Atlas

Il progetto usa un unico repository GitHub. La home Angular e le otto app vengono pubblicate su Vercel. Render gestisce API, accesso, chat e promemoria. Il gioco rimane separato. Per WebStorm resta valido `node avvia.mjs` dalla radice.

## 1. GitHub e Atlas

1. Unisci la modifica in master e verifica che siano presenti `suite/Dockerfile.api` e `suite/apps/hub-frontend/vercel.mjs`. Se usi lo ZIP su una copia precedente, elimina il vecchio `suite/apps/hub-frontend/vercel.json`. Mantieni .git e .locale.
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

1. Crea un progetto da GitHub → albianto97/mean-suite, ramo di produzione master, Root Directory `suite/apps/hub-frontend`. Seleziona Other e Node.js 24. Lascia installazione, build e output alla configurazione vercel.mjs.
2. Per Production imposta ALBI_API_URL all'indirizzo HTTPS di Render senza /api. È un valore pubblico. Non inserire password, chiavi o stringhe Atlas. Se usi solo Production, disattiva le build di anteprima o configura un ambiente di prova separato.
3. Pubblica e copia il dominio stabile di produzione di Vercel. Su Render aggiungi PUBLIC_URL con quel dominio completo di https:// senza percorso né slash finale. Salva e ridistribuisci il backend. Dockerfile.api ricava automaticamente CORS_ORIGIN da PUBLIC_URL. Usa sempre quel dominio per login, passkey e inviti. Se abiliti Google configura il reindirizzamento sul dominio Vercel seguito da /login.

## 4. Collaudo

- Apri /health e /api/projects sul dominio Vercel. Devono restituire JSON. Apri /login e ricarica la pagina direttamente.
- Accedi, cambia la password iniziale e verifica che la sessione sopravviva al ricaricamento. Verifica il logout. Le API usano il dominio della pagina e il cookie HttpOnly. Socket.IO usa direttamente Render con il token di accesso.
- Prova chat e notifiche su due dispositivi, un invito e un appunto con scadenza. La sospensione del piano gratuito può ritardare i promemoria. Verifica invio email e backup con ripristino prima di usare dati reali.
- Se cambia il dominio Render aggiorna ALBI_API_URL e ricostruisci Vercel. Se cambia il dominio Vercel aggiorna PUBLIC_URL e verifica nuovamente le passkey.

## 5. Brevo, Google e installazione sul telefono

Prima di collegare i servizi scegli il dominio di produzione stabile di Vercel. Su Render controlla che PUBLIC_URL coincida con quel dominio HTTPS. Mantieni i segreti solo nelle variabili di ambiente del backend.

### Brevo

1. In Brevo apri Impostazioni → Mittenti, domini e IP dedicati → Mittenti. Aggiungi ALBI Suite con un indirizzo che controlli e completa la verifica richiesta da Brevo.
2. In SMTP e API → Chiavi API genera una chiave dedicata ad ALBI. Conservala in un gestore password. Usa la chiave API, distinta dalla password SMTP.
3. Su Render aggiungi BREVO_API_KEY e MAIL_FROM. Come MAIL_FROM inserisci il solo indirizzo verificato. Salva e riavvia il servizio.
4. Entra come amministratore in ALBI → Sicurezza e dispositivi → Servizi della suite. Premi Invia email di prova e controlla la posta. La risposta di Brevo indica la presa in carico. Verifica anche la consegna nella casella e prova Password dimenticata con un account di test.

### Google

1. In Google Cloud Console scegli un progetto dedicato. In Google Auth Platform configura nome ALBI Suite, indirizzo di assistenza e contatto. Per account personali scegli pubblico esterno e aggiungi gli indirizzi di prova durante i test.
2. In Client crea un client OAuth di tipo Applicazione web. Come URI di reindirizzamento autorizzato copia il valore mostrato in Servizi della suite. Deve essere il dominio pubblico di Vercel seguito da /login senza slash finale. Il flusso richiede openid ed email.
3. Su Render imposta GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET. Salva e riavvia. Accedi con la password ALBI. In Sicurezza e dispositivi inserisci la password attuale e l’eventuale secondo fattore, poi scegli Collega Google e lo stesso indirizzo verificato del tuo utente ALBI.
4. Esci e prova Accedi con Google. Ogni utente collega il proprio account prima di usare questa opzione.

### Telefono

Apri il dominio HTTPS di produzione nel browser di sistema. Trovi Installa ALBI nella pagina di accesso e in Notifiche. Su Android conferma la richiesta di Chrome o usa il menu di installazione. Su iPhone usa Safari → Condividi → Aggiungi alla schermata Home → Apri come app web → Aggiungi. Apri l’icona e accedi. La suite richiede la connessione per i dati online. Le notifiche push richiedono anche la configurazione VAPID e il consenso sul dispositivo.
