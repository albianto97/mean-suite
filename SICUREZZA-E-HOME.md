# ALBI Suite · Sicurezza e home

Questa versione aggiorna ALBI Plus WhatsApp. Le istruzioni di avvio sono in LEGGIMI.txt. La cartella .locale viene creata al primo avvio. Il portale e il gioco separato rimangono invariati. Nessun servizio è stato pubblicato.

## Prova locale

Apri http://localhost:8080 e usa i profili di prova. Per le passkey mantieni sempre lo stesso nome host. Gli utenti della versione precedente devono accedere di nuovo. Prima di aggiornare un'installazione conserva una copia privata dei dati e delle chiavi esistenti.

### Fase 1

Apri **Sicurezza e dispositivi** dall’Hub.

- Per la verifica in due passaggi inserisci la password attuale e seleziona Attiva 2FA. Scansiona il QR nell’app di autenticazione o inserisci la chiave visualizzata. Conferma con le sei cifre. Le altre sessioni vengono chiuse. Salva subito gli otto codici di recupero in uno spazio privato. Ogni codice vale una volta. Con la 2FA attiva, serve un codice nuovo anche per modificare i metodi di accesso. Se sbagli, ricomincia la verifica. Per sostituire i codici disattiva e riattiva la 2FA mentre hai ancora accesso. Il recupero password non disattiva la 2FA. Se perdi sia l’app sia tutti i codici non è previsto lo sblocco automatico.
- Per una passkey seleziona Aggiungi passkey e segui le indicazioni del dispositivo. L’accesso può utilizzare PIN, volto, impronta o chiave compatibile. ALBI conserva la chiave pubblica. Rimane possibile accedere con la password. Per la prova usa un account demo e rimuovi alla fine la passkey anche dal dispositivo. Le credenziali di localhost sono distinte da quelle del dominio definitivo.
- Per Google collega prima il tuo account dalla sezione Sicurezza. Serve un indirizzo Google verificato corrispondente all’email ALBI. In seguito scegli Accedi con Google. Restano necessari i permessi di progetto e, se attiva, la 2FA. Non si creano utenti automaticamente. Il pulsante di accesso Google appare dopo la configurazione.
- Per verificare le sessioni apri un secondo browser con lo stesso account, aggiorna la pagina Sicurezza nel primo e usa Disconnetti sulla sessione desiderata. Le etichette del browser sono indicative. La revoca invalida il rinnovo e l’accesso alle API. Le copie offline di Valigia rimangono sul dispositivo. Disattiva separatamente le notifiche push prima di cedere un telefono.

### Fase 3

Nella home scorri **La mia settimana**. Tocca una scheda per entrare nella relativa app. In **Personalizza schede** seleziona e riordina i widget, poi salva. Ogni utente vede solo le app abilitate. In fondo all’Hub, **Personalizza la home** controlla l’ordine e la visibilità di Progetti, Preferiti e Panoramica.

Le schede contano le scadenze degli appunti aperti, gli alimenti in scadenza, i movimenti personali, i viaggi in partenza, gli eventi Regali, le partite del gruppo e le leghe Sanremo aperte. Le etichette indicano l’intervallo di riferimento.

Il riepilogo via email è facoltativo e disattivato all’inizio. Per riceverlo seleziona almeno una scheda e attiva la casella in Personalizza schede. Include solo i conteggi scelti e un link alla home. Il server tenta l’invio il lunedì alle 08:00, ora italiana, con nuovi tentativi alle 08:15 e 08:30 in caso di errore. Deve essere acceso in questa fascia oraria. Se il servizio email non è configurato puoi comunque salvare le preferenze.

## Configurazione per il rilascio futuro

Usa un’unica istanza del backend, con frontend e API sulla stessa origine HTTPS. Le verifiche intermedie durano cinque minuti e sono in memoria. Riavviando il server durante una verifica occorre ricominciare. Conserva le variabili riservate sul server. Non inserirle nel frontend, nello ZIP o in chat.

1. Imposta PUBLIC_URL all’origine HTTPS definitiva, senza percorso. Configura CORS_ORIGIN e gli altri valori indicati in suite/backend/.env.example. La demo usa localhost.
2. Genera MFA_KEY separatamente dalle altre chiavi con il comando seguente. In demo viene creata automaticamente in .locale/mfa.key. Mantieni la stessa chiave dopo riavvii, aggiornamenti e ripristini. L’archivio cifrato del database contiene i fattori cifrati, ma non questa chiave. Conservala separatamente insieme a una copia sicura di BACKUP_KEY. Le sessioni non vengono ripristinate.

   `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`

3. Per Google crea un client OAuth web con URI di reindirizzamento uguale a PUBLIC_URL seguito da /login. Imposta GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET. Prima del rilascio verifica collegamento, uscita, nuovo accesso e scollegamento con un account di test.
4. Per il riepilogo usa MAIL_FROM e BREVO_API_KEY oppure SMTP_URL come in NOVITA.md. Prova con una casella controllata. Configura separatamente il database persistente, le copie di sicurezza e il servizio push.
5. Verifica le passkey su Android e iPhone reali e controlla la ricezione del riepilogo e degli avvisi prima dell’uso con dati personali.

## Collaudo locale

In suite/backend esegui npm ci e npm run verify. In suite/apps/hub-frontend esegui npm ci, npm run build -- --configuration production e npm run test:e2e. Servono Node 24 e un ambiente compatibile con i test browser. I test API usano MongoDB temporaneo e simulano Google e l’invio email. Prova aggiuntiva eseguita sulla build in Chromium a 360 px con autenticatore WebAuthn virtuale, attivazione TOTP, codice di recupero e verifica delle preferenze dopo la ricarica. Le prove locali non sostituiscono il collaudo con servizi e dispositivi reali.
