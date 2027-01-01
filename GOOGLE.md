# Collegare Google ad ALBI

Accesso e calendario richiedono due consensi distinti. Puoi usare la password ALBI e le passkey anche senza collegare Google.

## 1. Crea un progetto

1. Apri [Google Cloud Console](https://console.cloud.google.com/projectcreate) con il tuo account Google e crea un progetto chiamato **ALBI Suite**.
2. Verifica che il progetto selezionato in alto sia ALBI Suite. Apri [Google Calendar API](https://console.cloud.google.com/apis/library/calendar-json.googleapis.com) e seleziona **Abilita**.
3. Apri [Google Auth Platform](https://console.cloud.google.com/auth/overview) e scegli **Inizia**. Inserisci il nome ALBI Suite, un indirizzo per l’assistenza e il contatto sviluppatore. Se vuoi usare account Gmail personali scegli il pubblico **Esterno**.
4. In **Pubblico** lascia l’app in prova e aggiungi come utente di test il tuo indirizzo Google, ad esempio `albyantox@gmail.com`. Aggiungi separatamente gli altri utenti che devono provarla. L’indirizzo dell’account Google deve coincidere con quello già registrato in ALBI.
5. In **Accesso ai dati** aggiungi gli ambiti `openid`, `https://www.googleapis.com/auth/userinfo.email` e `https://www.googleapis.com/auth/calendar.app.created`. Quest’ultimo serve per il calendario creato da ALBI. Evita l’accesso completo a tutti i calendari.

## 2. Crea le credenziali web

Apri [Client](https://console.cloud.google.com/auth/clients), seleziona **Crea client** e scegli **Applicazione web**. Usa il nome ALBI Web. Inserisci come origine JavaScript autorizzata

```text
https://albisuite97.vercel.app
```

Aggiungi due URI di reindirizzamento autorizzati, ognuno nel proprio campo, senza barra finale.

```text
https://albisuite97.vercel.app/login
https://albisuite97.vercel.app/calendario
```

Crea il client e salva immediatamente ID e secret in un gestore di password. Non inserire il secret su GitHub, su Vercel o nella chat.

## 3. Configura Render

1. Apri [Render](https://dashboard.render.com/), scegli il servizio **albi-suite-omcr**, poi **Environment**.
2. Aggiungi le variabili della tabella, mantenendo tutte le chiavi esistenti. Verifica il valore di PUBLIC_URL. Non cambiare MFA_KEY perché protegge i dati già cifrati.
3. Scegli **Save and deploy** e attendi lo stato **Live**.

| Variabile | Valore |
|---|---|
| GOOGLE_CLIENT_ID | ID del client web, termina in .apps.googleusercontent.com |
| GOOGLE_CLIENT_SECRET | Secret del medesimo client |
| ALBI_GOOGLE_ENABLED | true |
| PUBLIC_URL | https://albisuite97.vercel.app |

## 4. Fai una prova

1. Entra con la password in [Sicurezza](https://albisuite97.vercel.app/sicurezza). Inserisci la password ALBI e premi **Collega Google**. Accetta con l’account corrispondente. Mantieni aperta questa sessione e prova **Accedi con Google** in una finestra privata. Se usi la verifica in due passaggi resta obbligatoria.
2. Apri [Calendario](https://albisuite97.vercel.app/calendario), premi **Collega Google Calendar** e concedi il permesso. Su Google Calendar deve apparire il calendario separato **ALBI**.
3. Crea un evento con orario da ALBI. Su Google modifica il titolo. Riapri Calendario in ALBI o premi Aggiorna. Prova infine la cancellazione su un evento di test.
4. Quando crei eventi da Google seleziona **ALBI** come calendario. Con la pagina aperta le modifiche sono rilette ogni minuto. Il pulsante di esportazione degli appuntamenti di altre app continua a creare copie indipendenti.
5. Scollega il calendario per fermare l’accesso da ALBI, senza eliminare gli eventi su Google. Per revocare tutte le autorizzazioni usa anche [Connessioni Google](https://myaccount.google.com/connections).

## Risoluzione dei problemi

- **redirect_uri_mismatch**. Confronta esattamente i due URI con il dominio di PUBLIC_URL, incluse maiuscole e barre finali.
- **Accesso negato**. Controlla l’elenco utenti di prova, l’indirizzo email e i consensi.
- **Si scollega dopo alcuni giorni**. In modalità test esterna i token per Calendar possono scadere dopo sette giorni. Ricollega l’account. Prima della distribuzione pubblica completa le verifiche di dominio, privacy e pubblicazione richieste nella console. Se Google richiede un dominio verificabile usa un dominio di proprietà e aggiorna insieme origine, redirect e configurazione del sito.
- **Evento modificato su Google**. Aggiorna la pagina e ripeti la modifica sulla versione più recente.

[Consenso](https://developers.google.com/workspace/guides/configure-oauth-consent) · [Client web](https://developers.google.com/workspace/guides/create-credentials) · [Permessi Calendar](https://developers.google.com/workspace/calendar/api/auth)
