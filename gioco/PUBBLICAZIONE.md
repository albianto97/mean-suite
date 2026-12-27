# Nomi Cose Città! · Vercel e Render

Un repository, due servizi. Vercel distribuisce i file del gioco e Render esegue Node.js in Docker. Il browser si collega direttamente a Render via Socket.IO. Non serve installare Docker sul PC.

## 1. GitHub

Estrai lo ZIP. Crea un repository personale su https://github.com/new e carica il contenuto della cartella estratta. Nella radice del repository devono comparire insieme package.json, render.yaml, vercel.json e la cartella public. Conserva anche i file nascosti. Se usi GitHub Desktop, inizializza il repository nella cartella estratta. Non caricare credenziali, .env, node_modules o dist.

## 2. Render

Apri https://dashboard.render.com e collega il repository. Usa New → Blueprint e seleziona il file render.yaml. Verifica prima di confermare che compaia un solo Web Service Docker Free a Francoforte. Se il nome non è disponibile cambialo nel file. In alternativa usa New → Web Service, scegli Docker, piano Free, regione Frankfurt, Dockerfile nella radice e controllo di stato /healthz. Scegli una sola delle due procedure.

Attendi lo stato Live. Copia l'indirizzo HTTPS effettivo del servizio. Apri quell'indirizzo con /healthz in fondo. Il risultato atteso è {"ok":true}. L'indirizzo base, senza /healthz, è il valore di BACKEND_URL.

## 3. Vercel

Importa lo stesso repository su https://vercel.com/new nel piano Hobby se il progetto è personale o non commerciale. Usa la radice del repository e il preset Other. Lascia i comandi e la cartella di output definiti in vercel.json. In Environment Variables inserisci BACKEND_URL con l'indirizzo HTTPS di Render e fai Deploy. Questo valore è pubblico. Non inserire password o credenziali del database.

Copia il dominio stabile di produzione da Settings → Domains, ad esempio https://nome-progetto.vercel.app. Evita il link temporaneo di anteprima. È normale che la connessione non funzioni fino al passaggio successivo.

## 4. Collega i due indirizzi

Sul servizio Render apri Environment. Aggiungi FRONTEND_URL con il dominio di produzione Vercel completo di https://, senza percorsi. Salva e riavvia il servizio. Condividi il link Vercel con i giocatori. Se cambi BACKEND_URL, ripeti il deploy di Vercel. Se cambi dominio Vercel, aggiorna FRONTEND_URL su Render.

| Dove | Variabile | Valore |
|---|---|---|
| Vercel | BACKEND_URL | URL pubblico di Render |
| Render | FRONTEND_URL | URL pubblico di produzione di Vercel |
| Render, facoltativa | MONGODB_URI | Credenziali private del database MongoDB con nome database |

## 5. Prova e limiti

Apri il dominio Vercel sul telefono, crea una stanza e usa il QR con un secondo dispositivo su rete mobile. Prova una manche, verifica il timer e controlla la classifica. Se appare il messaggio di connessione attendi il risveglio del server, poi controlla /healthz e le due variabili. Se i giocatori vedono una richiesta di accesso verifica di avere condiviso il dominio di produzione pubblico.

Senza MongoDB, un riavvio, la sospensione o una nuova pubblicazione del server possono cancellare le stanze. Mantieni una sola istanza. Evita aggiornamenti durante la partita. I due piani gratuiti sono adatti alle prove tra amici. Render condivide 750 ore mensili fra i servizi Free dello stesso workspace. Per evitare addebiti per consumi extra usa il piano Free senza metodo di pagamento e controlla la sezione di utilizzo. Se esaurisci la quota i servizi possono essere sospesi.

Documentazione ufficiale
- https://render.com/docs/free
- https://render.com/docs/websocket
- https://vercel.com/docs/plans/hobby
- https://vercel.com/docs/project-configuration/vercel-json

## Prova locale

Con Node.js 22 esegui npm ci e npm start, quindi apri http://localhost:3000. Non servono variabili per il gioco locale. Per i test usa npm test.
